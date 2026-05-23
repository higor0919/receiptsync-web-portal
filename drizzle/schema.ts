import {
  bigint,
  boolean,
  date,
  datetime,
  double,
  int,
  json,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

// ── admin_app_myuser ─────────────────────────────────────────────────────────
export const myUser = mysqlTable("admin_app_myuser", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  isSuperuser: boolean("is_superuser").notNull().default(false),
  name: varchar("name", { length: 100 }),
  email: varchar("email", { length: 254 }),
  password: varchar("password", { length: 200 }),
  userName: varchar("user_name", { length: 200 }),
  fullName: varchar("full_name", { length: 100 }),
  loginType: varchar("login_type", { length: 100 }),
  firebaseToken: varchar("firebase_token", { length: 300 }),
  isStaff: boolean("is_staff").notNull().default(false),
  isUser: boolean("is_user").notNull().default(true),
  isGoogleConnected: boolean("is_google_connected").notNull().default(false),
  isNotification: boolean("is_notification").default(false),
  createdDatetime: datetime("created_datime", { fsp: 6 }),
  deletedDatetime: datetime("deleted_datime", { fsp: 6 }),
  deactivateDatetime: datetime("deactivate_datime", { fsp: 6 }),
  lastLogin: datetime("last_login", { fsp: 6 }),
  profileStatus: varchar("profile_status", { length: 200 }).notNull().default("Active"),
  currency: varchar("currency", { length: 200 }),
  age: varchar("age", { length: 100 }),
  gender: varchar("gender", { length: 100 }),
  oneDayFreeTrialStartsAt: datetime("one_day_free_trial_starts_at", { fsp: 6 }),
  isPro: boolean("is_pro").notNull().default(false),
  scanResetDate: date("scan_reset_date"),
  scansLimit: int("scans_limit").notNull().default(10),
  scansUsed: int("scans_used").notNull().default(0),
  language: varchar("language", { length: 10 }).default("en"),
  isOrgUser: boolean("is_org_user").notNull().default(false),
  organizationId: bigint("organization_id", { mode: "number" }),
});

export type MyUser = typeof myUser.$inferSelect;

// ── admin_app_merchantmaster ─────────────────────────────────────────────────
export const merchantMaster = mysqlTable("admin_app_merchantmaster", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  merchantName: varchar("merchant_name", { length: 200 }),
  category: varchar("category", { length: 200 }),
  purchaseDate: date("purchase_date"),
  totalAmount: double("total_amount"),
  totalTax: double("total_tax"),
  taxRate: double("tax_rate"),
  registrationNumber: varchar("registration_number", { length: 20 }),
  paymentMethod: varchar("payment_method", { length: 200 }),
  imagePaths: json("image_paths").$type<string[]>().notNull().default([]),
  fkUserId: bigint("fk_user_id", { mode: "number" }),
  createdOn: datetime("created_on", { fsp: 6 }),
  currency: varchar("currency", { length: 200 }),
  cardDetails: varchar("card_details", { length: 200 }),
  department: varchar("department", { length: 100 }),
  isOrgReceipt: boolean("is_org_receipt").notNull().default(false),
  organizationId: bigint("organization_id", { mode: "number" }),
  receiptStatus: varchar("receipt_status", { length: 20 }).default("approved"),
  submittedById: bigint("submitted_by_id", { mode: "number" }),
  businessPurpose: varchar("business_purpose", { length: 500 }),
  attendees: varchar("attendees", { length: 500 }),
});

export type MerchantMaster = typeof merchantMaster.$inferSelect;

// ── admin_app_itemmaster ─────────────────────────────────────────────────────
export const itemMaster = mysqlTable("admin_app_itemmaster", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  itemName: varchar("item_name", { length: 200 }),
  itemQuantity: int("item_quantity"),
  totalPrice: double("total_price"),
  fkMerchantId: bigint("fk_merchant_id", { mode: "number" }),
});

export type ItemMaster = typeof itemMaster.$inferSelect;

// ── admin_app_subscription ───────────────────────────────────────────────────
export const subscription = mysqlTable("admin_app_subscription", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  productId: varchar("product_id", { length: 100 }).notNull(),
  planType: varchar("plan_type", { length: 10 }).notNull(),
  purchaseDate: datetime("purchase_date", { fsp: 6 }).notNull(),
  trialEndDate: datetime("trial_end_date", { fsp: 6 }),
  subscriptionEndDate: datetime("subscription_end_date", { fsp: 6 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  platform: varchar("platform", { length: 10 }).notNull(),
  receipt: text("receipt").notNull(),
  fkUserId: bigint("fk_user_id", { mode: "number" }),
});

export type Subscription = typeof subscription.$inferSelect;

// ── admin_app_otpmaster ──────────────────────────────────────────────────────
export const otpMaster = mysqlTable("admin_app_otpmaster", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  email: varchar("email", { length: 254 }).notNull(),
  otpHash: varchar("otp_hash", { length: 128 }).notNull(),
  requestType: varchar("request_type", { length: 20 }).notNull(),
  createdAt: datetime("created_at", { fsp: 6 }).notNull(),
  expiresAt: datetime("expires_at", { fsp: 6 }).notNull(),
  attempts: int("attempts").notNull().default(0),
  isUsed: boolean("is_used").notNull().default(false),
});

export type OTPMaster = typeof otpMaster.$inferSelect;

// ── org_app_organization ─────────────────────────────────────────────────────
export const organization = mysqlTable("org_app_organization", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  slug: varchar("slug", { length: 200 }).notNull(),
  planType: varchar("plan_type", { length: 20 }).notNull().default("starter"),
  maxMembers: int("max_members").notNull().default(5),
  currency: varchar("currency", { length: 10 }),
  country: varchar("country", { length: 100 }),
  taxId: varchar("tax_id", { length: 100 }),
  isActive: boolean("is_active").notNull().default(true),
  requireApproval: boolean("require_approval").notNull().default(true),
  allowMemberDelete: boolean("allow_member_delete").notNull().default(false),
  autoCategorize: boolean("auto_categorize").notNull().default(true),
  requireNotesThreshold: boolean("require_notes_threshold").notNull().default(true),
  notifyNewReceipt: boolean("notify_new_receipt").notNull().default(true),
  notifyMonthlyReport: boolean("notify_monthly_report").notNull().default(true),
  notifyBudgetAlerts: boolean("notify_budget_alerts").notNull().default(false),
  notifyNewMember: boolean("notify_new_member").notNull().default(true),
  createdAt: datetime("created_at", { fsp: 6 }).notNull(),
  updatedAt: datetime("updated_at", { fsp: 6 }).notNull(),
});

export type Organization = typeof organization.$inferSelect;

// ── org_app_organizationmember ───────────────────────────────────────────────
export const organizationMember = mysqlTable("org_app_organizationmember", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  role: varchar("role", { length: 20 }).notNull().default("member"),
  department: varchar("department", { length: 100 }),
  employeeId: varchar("employee_id", { length: 100 }),
  isActive: boolean("is_active").notNull().default(true),
  joinedAt: datetime("joined_at", { fsp: 6 }).notNull(),
  deactivatedAt: datetime("deactivated_at", { fsp: 6 }),
  organizationId: bigint("organization_id", { mode: "number" }).notNull(),
  userId: bigint("user_id", { mode: "number" }).notNull(),
});

export type OrganizationMember = typeof organizationMember.$inferSelect;

// ── org_app_organizationinvite ───────────────────────────────────────────────
export const organizationInvite = mysqlTable("org_app_organizationinvite", {
  id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
  email: varchar("email", { length: 254 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("member"),
  department: varchar("department", { length: 100 }),
  token: varchar("token", { length: 64 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: datetime("created_at", { fsp: 6 }).notNull(),
  expiresAt: datetime("expires_at", { fsp: 6 }).notNull(),
  invitedById: bigint("invited_by_id", { mode: "number" }),
  organizationId: bigint("organization_id", { mode: "number" }).notNull(),
});

export type OrganizationInvite = typeof organizationInvite.$inferSelect;

// ── portal_budgets ───────────────────────────────────────────────────────────
export const portalBudgets = mysqlTable("portal_budgets", {
  id: int("id").autoincrement().primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull(),
  category: varchar("category", { length: 100 }),
  monthlyLimit: double("monthly_limit"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

export type PortalBudget = typeof portalBudgets.$inferSelect;
