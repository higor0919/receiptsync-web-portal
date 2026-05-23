import { COOKIE_NAME } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { SignJWT, jwtVerify } from "jose";
import { eq, and, desc, sql } from "drizzle-orm";
import { getDb } from "../db";
import {
  myUser,
  otpMaster,
  subscription,
  organization,
  organizationMember,
  type MyUser,
  type Organization,
  type OrganizationMember,
} from "../../drizzle/schema";
import { ENV } from "./env";
import crypto from "crypto";
import nodemailer from "nodemailer";

// ── HTML escaping for email templates ────────────────────────────────────────

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ── Session types ────────────────────────────────────────────────────────────

export type SessionPayload = {
  userId: number;
  email: string;
};

export type AuthenticatedUser = {
  id: number;
  name: string | null;
  email: string | null;
  isPro: boolean;
  isOrgUser: boolean;
  organizationId: number | null;
  currency: string | null;
  language: string;
  isNotification: boolean;
  org: Organization | null;
  orgMembership: OrganizationMember | null;
  portalType: "portal" | "admin" | "none";
  hasPortalAccess: boolean;
  hasAdminAccess: boolean;
};

// ── JWT helpers ──────────────────────────────────────────────────────────────

function getSessionSecret() {
  return new TextEncoder().encode(ENV.cookieSecret);
}

export async function createSessionToken(
  userId: number,
  email: string
): Promise<string> {
  const secret = getSessionSecret();
  return new SignJWT({ userId, email })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime("30d")
    .sign(secret);
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const secret = getSessionSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    const { userId, email } = payload as Record<string, unknown>;
    if (typeof userId !== "number" || typeof email !== "string") return null;
    return { userId, email };
  } catch {
    return null;
  }
}

// ── Request auth ─────────────────────────────────────────────────────────────

export async function authenticateRequest(
  req: Request
): Promise<AuthenticatedUser | null> {
  const cookies = req.headers.cookie
    ? parseCookieHeader(req.headers.cookie)
    : {};
  const token = cookies[COOKIE_NAME];
  const session = await verifySessionToken(token);
  if (!session) return null;

  const db = getDb();
  const [user] = await db
    .select()
    .from(myUser)
    .where(eq(myUser.id, session.userId))
    .limit(1);

  if (!user || user.profileStatus !== "Active") return null;

  // Check subscription status
  const hasActiveSubscription =
    user.isPro ||
    (
      await db
        .select()
        .from(subscription)
        .where(
          and(
            eq(subscription.fkUserId, user.id),
            eq(subscription.isActive, true)
          )
        )
        .limit(1)
    ).length > 0;

  // Get org info if org user
  let org: Organization | null = null;
  let orgMembership: OrganizationMember | null = null;

  if (user.isOrgUser && user.organizationId) {
    const [orgRow] = await db
      .select()
      .from(organization)
      .where(eq(organization.id, user.organizationId))
      .limit(1);
    org = orgRow ?? null;

    const [memberRow] = await db
      .select()
      .from(organizationMember)
      .where(
        and(
          eq(organizationMember.userId, user.id),
          eq(organizationMember.organizationId, user.organizationId),
          eq(organizationMember.isActive, true)
        )
      )
      .limit(1);
    orgMembership = memberRow ?? null;
  }

  // Compute access flags
  const hasPortalAccess = user.isPro || hasActiveSubscription;
  const hasAdminAccess = !!(
    user.isOrgUser &&
    org?.isActive &&
    orgMembership &&
    ["owner", "admin", "manager"].includes(orgMembership.role)
  );

  // Determine portal type (kept for backward compat with guards)
  let portalType: "portal" | "admin" | "none" = "none";
  if (hasAdminAccess) {
    portalType = "admin";
  } else if (hasPortalAccess) {
    portalType = "portal";
  }

  return {
    id: user.id,
    name: user.name ?? user.fullName ?? null,
    email: user.email,
    isPro: user.isPro,
    isOrgUser: user.isOrgUser,
    organizationId: user.organizationId,
    currency: user.currency,
    language: user.language ?? "en",
    isNotification: user.isNotification ?? false,
    org,
    orgMembership,
    portalType,
    hasPortalAccess,
    hasAdminAccess,
  };
}

// ── OTP generation + email sending (direct, no Django dependency) ────────────

const OTP_EXPIRY_MINUTES = 5;
const OTP_RATE_LIMIT_PER_HOUR = 5;

export const transporter = nodemailer.createTransport({
  host: ENV.smtpHost,
  port: ENV.smtpPort,
  secure: false,
  auth: { user: ENV.smtpUser, pass: ENV.smtpPass },
});

export function generateDjangoPasswordHash(plaintext: string): Promise<string> {
  const iterations = 870000; // Django 5+ default
  const salt = crypto.randomBytes(12).toString("base64").slice(0, 16);
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(plaintext, salt, iterations, 32, "sha256", (err, derived) => {
      if (err) return reject(err);
      resolve(`pbkdf2_sha256$${iterations}$${salt}$${derived.toString("base64")}`);
    });
  });
}

export async function sendOtp(
  email: string
): Promise<{ success: boolean; message: string }> {
  const db = getDb();

  // Check user exists
  const [user] = await db
    .select()
    .from(myUser)
    .where(eq(myUser.email, email))
    .limit(1);

  if (!user) {
    // Defense against email enumeration: respond identically whether the user
    // exists or not, with a delay that overlaps the legit-user SMTP send latency
    // (typically ~1-2s through Gmail) so timing analysis cannot distinguish.
    await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 600));
    return { success: true, message: "If an account exists for this email, an OTP has been sent." };
  }

  // Rate limit: max 5 OTP requests per email per hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentOtps = await db
    .select()
    .from(otpMaster)
    .where(
      and(
        eq(otpMaster.email, email),
        sql`${otpMaster.createdAt} >= ${oneHourAgo}`
      )
    );

  if (recentOtps.length >= OTP_RATE_LIMIT_PER_HOUR) {
    return { success: false, message: "Too many OTP requests. Please try again later." };
  }

  // Generate 6-digit OTP
  const otp = Array.from({ length: 6 }, () => crypto.randomInt(10)).join("");
  const otpHash = await generateDjangoPasswordHash(otp);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Insert into OTPMaster (Django-compatible format)
  await db.insert(otpMaster).values({
    email,
    otpHash,
    requestType: "portal_login",
    createdAt: new Date(),
    expiresAt,
    attempts: 0,
    isUsed: false,
  });

  // Send email
  try {
    const userName = user.name ?? user.fullName ?? "User";
    await transporter.sendMail({
      from: `ReceiptSync Portal <${ENV.smtpUser}>`,
      to: email,
      subject: "Your ReceiptSync Portal Login Code",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
          <h2 style="color: #1E1B3A; margin-bottom: 8px;">Hi ${escapeHtml(userName)},</h2>
          <p style="color: #555; font-size: 15px; line-height: 1.6;">
            Your one-time verification code for ReceiptSync Portal is:
          </p>
          <div style="background: linear-gradient(135deg, #7B5EA7, #4A3570); border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
            <span style="color: white; font-size: 32px; letter-spacing: 8px; font-weight: bold; font-family: monospace;">${otp}</span>
          </div>
          <p style="color: #888; font-size: 13px; line-height: 1.5;">
            This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you didn't request this, you can safely ignore this email.
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="color: #aaa; font-size: 11px;">ReceiptSync &middot; Expense tracking made simple</p>
        </div>
      `,
    });
    return { success: true, message: "If an account exists for this email, an OTP has been sent." };
  } catch (err) {
    console.error("[OTP] Failed to send email:", err);
    return { success: false, message: "Failed to send verification email." };
  }
}

// ── Invite email ─────────────────────────────────────────────────────────────

export async function sendInviteEmail(
  to: string,
  orgName: string,
  inviterName: string,
  role: string,
  token: string
): Promise<void> {
  const inviteUrl = `https://app.receiptsync.net/invite/${token}`;
  await transporter.sendMail({
    from: `ReceiptSync Portal <${ENV.smtpUser}>`,
    to,
    subject: `You've been invited to join ${escapeHtml(orgName)} on ReceiptSync`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
        <h2 style="color: #1E1B3A; margin-bottom: 8px;">You're Invited!</h2>
        <p style="color: #555; font-size: 15px; line-height: 1.6;">
          <strong>${escapeHtml(inviterName)}</strong> has invited you to join <strong>${escapeHtml(orgName)}</strong> as a <strong>${escapeHtml(role)}</strong> on ReceiptSync.
        </p>
        <a href="${inviteUrl}" style="display: block; background: linear-gradient(135deg, #7B5EA7, #4A3570); border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0; text-decoration: none;">
          <span style="color: white; font-size: 18px; font-weight: bold;">Accept Invitation</span>
        </a>
        <p style="color: #555; font-size: 15px; line-height: 1.6;">
          Click the button above to accept this invitation, or copy this link into your browser:<br/>
          <a href="${inviteUrl}" style="color: #7B5EA7; word-break: break-all;">${inviteUrl}</a>
        </p>
        <p style="color: #888; font-size: 13px; line-height: 1.5;">
          This invitation expires in 7 days.
        </p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
        <p style="color: #aaa; font-size: 11px;">ReceiptSync &middot; Expense tracking made simple</p>
      </div>
    `,
  });
}

// ── OTP verification (direct DB — matching Django's verify_otp logic) ────────

export async function verifyOtp(
  email: string,
  otp: string
): Promise<{ success: boolean; message: string; userId?: number }> {
  const db = getDb();

  // Find the most recent unused OTP for this email
  const [otpRow] = await db
    .select()
    .from(otpMaster)
    .where(
      and(
        eq(otpMaster.email, email),
        eq(otpMaster.isUsed, false)
      )
    )
    .orderBy(desc(otpMaster.createdAt))
    .limit(1);

  if (!otpRow) {
    return { success: false, message: "No OTP found. Please request a new one." };
  }

  // Check expiry
  if (new Date() > otpRow.expiresAt) {
    return { success: false, message: "OTP has expired. Please request a new one." };
  }

  // Check max attempts
  if (otpRow.attempts >= 5) {
    return {
      success: false,
      message: "Too many attempts. Please request a new OTP.",
    };
  }

  // Increment attempts
  await db
    .update(otpMaster)
    .set({ attempts: otpRow.attempts + 1 })
    .where(eq(otpMaster.id, otpRow.id));

  // Verify hash — Django uses make_password which produces pbkdf2_sha256 hashes
  const isValid = await verifyDjangoPasswordHash(otp, otpRow.otpHash);

  if (!isValid) {
    return { success: false, message: "Invalid OTP. Please try again." };
  }

  // Mark as used
  await db
    .update(otpMaster)
    .set({ isUsed: true })
    .where(eq(otpMaster.id, otpRow.id));

  // Look up user by email
  const [user] = await db
    .select()
    .from(myUser)
    .where(eq(myUser.email, email))
    .limit(1);

  if (!user) {
    // Defense in depth: don't distinguish "user deleted" from "OTP wrong"
    return { success: false, message: "Invalid or expired code." };
  }

  return { success: true, message: "OTP verified", userId: user.id };
}

// ── Django password hash verification (pbkdf2_sha256) ────────────────────────

export async function verifyDjangoPasswordHash(
  plaintext: string,
  encoded: string
): Promise<boolean> {
  // Django format: "pbkdf2_sha256$iterations$salt$hash"
  const parts = encoded.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") {
    return false;
  }

  const iterations = parseInt(parts[1], 10);
  const salt = parts[2];
  const storedHash = parts[3];

  return new Promise((resolve) => {
    crypto.pbkdf2(plaintext, salt, iterations, 32, "sha256", (err, derived) => {
      if (err) {
        resolve(false);
        return;
      }
      const computedHash = derived.toString("base64");
      resolve(
        crypto.timingSafeEqual(
          Buffer.from(computedHash),
          Buffer.from(storedHash)
        )
      );
    });
  });
}
