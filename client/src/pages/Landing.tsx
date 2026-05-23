import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Mail, ArrowRight, Loader2, ShieldCheck, User, Building2, Lock } from "lucide-react";
import { useTranslation } from "react-i18next";

type Step = "email" | "otp" | "choose" | "no-access";

export default function Landing() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [, navigate] = useLocation();

  // Check if already logged in
  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });

  const sendOtpMutation = trpc.auth.sendOtp.useMutation();
  const verifyOtpMutation = trpc.auth.verifyOtp.useMutation();

  // If already authenticated, show selector
  useEffect(() => {
    if (meQuery.data) {
      const { hasPortalAccess, hasAdminAccess } = meQuery.data;
      if (hasPortalAccess || hasAdminAccess) {
        setStep("choose");
      } else {
        setStep("no-access");
      }
    }
  }, [meQuery.data]);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const result = await sendOtpMutation.mutateAsync({ email });
      if (result.success) {
        setStep("otp");
      } else {
        setError(result.message);
      }
    } catch (err: any) {
      setError(err.message ?? "Failed to send OTP");
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const result = await verifyOtpMutation.mutateAsync({ email, otp });
      if (result.success) {
        const user = await meQuery.refetch();
        const { hasPortalAccess, hasAdminAccess } = user.data ?? {};
        if (hasPortalAccess || hasAdminAccess) {
          setStep("choose");
        } else {
          setStep("no-access");
        }
      } else {
        setError(result.message);
      }
    } catch (err: any) {
      setError(err.message ?? "Verification failed");
    }
  }

  if (meQuery.isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{
          background: "linear-gradient(135deg, #1E1B3A 0%, #2D2550 60%, #4A3570 100%)",
        }}
      >
        <Loader2 className="w-8 h-8 text-white/60 animate-spin" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6"
      style={{
        background: "linear-gradient(135deg, #1E1B3A 0%, #2D2550 60%, #4A3570 100%)",
        minHeight: "100dvh",
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 mb-3">
        <img src="/receiptsync-logo.png" alt="ReceiptSync" className="w-14 h-14 rounded-2xl shadow-lg" />
        <span className="text-white text-2xl font-bold">ReceiptSync</span>
      </div>
      <p className="text-white/60 text-sm mb-10 text-center">
        {step === "choose" ? t('landing.choosePortal') : t('landing.signIn')}
      </p>

      {/* Card */}
      <div
        className={`w-full rounded-2xl p-6 ${step === "choose" ? "max-w-lg" : "max-w-sm"}`}
        style={{
          background: "rgba(255,255,255,0.07)",
          border: "1px solid rgba(255,255,255,0.12)",
        }}
      >
        {step === "email" && (
          <form onSubmit={handleSendOtp}>
            <label className="block text-white/70 text-sm mb-2">
              {t('landing.emailAddress')}
            </label>
            <div className="relative mb-4">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('landing.emailPlaceholder')}
                required
                autoFocus
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 text-white placeholder-white/30 border border-white/10 focus:border-white/30 outline-none text-sm"
              />
            </div>
            {error && (
              <p className="text-red-400 text-xs mb-3">{error}</p>
            )}
            <button
              type="submit"
              disabled={sendOtpMutation.isPending}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #7B5EA7, #4A3570)" }}
            >
              {sendOtpMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {t('landing.sendCode')}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp}>
            <p className="text-white/70 text-sm mb-1">
              {t('landing.otpSent')}
            </p>
            <p className="text-white font-medium text-sm mb-4">{email}</p>
            <label className="block text-white/70 text-sm mb-2">
              {t('landing.verificationCode')}
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              required
              autoFocus
              maxLength={6}
              className="w-full px-4 py-3 rounded-xl bg-white/10 text-white text-center tracking-[0.5em] text-lg font-mono placeholder-white/30 border border-white/10 focus:border-white/30 outline-none mb-4"
            />
            {error && (
              <p className="text-red-400 text-xs mb-3">{error}</p>
            )}
            <button
              type="submit"
              disabled={verifyOtpMutation.isPending || otp.length !== 6}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #22C55E, #16A34A)" }}
            >
              {verifyOtpMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {t('landing.verifySignIn')}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setError("");
              }}
              className="w-full mt-3 py-2 text-white/50 text-xs hover:text-white/70 transition-colors"
            >
              {t('landing.differentEmail')}
            </button>
          </form>
        )}

        {step === "choose" && meQuery.data && (
          <div>
            <p className="text-white/80 text-sm text-center mb-5">
              {t('landing.welcomeBack')} <span className="text-white font-medium">{meQuery.data.name ?? meQuery.data.email}</span>
            </p>
            <div className="grid grid-cols-2 gap-4">
              {/* Personal Portal card */}
              <button
                onClick={() => meQuery.data!.hasPortalAccess && navigate("/portal")}
                disabled={!meQuery.data.hasPortalAccess}
                className="group relative rounded-xl p-5 text-left transition-all"
                style={{
                  background: meQuery.data.hasPortalAccess
                    ? "rgba(124,94,167,0.25)"
                    : "rgba(255,255,255,0.03)",
                  border: meQuery.data.hasPortalAccess
                    ? "1px solid rgba(124,94,167,0.5)"
                    : "1px solid rgba(255,255,255,0.08)",
                  cursor: meQuery.data.hasPortalAccess ? "pointer" : "default",
                  opacity: meQuery.data.hasPortalAccess ? 1 : 0.5,
                }}
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mb-3"
                  style={{
                    background: meQuery.data.hasPortalAccess
                      ? "linear-gradient(135deg, #7B5EA7, #4A3570)"
                      : "rgba(255,255,255,0.08)",
                  }}
                >
                  {meQuery.data.hasPortalAccess ? (
                    <User className="w-5 h-5 text-white" />
                  ) : (
                    <Lock className="w-5 h-5 text-white/40" />
                  )}
                </div>
                <p className="text-white font-semibold text-sm mb-1">{t('landing.personalPortal')}</p>
                {meQuery.data.hasPortalAccess ? (
                  <p className="text-white/50 text-xs">{t('landing.personalDesc')}</p>
                ) : (
                  <p className="text-white/40 text-xs">{t('landing.requiresPro')}</p>
                )}
                {meQuery.data.hasPortalAccess && (
                  <ArrowRight className="absolute top-5 right-4 w-4 h-4 text-white/30 group-hover:text-white/60 transition-colors" />
                )}
              </button>

              {/* Corporate Dashboard card */}
              <button
                onClick={() => meQuery.data!.hasAdminAccess && navigate("/admin")}
                disabled={!meQuery.data.hasAdminAccess}
                className="group relative rounded-xl p-5 text-left transition-all"
                style={{
                  background: meQuery.data.hasAdminAccess
                    ? "rgba(34,197,94,0.15)"
                    : "rgba(255,255,255,0.03)",
                  border: meQuery.data.hasAdminAccess
                    ? "1px solid rgba(34,197,94,0.4)"
                    : "1px solid rgba(255,255,255,0.08)",
                  cursor: meQuery.data.hasAdminAccess ? "pointer" : "default",
                  opacity: meQuery.data.hasAdminAccess ? 1 : 0.5,
                }}
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mb-3"
                  style={{
                    background: meQuery.data.hasAdminAccess
                      ? "linear-gradient(135deg, #22C55E, #16A34A)"
                      : "rgba(255,255,255,0.08)",
                  }}
                >
                  {meQuery.data.hasAdminAccess ? (
                    <Building2 className="w-5 h-5 text-white" />
                  ) : (
                    <Lock className="w-5 h-5 text-white/40" />
                  )}
                </div>
                <p className="text-white font-semibold text-sm mb-1">{t('landing.corporateDashboard')}</p>
                {meQuery.data.hasAdminAccess ? (
                  <p className="text-white/50 text-xs">{t('landing.corporateDesc')}</p>
                ) : (
                  <p className="text-white/40 text-xs">{t('landing.requiresCorp')}</p>
                )}
                {meQuery.data.hasAdminAccess && (
                  <ArrowRight className="absolute top-5 right-4 w-4 h-4 text-white/30 group-hover:text-white/60 transition-colors" />
                )}
              </button>
            </div>
          </div>
        )}

        {step === "no-access" && (
          <div className="text-center">
            <p className="text-white text-base font-semibold mb-2">
              {t('landing.noSubscription')}
            </p>
            <p className="text-white/60 text-sm mb-4">
              {t('landing.noSubDesc')}
            </p>
            <button
              onClick={() => {
                setStep("email");
                setEmail("");
                setOtp("");
                setError("");
              }}
              className="text-violet-400 text-sm hover:text-violet-300 transition-colors"
            >
              {t('landing.tryDifferent')}
            </button>
          </div>
        )}
      </div>

      <p className="text-white/30 text-xs mt-10">{t('landing.webPortal')}</p>
    </div>
  );
}
