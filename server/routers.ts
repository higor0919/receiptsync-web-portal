import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { publicProcedure, protectedProcedure, adminProcedure, router } from "./_core/trpc";
import { createSessionToken, sendOtp, verifyOtp, generateDjangoPasswordHash, verifyDjangoPasswordHash, sendInviteEmail, transporter, escapeHtml } from "./_core/auth";
import { ENV } from "./_core/env";
import { getDb } from "./db";
import {
  myUser,
  merchantMaster,
  itemMaster,
  subscription,
  organization,
  organizationMember,
  organizationInvite,
  portalBudgets,
} from "../drizzle/schema";
import { eq, and, desc, sql, count, sum, like, or, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import crypto from "crypto";

const ONE_MONTH_MS = 1000 * 60 * 60 * 24 * 30;

// ── Auth router ──────────────────────────────────────────────────────────────

const authRouter = router({
  me: publicProcedure.query(({ ctx }) => ctx.user),

  sendOtp: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ input }) => {
      return sendOtp(input.email);
    }),

  verifyOtp: publicProcedure
    .input(z.object({ email: z.string().email(), otp: z.string().length(6) }))
    .mutation(async ({ input, ctx }) => {
      const result = await verifyOtp(input.email, input.otp);
      if (!result.success || !result.userId) {
        return result;
      }

      const token = await createSessionToken(result.userId, input.email);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.cookie(COOKIE_NAME, token, {
        ...cookieOptions,
        maxAge: ONE_MONTH_MS,
      });

      return result;
    }),

  logout: publicProcedure.mutation(({ ctx }) => {
    const cookieOptions = getSessionCookieOptions(ctx.req);
    ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
    return { success: true } as const;
  }),

  updateProfile: protectedProcedure
    .input(z.object({ name: z.string().optional(), currency: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const updates: Record<string, unknown> = {};
      if (input.name !== undefined) updates.name = input.name;
      if (input.currency !== undefined) updates.currency = input.currency;
      if (Object.keys(updates).length > 0) {
        await db.update(myUser).set(updates).where(eq(myUser.id, ctx.user.id));
      }
      return { success: true };
    }),

  changePassword: protectedProcedure
    .input(z.object({ currentPassword: z.string(), newPassword: z.string().min(6) }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const [user] = await db
        .select({ password: myUser.password })
        .from(myUser)
        .where(eq(myUser.id, ctx.user.id))
        .limit(1);
      if (!user) throw new Error("User not found");

      if (user.password) {
        const valid = await verifyDjangoPasswordHash(input.currentPassword, user.password);
        if (!valid) throw new Error("Current password is incorrect");
      }

      const hashed = await generateDjangoPasswordHash(input.newPassword);
      await db.update(myUser).set({ password: hashed }).where(eq(myUser.id, ctx.user.id));
      return { success: true };
    }),

  updateLanguage: protectedProcedure
    .input(z.object({ language: z.string().max(10) }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db
        .update(myUser)
        .set({ language: input.language })
        .where(eq(myUser.id, ctx.user.id));
      return { success: true };
    }),

  updateNotifications: protectedProcedure
    .input(z.object({ enabled: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db
        .update(myUser)
        .set({ isNotification: input.enabled })
        .where(eq(myUser.id, ctx.user.id));
      return { success: true };
    }),

  deleteAccount: protectedProcedure
    .input(z.object({ confirmEmail: z.string() }))
    .mutation(async ({ ctx, input }) => {
      if (input.confirmEmail.toLowerCase() !== (ctx.user.email ?? "").toLowerCase()) {
        throw new Error("Email does not match");
      }
      const db = getDb();
      await db
        .update(myUser)
        .set({ profileStatus: "Delete" })
        .where(eq(myUser.id, ctx.user.id));
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    }),
});

// ── Receipts router ──────────────────────────────────────────────────────────

const receiptsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        status: z.string().optional(),
        category: z.string().optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(200).default(50),
        offset: z.number().min(0).default(0),
        // "purchaseDate" (default) sorts by when the receipt was issued —
        // correct accounting order. "createdOn" sorts by when the row was
        // saved in our DB — useful for "where did my just-uploaded receipt go?"
        orderBy: z.enum(["purchaseDate", "createdOn"]).default("purchaseDate"),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const filters = input ?? {};
      const conditions = [eq(merchantMaster.fkUserId, ctx.user.id)];

      if (filters.status) {
        conditions.push(eq(merchantMaster.receiptStatus, filters.status));
      }
      if (filters.category) {
        conditions.push(eq(merchantMaster.category, filters.category));
      }
      if (filters.search) {
        conditions.push(
          like(merchantMaster.merchantName, `%${filters.search}%`)
        );
      }

      const orderClause =
        filters.orderBy === "createdOn"
          ? [desc(merchantMaster.createdOn), desc(merchantMaster.purchaseDate)]
          : [desc(merchantMaster.purchaseDate), desc(merchantMaster.createdOn)];

      const rows = await db
        .select()
        .from(merchantMaster)
        .where(and(...conditions))
        .orderBy(...orderClause)
        .limit(filters.limit)
        .offset(filters.offset);

      return rows;
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const [receipt] = await db
        .select()
        .from(merchantMaster)
        .where(
          and(
            eq(merchantMaster.id, input.id),
            eq(merchantMaster.fkUserId, ctx.user.id)
          )
        )
        .limit(1);

      if (!receipt) return null;

      const items = await db
        .select()
        .from(itemMaster)
        .where(eq(itemMaster.fkMerchantId, receipt.id));

      return { ...receipt, items };
    }),

  deleteAll: protectedProcedure.mutation(async ({ ctx }) => {
    const db = getDb();
    const userId = ctx.user.id;

    // Get all receipt IDs for this user
    const receipts = await db
      .select({ id: merchantMaster.id })
      .from(merchantMaster)
      .where(eq(merchantMaster.fkUserId, userId));

    const receiptIds = receipts.map((r) => r.id);

    // Delete line items first
    if (receiptIds.length > 0) {
      await db
        .delete(itemMaster)
        .where(inArray(itemMaster.fkMerchantId, receiptIds));
    }

    // Delete receipts
    const result = await db
      .delete(merchantMaster)
      .where(eq(merchantMaster.fkUserId, userId));

    return { success: true, deletedCount: receiptIds.length };
  }),

  stats: protectedProcedure
    .input(
      z.object({
        month: z.number().min(1).max(12).optional(),
        year: z.number().min(2000).max(2100).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
    const db = getDb();
    const userId = ctx.user.id;

    const [totalRow] = await db
      .select({
        count: count(),
        totalAmount: sum(merchantMaster.totalAmount),
      })
      .from(merchantMaster)
      .where(eq(merchantMaster.fkUserId, userId));

    const [pendingRow] = await db
      .select({ count: count() })
      .from(merchantMaster)
      .where(
        and(
          eq(merchantMaster.fkUserId, userId),
          eq(merchantMaster.receiptStatus, "pending")
        )
      );

    // Selected month spend (defaults to current month)
    const now = new Date();
    const selYear = input?.year ?? now.getFullYear();
    const selMonth = input?.month ? input.month - 1 : now.getMonth(); // JS months are 0-indexed
    const monthStart = new Date(selYear, selMonth, 1);
    const monthEnd = new Date(selYear, selMonth + 1, 0); // last day of selected month
    const [monthRow] = await db
      .select({
        total: sum(merchantMaster.totalAmount),
        count: count(),
      })
      .from(merchantMaster)
      .where(
        and(
          eq(merchantMaster.fkUserId, userId),
          sql`${merchantMaster.purchaseDate} >= ${monthStart.toISOString().slice(0, 10)}`,
          sql`${merchantMaster.purchaseDate} <= ${monthEnd.toISOString().slice(0, 10)}`
        )
      );

    // Last month spend (relative to selected month)
    const lastMonthStart = new Date(selYear, selMonth - 1, 1);
    const lastMonthEnd = new Date(selYear, selMonth, 0);
    const [lastMonthRow] = await db
      .select({ total: sum(merchantMaster.totalAmount) })
      .from(merchantMaster)
      .where(
        and(
          eq(merchantMaster.fkUserId, userId),
          sql`${merchantMaster.purchaseDate} >= ${lastMonthStart.toISOString().slice(0, 10)}`,
          sql`${merchantMaster.purchaseDate} <= ${lastMonthEnd.toISOString().slice(0, 10)}`
        )
      );

    return {
      totalReceipts: Number(totalRow?.count ?? 0),
      totalAmount: Number(totalRow?.totalAmount ?? 0),
      pendingReceipts: Number(pendingRow?.count ?? 0),
      monthlySpend: Number(monthRow?.total ?? 0),
      monthlyReceipts: Number(monthRow?.count ?? 0),
      lastMonthSpend: Number(lastMonthRow?.total ?? 0),
    };
  }),

  // ── Drag-and-drop upload ───────────────────────────────────────────────
  // Hands the uploaded file off to Django's existing OCR pipeline via the
  // service-token proxy at /api/portal/scan_proxy/.  user_email is sourced
  // from ctx.user.email — verified via the portal's JWT — so a caller
  // cannot specify another user's email.

  upload: protectedProcedure
    .input(
      z.object({
        // Base64 of the file bytes.  Browser dropzone reads File via FileReader
        // and sends it as a data URL stripped of its prefix.
        fileBase64: z.string().min(1).max(20_000_000),
        mime: z.enum([
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/heic",
          "image/heif",
        ]),
        filename: z.string().min(1).max(255),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!ENV.uploadEnabled) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Upload is not enabled.",
        });
      }
      if (!ENV.portalServiceToken) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Upload is not configured.",
        });
      }

      const buffer = Buffer.from(input.fileBase64, "base64");
      if (buffer.length > 10 * 1024 * 1024) {
        throw new TRPCError({
          code: "PAYLOAD_TOO_LARGE",
          message: "File too large (max 10 MB).",
        });
      }
      if (buffer.length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "File is empty.",
        });
      }

      const form = new FormData();
      form.append("user_email", ctx.user.email);
      form.append(
        "scan_image",
        new Blob([buffer], { type: input.mime }),
        input.filename
      );

      const url = `${ENV.djangoBaseUrl}/api/portal/scan_proxy/`;
      let res: Response;
      try {
        res = await fetch(url, {
          method: "POST",
          headers: { "X-Portal-Service-Token": ENV.portalServiceToken },
          body: form,
          signal: AbortSignal.timeout(60_000),
        });
      } catch {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Upload request failed.",
        });
      }

      if (!res.ok) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `Upload failed (HTTP ${res.status}).`,
        });
      }

      let data: { status?: number; msg?: string; scan_job_id?: number };
      try {
        data = (await res.json()) as typeof data;
      } catch {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Bad response from upload service.",
        });
      }

      if (data.status !== 202 || typeof data.scan_job_id !== "number") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: data.msg ?? "Upload rejected.",
        });
      }

      return { scanJobId: data.scan_job_id };
    }),

  uploadStatus: protectedProcedure
    .input(z.object({ scanJobId: z.number().int().positive() }))
    .query(async ({ ctx, input }) => {
      if (!ENV.portalServiceToken) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Upload is not configured.",
        });
      }

      const url = new URL(`${ENV.djangoBaseUrl}/api/portal/scan_status/`);
      url.searchParams.set("user_email", ctx.user.email);
      url.searchParams.set("job_id", String(input.scanJobId));

      let res: Response;
      try {
        res = await fetch(url, {
          headers: { "X-Portal-Service-Token": ENV.portalServiceToken },
          signal: AbortSignal.timeout(10_000),
        });
      } catch {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Status check failed.",
        });
      }

      if (!res.ok) {
        // Includes the 404 the Django proxy returns when the job_id does not
        // belong to ctx.user.email — surface as a not-found to the client.
        throw new TRPCError({ code: "NOT_FOUND" });
      }

      const data = (await res.json()) as {
        status?: number;
        scan_status?: string;
        msg?: string;
        data?: unknown;
        error?: string;
      };

      return {
        status:
          (data.scan_status as
            | "pending"
            | "processing"
            | "completed"
            | "failed"
            | undefined) ?? "pending",
        message: data.msg ?? "",
        data: data.data ?? null,
        error: data.error ?? null,
      };
    }),

  // ── Save a scanned receipt as a real MerchantMaster row ────────────────
  // Mirrors the Django save endpoint (views.py:1051-1080) but scoped to
  // ctx.user.id (IDOR-safe).  Personal portal only — org-receipt branch
  // intentionally omitted; org/team uploads go through admin Receipts.tsx
  // and a different code path.
  createFromScan: protectedProcedure
    .input(
      z.object({
        merchantName: z.string().max(200),
        category: z.string().max(200).default("Other"),
        purchaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        totalAmount: z.number().nonnegative(),
        totalTax: z.number().nonnegative().default(0),
        taxRate: z.number().nullable().optional(),
        currency: z.string().max(200).default("USD"),
        paymentMethod: z.string().max(200).default(""),
        cardDetails: z.string().max(200).default(""),
        registrationNumber: z.string().max(20).default(""),
        imagePaths: z.array(z.string()).max(10).default([]),
        items: z
          .array(
            z.object({
              itemName: z.string().max(200),
              quantity: z.number().int().nonnegative().default(1),
              totalPrice: z.number().nonnegative().default(0),
            })
          )
          .max(200)
          .default([]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const now = new Date();

      // Insert the merchant row.  Drizzle MySQL2 returns [ResultSetHeader, ...]
      // where the header has insertId (BigInt in some versions, Number in others).
      const insertResult = await db.insert(merchantMaster).values({
        merchantName: input.merchantName,
        category: input.category,
        purchaseDate: input.purchaseDate,
        totalAmount: input.totalAmount,
        totalTax: input.totalTax,
        taxRate: input.taxRate ?? null,
        currency: input.currency,
        paymentMethod: input.paymentMethod,
        cardDetails: input.cardDetails,
        registrationNumber: input.registrationNumber,
        imagePaths: input.imagePaths,
        fkUserId: ctx.user.id,
        createdOn: now,
        isOrgReceipt: false,
        receiptStatus: "approved",
      });

      // Drizzle MySQL2 result shape: [{ insertId, affectedRows, ... }, ...]
      // Cast defensively for either bigint or number.
      const headerArr = insertResult as unknown as Array<{ insertId: number | bigint }>;
      const rawId = headerArr[0]?.insertId ?? 0;
      const merchantId = Number(rawId);
      if (!merchantId) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not retrieve receipt ID after save.",
        });
      }

      // Insert line items (if any).
      if (input.items.length > 0) {
        await db.insert(itemMaster).values(
          input.items.map((item) => ({
            itemName: item.itemName,
            itemQuantity: item.quantity,
            totalPrice: item.totalPrice,
            fkMerchantId: merchantId,
          }))
        );
      }

      return { merchantId };
    }),
});

// ── Budget router ────────────────────────────────────────────────────────────

const budgetRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const budgets = await db
      .select()
      .from(portalBudgets)
      .where(eq(portalBudgets.userId, ctx.user.id));

    // Get spent per category for current month
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const spending = await db
      .select({
        category: merchantMaster.category,
        total: sum(merchantMaster.totalAmount),
      })
      .from(merchantMaster)
      .where(
        and(
          eq(merchantMaster.fkUserId, ctx.user.id),
          sql`${merchantMaster.purchaseDate} >= ${monthStart.toISOString().slice(0, 10)}`
        )
      )
      .groupBy(merchantMaster.category);

    const spendMap = new Map(
      spending.map((s) => [s.category, Number(s.total ?? 0)])
    );

    return budgets.map((b) => ({
      ...b,
      spent: spendMap.get(b.category ?? "") ?? 0,
    }));
  }),

  update: protectedProcedure
    .input(
      z.object({
        category: z.string(),
        monthlyLimit: z.number().min(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();

      // Upsert
      const existing = await db
        .select()
        .from(portalBudgets)
        .where(
          and(
            eq(portalBudgets.userId, ctx.user.id),
            eq(portalBudgets.category, input.category)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        await db
          .update(portalBudgets)
          .set({ monthlyLimit: input.monthlyLimit })
          .where(eq(portalBudgets.id, existing[0].id));
      } else {
        await db.insert(portalBudgets).values({
          userId: ctx.user.id,
          category: input.category,
          monthlyLimit: input.monthlyLimit,
        });
      }

      return { success: true };
    }),

  delete: protectedProcedure
    .input(z.object({ category: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db
        .delete(portalBudgets)
        .where(
          and(
            eq(portalBudgets.userId, ctx.user.id),
            eq(portalBudgets.category, input.category)
          )
        );
      return { success: true };
    }),
});

// ── Analytics router ─────────────────────────────────────────────────────────

const analyticsRouter = router({
  monthlyTrend: protectedProcedure
    .input(z.object({ months: z.number().min(1).max(24).default(6) }).optional())
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const userId = ctx.user.id;
      const months = input?.months ?? 6;

      const rows = await db
        .select({
          month: sql<string>`DATE_FORMAT(${merchantMaster.purchaseDate}, '%Y-%m')`,
          total: sum(merchantMaster.totalAmount),
          count: count(),
        })
        .from(merchantMaster)
        .where(
          and(
            eq(merchantMaster.fkUserId, userId),
            sql`${merchantMaster.purchaseDate} >= DATE_SUB(CURDATE(), INTERVAL ${months} MONTH)`
          )
        )
        .groupBy(sql`DATE_FORMAT(${merchantMaster.purchaseDate}, '%Y-%m')`)
        .orderBy(sql`DATE_FORMAT(${merchantMaster.purchaseDate}, '%Y-%m')`);

      return rows.map((r) => ({
        month: r.month,
        total: Number(r.total ?? 0),
        count: Number(r.count),
      }));
    }),

  categoryBreakdown: protectedProcedure
    .input(
      z.object({
        month: z.number().min(1).max(12).optional(),
        year: z.number().min(2000).max(2100).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
    const db = getDb();
    const conditions = [eq(merchantMaster.fkUserId, ctx.user.id)];

    if (input?.month && input?.year) {
      const monthStart = new Date(input.year, input.month - 1, 1);
      const monthEnd = new Date(input.year, input.month, 0);
      conditions.push(
        sql`${merchantMaster.purchaseDate} >= ${monthStart.toISOString().slice(0, 10)}`,
        sql`${merchantMaster.purchaseDate} <= ${monthEnd.toISOString().slice(0, 10)}`
      );
    }

    const rows = await db
      .select({
        category: merchantMaster.category,
        total: sum(merchantMaster.totalAmount),
        count: count(),
      })
      .from(merchantMaster)
      .where(and(...conditions))
      .groupBy(merchantMaster.category)
      .orderBy(desc(sum(merchantMaster.totalAmount)));

    const grandTotal = rows.reduce((s, r) => s + Number(r.total ?? 0), 0);

    return rows.map((r) => ({
      name: r.category ?? "Other",
      amount: Number(r.total ?? 0),
      count: Number(r.count),
      value: grandTotal > 0 ? Math.round((Number(r.total ?? 0) / grandTotal) * 100) : 0,
    }));
  }),

  // Org-scoped analytics (admin)
  orgMonthlyTrend: adminProcedure
    .input(z.object({ months: z.number().min(1).max(24).default(6) }).optional())
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;
      const months = input?.months ?? 6;

      const rows = await db
        .select({
          month: sql<string>`DATE_FORMAT(${merchantMaster.purchaseDate}, '%Y-%m')`,
          total: sum(merchantMaster.totalAmount),
          count: count(),
        })
        .from(merchantMaster)
        .where(
          and(
            eq(merchantMaster.organizationId, orgId),
            sql`${merchantMaster.purchaseDate} >= DATE_SUB(CURDATE(), INTERVAL ${months} MONTH)`
          )
        )
        .groupBy(sql`DATE_FORMAT(${merchantMaster.purchaseDate}, '%Y-%m')`)
        .orderBy(sql`DATE_FORMAT(${merchantMaster.purchaseDate}, '%Y-%m')`);

      return rows.map((r) => ({
        month: r.month,
        total: Number(r.total ?? 0),
        count: Number(r.count),
      }));
    }),

  orgCategoryBreakdown: adminProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const orgId = ctx.user.organizationId!;

    const rows = await db
      .select({
        category: merchantMaster.category,
        total: sum(merchantMaster.totalAmount),
        count: count(),
      })
      .from(merchantMaster)
      .where(eq(merchantMaster.organizationId, orgId))
      .groupBy(merchantMaster.category)
      .orderBy(desc(sum(merchantMaster.totalAmount)));

    const grandTotal = rows.reduce((s, r) => s + Number(r.total ?? 0), 0);

    return rows.map((r) => ({
      name: r.category ?? "Other",
      amount: Number(r.total ?? 0),
      count: Number(r.count),
      value: grandTotal > 0 ? Math.round((Number(r.total ?? 0) / grandTotal) * 100) : 0,
    }));
  }),

  topSpenders: adminProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const orgId = ctx.user.organizationId!;

    const rows = await db
      .select({
        userId: merchantMaster.submittedById,
        total: sum(merchantMaster.totalAmount),
        count: count(),
      })
      .from(merchantMaster)
      .where(eq(merchantMaster.organizationId, orgId))
      .groupBy(merchantMaster.submittedById)
      .orderBy(desc(sum(merchantMaster.totalAmount)))
      .limit(10);

    // Fetch user names
    const userIds = rows.map((r) => r.userId).filter((id): id is number => id !== null);
    const users =
      userIds.length > 0
        ? await db
            .select({ id: myUser.id, name: myUser.name, email: myUser.email })
            .from(myUser)
            .where(inArray(myUser.id, userIds))
        : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    return rows.map((r) => {
      const u = userMap.get(r.userId ?? 0);
      return {
        userId: r.userId,
        name: u?.name ?? u?.email ?? "Unknown",
        email: u?.email ?? "",
        total: Number(r.total ?? 0),
        count: Number(r.count),
      };
    });
  }),
});

// ── Members router (admin) ───────────────────────────────────────────────────

const membersRouter = router({
  list: adminProcedure
    .input(
      z.object({
        role: z.string().optional(),
        search: z.string().optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;
      const filters = input ?? {};

      const conditions = [
        eq(organizationMember.organizationId, orgId),
        eq(organizationMember.isActive, true),
      ];
      if (filters.role) {
        conditions.push(eq(organizationMember.role, filters.role));
      }

      const members = await db
        .select()
        .from(organizationMember)
        .where(and(...conditions));

      // Fetch user info
      const userIds = members.map((m) => m.userId);
      const users =
        userIds.length > 0
          ? await db
              .select({
                id: myUser.id,
                name: myUser.name,
                email: myUser.email,
                fullName: myUser.fullName,
              })
              .from(myUser)
              .where(inArray(myUser.id, userIds))
          : [];
      const userMap = new Map(users.map((u) => [u.id, u]));

      // Get receipt counts + monthly spend per member
      const receiptStats =
        userIds.length > 0
          ? await db
              .select({
                userId: merchantMaster.submittedById,
                count: count(),
                total: sum(merchantMaster.totalAmount),
              })
              .from(merchantMaster)
              .where(
                and(
                  eq(merchantMaster.organizationId, orgId),
                  inArray(merchantMaster.submittedById, userIds)
                )
              )
              .groupBy(merchantMaster.submittedById)
          : [];
      const statsMap = new Map(receiptStats.map((s) => [s.userId, s]));

      let result = members.map((m) => {
        const u = userMap.get(m.userId);
        const s = statsMap.get(m.userId);
        const name = u?.name ?? u?.fullName ?? u?.email ?? "Unknown";
        const initials = name
          .split(" ")
          .map((w: string) => w[0])
          .join("")
          .toUpperCase()
          .slice(0, 2);
        return {
          id: m.id,
          userId: m.userId,
          name,
          email: u?.email ?? "",
          role: m.role as string,
          department: m.department,
          employeeId: m.employeeId,
          joinedAt: m.joinedAt,
          initials,
          receiptCount: Number(s?.count ?? 0),
          monthlySpend: Number(s?.total ?? 0),
        };
      });

      if (filters.search) {
        const q = filters.search.toLowerCase();
        result = result.filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q)
        );
      }

      return result;
    }),

  getById: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      const [member] = await db
        .select()
        .from(organizationMember)
        .where(
          and(
            eq(organizationMember.id, input.id),
            eq(organizationMember.organizationId, orgId)
          )
        )
        .limit(1);
      if (!member) return null;

      const [user] = await db
        .select({
          id: myUser.id,
          name: myUser.name,
          fullName: myUser.fullName,
          email: myUser.email,
          currency: myUser.currency,
          language: myUser.language,
          createdDatetime: myUser.createdDatetime,
          profileStatus: myUser.profileStatus,
        })
        .from(myUser)
        .where(eq(myUser.id, member.userId))
        .limit(1);

      return { ...member, user };
    }),

  updateRole: adminProcedure
    .input(
      z.object({
        memberId: z.number(),
        role: z.enum(["admin", "manager", "member"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      // Only owner/admin can change roles
      const callerRole = ctx.user.orgMembership?.role;
      if (callerRole !== "owner" && callerRole !== "admin") {
        throw new Error("Insufficient permissions to change roles");
      }

      await db
        .update(organizationMember)
        .set({ role: input.role })
        .where(
          and(
            eq(organizationMember.id, input.memberId),
            eq(organizationMember.organizationId, orgId)
          )
        );

      return { success: true };
    }),

  removeMember: adminProcedure
    .input(z.object({ memberId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      const callerRole = ctx.user.orgMembership?.role;
      if (callerRole !== "owner" && callerRole !== "admin") {
        throw new Error("Insufficient permissions to remove members");
      }

      // Get target member
      const [target] = await db
        .select()
        .from(organizationMember)
        .where(
          and(
            eq(organizationMember.id, input.memberId),
            eq(organizationMember.organizationId, orgId)
          )
        )
        .limit(1);

      if (!target) throw new Error("Member not found");
      if (target.role === "owner") throw new Error("Cannot remove the organization owner");

      // Soft-delete membership
      await db
        .update(organizationMember)
        .set({ isActive: false, deactivatedAt: new Date() })
        .where(eq(organizationMember.id, input.memberId));

      // Update user record
      await db
        .update(myUser)
        .set({ isOrgUser: false, organizationId: null })
        .where(eq(myUser.id, target.userId));

      return { success: true };
    }),

  invite: adminProcedure
    .input(
      z.object({
        email: z.string().email(),
        role: z.enum(["admin", "manager", "member"]),
        department: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      const callerRole = ctx.user.orgMembership?.role;
      if (callerRole !== "owner" && callerRole !== "admin") {
        throw new Error("Insufficient permissions to invite members");
      }

      // Check if email already has active membership
      const [existingUser] = await db
        .select({ id: myUser.id })
        .from(myUser)
        .where(eq(myUser.email, input.email))
        .limit(1);

      if (existingUser) {
        const [existingMember] = await db
          .select()
          .from(organizationMember)
          .where(
            and(
              eq(organizationMember.userId, existingUser.id),
              eq(organizationMember.organizationId, orgId),
              eq(organizationMember.isActive, true)
            )
          )
          .limit(1);
        if (existingMember) throw new Error("This user is already a member of your organization");
      }

      // Check for pending invite
      const [existingInvite] = await db
        .select()
        .from(organizationInvite)
        .where(
          and(
            eq(organizationInvite.email, input.email),
            eq(organizationInvite.organizationId, orgId),
            eq(organizationInvite.status, "pending")
          )
        )
        .limit(1);
      if (existingInvite) throw new Error("A pending invite already exists for this email");

      // Check member count vs maxMembers
      const [org] = await db
        .select({ maxMembers: organization.maxMembers, name: organization.name })
        .from(organization)
        .where(eq(organization.id, orgId))
        .limit(1);

      const [memberCount] = await db
        .select({ count: count() })
        .from(organizationMember)
        .where(
          and(
            eq(organizationMember.organizationId, orgId),
            eq(organizationMember.isActive, true)
          )
        );

      if (org && Number(memberCount?.count ?? 0) >= org.maxMembers) {
        throw new Error("Organization has reached maximum member limit");
      }

      // Generate token and insert invite
      const token = crypto.randomBytes(32).toString("hex");
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      await db.insert(organizationInvite).values({
        email: input.email,
        role: input.role,
        department: input.department ?? null,
        token,
        status: "pending",
        createdAt: now,
        expiresAt,
        invitedById: ctx.user.id,
        organizationId: orgId,
      });

      // Send invite email
      try {
        await sendInviteEmail(
          input.email,
          org?.name ?? "your organization",
          ctx.user.name ?? ctx.user.email ?? "An admin",
          input.role,
          token
        );
      } catch (err) {
        console.error("[Invite] Failed to send email:", err);
      }

      return { success: true };
    }),

  sendMessage: adminProcedure
    .input(
      z.object({
        memberId: z.number(),
        subject: z.string().min(1),
        message: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      // Look up the member's email
      const [member] = await db
        .select({ userId: organizationMember.userId })
        .from(organizationMember)
        .where(
          and(
            eq(organizationMember.id, input.memberId),
            eq(organizationMember.organizationId, orgId),
            eq(organizationMember.isActive, true)
          )
        )
        .limit(1);

      if (!member) throw new Error("Member not found");

      const [user] = await db
        .select({ email: myUser.email, name: myUser.name })
        .from(myUser)
        .where(eq(myUser.id, member.userId))
        .limit(1);

      if (!user?.email) throw new Error("Member email not found");

      const senderName = ctx.user.name ?? ctx.user.email ?? "Admin";

      await transporter.sendMail({
        from: `ReceiptSync Portal <${ENV.smtpUser}>`,
        to: user.email,
        subject: input.subject,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
            <h2 style="color: #1E1B3A; margin-bottom: 8px;">Message from ${escapeHtml(senderName)}</h2>
            <div style="color: #555; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(input.message)}</div>
            <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
            <p style="color: #aaa; font-size: 11px;">ReceiptSync &middot; Expense tracking made simple</p>
          </div>
        `,
      });

      return { success: true };
    }),

  listInvites: adminProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const orgId = ctx.user.organizationId!;

    const invites = await db
      .select()
      .from(organizationInvite)
      .where(
        and(
          eq(organizationInvite.organizationId, orgId),
          eq(organizationInvite.status, "pending")
        )
      );

    if (invites.length === 0) return [];

    const inviterIds = [...new Set(invites.map((i) => i.invitedById).filter(Boolean))] as number[];
    const inviters =
      inviterIds.length > 0
        ? await db
            .select({ id: myUser.id, name: myUser.name, fullName: myUser.fullName, email: myUser.email })
            .from(myUser)
            .where(inArray(myUser.id, inviterIds))
        : [];
    const inviterMap = new Map(inviters.map((u) => [u.id, u]));

    return invites.map((inv) => {
      const inviter = inv.invitedById ? inviterMap.get(inv.invitedById) : null;
      return {
        id: inv.id,
        email: inv.email,
        role: inv.role,
        department: inv.department,
        createdAt: inv.createdAt,
        expiresAt: inv.expiresAt,
        inviterName: inviter?.name ?? inviter?.fullName ?? inviter?.email ?? "Unknown",
        isExpired: new Date() > inv.expiresAt,
      };
    });
  }),

  cancelInvite: adminProcedure
    .input(z.object({ inviteId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      const [invite] = await db
        .select()
        .from(organizationInvite)
        .where(
          and(
            eq(organizationInvite.id, input.inviteId),
            eq(organizationInvite.organizationId, orgId),
            eq(organizationInvite.status, "pending")
          )
        )
        .limit(1);

      if (!invite) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Pending invite not found." });
      }

      await db
        .update(organizationInvite)
        .set({ status: "cancelled" })
        .where(eq(organizationInvite.id, invite.id));

      return { success: true };
    }),
});

// ── Org router (admin) ──────────────────────────────────────────────────────

const orgRouter = router({
  info: adminProcedure.query(async ({ ctx }) => {
    const db = getDb();
    const orgId = ctx.user.organizationId!;

    const [org] = await db
      .select()
      .from(organization)
      .where(eq(organization.id, orgId))
      .limit(1);

    const [memberCount] = await db
      .select({ count: count() })
      .from(organizationMember)
      .where(
        and(
          eq(organizationMember.organizationId, orgId),
          eq(organizationMember.isActive, true)
        )
      );

    const [receiptStats] = await db
      .select({
        total: count(),
        totalAmount: sum(merchantMaster.totalAmount),
        pending: sql<number>`SUM(CASE WHEN ${merchantMaster.receiptStatus} = 'pending' THEN 1 ELSE 0 END)`,
      })
      .from(merchantMaster)
      .where(eq(merchantMaster.organizationId, orgId));

    // Monthly spend
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const [monthRow] = await db
      .select({ total: sum(merchantMaster.totalAmount) })
      .from(merchantMaster)
      .where(
        and(
          eq(merchantMaster.organizationId, orgId),
          sql`${merchantMaster.purchaseDate} >= ${monthStart.toISOString().slice(0, 10)}`
        )
      );

    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const [lastMonthRow] = await db
      .select({ total: sum(merchantMaster.totalAmount) })
      .from(merchantMaster)
      .where(
        and(
          eq(merchantMaster.organizationId, orgId),
          sql`${merchantMaster.purchaseDate} >= ${lastMonthStart.toISOString().slice(0, 10)}`,
          sql`${merchantMaster.purchaseDate} <= ${lastMonthEnd.toISOString().slice(0, 10)}`
        )
      );

    return {
      ...org,
      memberCount: Number(memberCount?.count ?? 0),
      totalReceipts: Number(receiptStats?.total ?? 0),
      totalAmount: Number(receiptStats?.totalAmount ?? 0),
      pendingReceipts: Number(receiptStats?.pending ?? 0),
      monthlySpend: Number(monthRow?.total ?? 0),
      lastMonthSpend: Number(lastMonthRow?.total ?? 0),
    };
  }),

  updateSettings: adminProcedure
    .input(
      z.object({
        name: z.string().optional(),
        currency: z.string().optional(),
        country: z.string().optional(),
        taxId: z.string().optional(),
        requireApproval: z.boolean().optional(),
        allowMemberDelete: z.boolean().optional(),
        autoCategorize: z.boolean().optional(),
        requireNotesThreshold: z.boolean().optional(),
        notifyNewReceipt: z.boolean().optional(),
        notifyMonthlyReport: z.boolean().optional(),
        notifyBudgetAlerts: z.boolean().optional(),
        notifyNewMember: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      // Only owner/admin can update settings
      const callerRole = ctx.user.orgMembership?.role;
      if (callerRole !== "owner" && callerRole !== "admin") {
        throw new Error("Insufficient permissions");
      }

      const updates: Record<string, unknown> = {};
      if (input.name !== undefined) updates.name = input.name;
      if (input.currency !== undefined) updates.currency = input.currency;
      if (input.country !== undefined) updates.country = input.country;
      if (input.taxId !== undefined) updates.taxId = input.taxId;
      if (input.requireApproval !== undefined) updates.requireApproval = input.requireApproval;
      if (input.allowMemberDelete !== undefined) updates.allowMemberDelete = input.allowMemberDelete;
      if (input.autoCategorize !== undefined) updates.autoCategorize = input.autoCategorize;
      if (input.requireNotesThreshold !== undefined) updates.requireNotesThreshold = input.requireNotesThreshold;
      if (input.notifyNewReceipt !== undefined) updates.notifyNewReceipt = input.notifyNewReceipt;
      if (input.notifyMonthlyReport !== undefined) updates.notifyMonthlyReport = input.notifyMonthlyReport;
      if (input.notifyBudgetAlerts !== undefined) updates.notifyBudgetAlerts = input.notifyBudgetAlerts;
      if (input.notifyNewMember !== undefined) updates.notifyNewMember = input.notifyNewMember;

      if (Object.keys(updates).length > 0) {
        await db
          .update(organization)
          .set(updates)
          .where(eq(organization.id, orgId));
      }

      return { success: true };
    }),

  deleteOrganization: adminProcedure
    .input(z.object({ confirmName: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      // Only owner can delete
      const callerRole = ctx.user.orgMembership?.role;
      if (callerRole !== "owner") {
        throw new Error("Only the organization owner can delete the organization");
      }

      // Verify name matches
      const [org] = await db
        .select({ name: organization.name })
        .from(organization)
        .where(eq(organization.id, orgId))
        .limit(1);

      if (!org || input.confirmName !== org.name) {
        throw new Error("Organization name does not match");
      }

      // Soft-delete
      await db
        .update(organization)
        .set({ isActive: false })
        .where(eq(organization.id, orgId));

      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    }),

  // Org-scoped receipts
  receipts: adminProcedure
    .input(
      z.object({
        status: z.string().optional(),
        category: z.string().optional(),
        memberId: z.number().optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(200).default(50),
        offset: z.number().min(0).default(0),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;
      const filters = input ?? {};

      const conditions = [eq(merchantMaster.organizationId, orgId)];
      if (filters.status) conditions.push(eq(merchantMaster.receiptStatus, filters.status));
      if (filters.category) conditions.push(eq(merchantMaster.category, filters.category));
      if (filters.memberId) conditions.push(eq(merchantMaster.submittedById, filters.memberId));
      if (filters.search) conditions.push(like(merchantMaster.merchantName, `%${filters.search}%`));

      const rows = await db
        .select()
        .from(merchantMaster)
        .where(and(...conditions))
        .orderBy(desc(merchantMaster.purchaseDate), desc(merchantMaster.createdOn))
        .limit(filters.limit)
        .offset(filters.offset);

      // Get submitter names
      const submitterIds = [...new Set(rows.map((r) => r.submittedById).filter((id): id is number => id !== null))];
      const submitters =
        submitterIds.length > 0
          ? await db
              .select({ id: myUser.id, name: myUser.name, email: myUser.email })
              .from(myUser)
              .where(inArray(myUser.id, submitterIds))
          : [];
      const submitterMap = new Map(submitters.map((u) => [u.id, u]));

      return rows.map((r) => {
        const sub = submitterMap.get(r.submittedById ?? 0);
        const name = sub?.name ?? sub?.email ?? "Unknown";
        return {
          ...r,
          // Aliases for frontend compatibility
          merchant: r.merchantName,
          amount: r.totalAmount,
          date: r.purchaseDate ? new Date(r.purchaseDate).toLocaleDateString() : "",
          status: r.receiptStatus ?? "approved",
          memberName: name,
          memberEmail: sub?.email ?? "",
          memberInitials: name.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2),
          memberColor: "bg-violet-500",
        };
      });
    }),

  updateReceiptStatus: adminProcedure
    .input(
      z.object({
        receiptId: z.number(),
        status: z.enum(["approved", "rejected"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const orgId = ctx.user.organizationId!;

      const callerRole = ctx.user.orgMembership?.role;
      if (callerRole !== "owner" && callerRole !== "admin" && callerRole !== "manager") {
        throw new Error("Insufficient permissions");
      }

      await db
        .update(merchantMaster)
        .set({ receiptStatus: input.status })
        .where(
          and(
            eq(merchantMaster.id, input.receiptId),
            eq(merchantMaster.organizationId, orgId)
          )
        );

      return { success: true };
    }),
});

// ── Invite router (public + protected — separate from admin-only members) ────

const inviteRouter = router({
  getByToken: publicProcedure
    .input(z.object({ token: z.string().length(64) }))
    .query(async ({ input }) => {
      const db = getDb();

      const [invite] = await db
        .select()
        .from(organizationInvite)
        .where(eq(organizationInvite.token, input.token))
        .limit(1);

      if (!invite) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invite not found" });
      }

      const [org] = await db
        .select({ name: organization.name })
        .from(organization)
        .where(eq(organization.id, invite.organizationId))
        .limit(1);

      const [inviter] = await db
        .select({ name: myUser.name, fullName: myUser.fullName, email: myUser.email })
        .from(myUser)
        .where(eq(myUser.id, invite.invitedById!))
        .limit(1);

      return {
        email: invite.email,
        role: invite.role,
        department: invite.department,
        orgName: org?.name ?? "Unknown Organization",
        inviterName: inviter?.name ?? inviter?.fullName ?? inviter?.email ?? "An admin",
        isExpired: new Date() > invite.expiresAt,
        isAlreadyAccepted: invite.status !== "pending",
        status: invite.status,
      };
    }),

  accept: protectedProcedure
    .input(z.object({ token: z.string().length(64) }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();

      // Look up invite
      const [invite] = await db
        .select()
        .from(organizationInvite)
        .where(eq(organizationInvite.token, input.token))
        .limit(1);

      if (!invite) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Invite not found" });
      }
      if (invite.status !== "pending") {
        throw new TRPCError({ code: "BAD_REQUEST", message: `This invite has already been ${invite.status}.` });
      }
      if (new Date() > invite.expiresAt) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "This invite has expired. Please ask the admin to send a new one." });
      }
      if (ctx.user.email?.toLowerCase() !== invite.email.toLowerCase()) {
        throw new TRPCError({ code: "FORBIDDEN", message: "This invite was sent to a different email address." });
      }

      // Verify org is active
      const [org] = await db
        .select({ isActive: organization.isActive, maxMembers: organization.maxMembers })
        .from(organization)
        .where(eq(organization.id, invite.organizationId))
        .limit(1);

      if (!org || !org.isActive) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "This organization is no longer active." });
      }

      // Check member limit
      const [{ memberCount }] = await db
        .select({ memberCount: count() })
        .from(organizationMember)
        .where(and(
          eq(organizationMember.organizationId, invite.organizationId),
          eq(organizationMember.isActive, true)
        ));

      if (memberCount >= org.maxMembers) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "This organization has reached its member limit." });
      }

      // Check user not already in another org
      if (ctx.user.isOrgUser && ctx.user.organizationId !== null) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "You are already a member of an organization. Please leave your current organization first." });
      }

      // Check no existing active membership
      const [existing] = await db
        .select({ id: organizationMember.id })
        .from(organizationMember)
        .where(and(
          eq(organizationMember.userId, ctx.user.id),
          eq(organizationMember.organizationId, invite.organizationId),
          eq(organizationMember.isActive, true)
        ))
        .limit(1);

      if (existing) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "You are already an active member of this organization." });
      }

      // Execute in transaction
      await db.transaction(async (tx) => {
        await tx.insert(organizationMember).values({
          role: invite.role,
          department: invite.department,
          employeeId: null,
          isActive: true,
          joinedAt: new Date(),
          deactivatedAt: null,
          organizationId: invite.organizationId,
          userId: ctx.user.id,
        });

        await tx
          .update(myUser)
          .set({ isOrgUser: true, organizationId: invite.organizationId })
          .where(eq(myUser.id, ctx.user.id));

        await tx
          .update(organizationInvite)
          .set({ status: "accepted" })
          .where(eq(organizationInvite.id, invite.id));
      });

      return { success: true, organizationId: invite.organizationId };
    }),
});

// ── Feature flags router ─────────────────────────────────────────────────────
// Public so the unauthenticated landing page can also read flags if needed.

const flagsRouter = router({
  get: publicProcedure.query(() => ({
    uploadEnabled: ENV.uploadEnabled,
  })),
});

// ── Root router ──────────────────────────────────────────────────────────────

export const appRouter = router({
  auth: authRouter,
  receipts: receiptsRouter,
  budget: budgetRouter,
  analytics: analyticsRouter,
  members: membersRouter,
  org: orgRouter,
  invite: inviteRouter,
  flags: flagsRouter,
});

export type AppRouter = typeof appRouter;
