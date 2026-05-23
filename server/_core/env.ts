const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error("FATAL: JWT_SECRET environment variable is missing or too short (min 32 chars). Server will not start.");
}

export const ENV = {
  cookieSecret: jwtSecret,
  databaseUrl: process.env.DATABASE_URL ?? "",
  isProduction: process.env.NODE_ENV === "production",
  smtpHost: process.env.SMTP_HOST ?? "smtp.gmail.com",
  smtpPort: parseInt(process.env.SMTP_PORT ?? "587"),
  smtpUser: process.env.SMTP_USER ?? "",
  smtpPass: process.env.SMTP_PASS ?? "",
  // Upload feature → Django proxy.  Server-side only — never expose to client bundle.
  djangoBaseUrl: process.env.DJANGO_BASE_URL ?? "http://127.0.0.1:8000",
  portalServiceToken: process.env.PORTAL_SERVICE_TOKEN ?? "",
  uploadEnabled: process.env.PORTAL_UPLOAD_ENABLED === "true",
};
