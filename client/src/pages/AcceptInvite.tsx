import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Mail, ArrowRight, Loader2, Building2, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";

type Step = "loading" | "login-email" | "login-otp" | "review" | "error" | "accepted";

function InviteSummary({ invite }: { invite: { orgName: string; inviterName: string; role: string; department: string | null } }) {
  return (
    <div className="mb-5 p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.05)" }}>
      <div className="flex items-center gap-2 mb-2">
        <Building2 className="w-5 h-5 text-purple-300" />
        <span className="text-white font-semibold">{invite.orgName}</span>
      </div>
      <p className="text-white/60 text-sm">
        <span className="text-white/80">{invite.inviterName}</span> invited you to join as{" "}
        <span className="text-white/80 capitalize">{invite.role}</span>
        {invite.department ? ` in ${invite.department}` : ""}
      </p>
    </div>
  );
}

export default function AcceptInvite() {
  const [, params] = useRoute("/invite/:token");
  const token = params?.token ?? "";
  const [, navigate] = useLocation();

  const [step, setStep] = useState<Step>("loading");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");

  const inviteQuery = trpc.invite.getByToken.useQuery(
    { token },
    { retry: false, refetchOnWindowFocus: false, enabled: token.length === 64 }
  );

  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });

  const sendOtpMutation = trpc.auth.sendOtp.useMutation();
  const verifyOtpMutation = trpc.auth.verifyOtp.useMutation();
  const acceptMutation = trpc.invite.accept.useMutation();

  useEffect(() => {
    if (inviteQuery.isLoading || meQuery.isLoading) {
      setStep("loading");
      return;
    }

    if (inviteQuery.error || !inviteQuery.data) {
      setError(inviteQuery.error?.message ?? "Invite not found.");
      setStep("error");
      return;
    }

    const invite = inviteQuery.data;

    if (invite.isAlreadyAccepted) {
      setError(`This invitation has already been ${invite.status}.`);
      setStep("error");
      return;
    }
    if (invite.isExpired) {
      setError("This invitation has expired. Please ask the admin to send a new one.");
      setStep("error");
      return;
    }

    if (!meQuery.data) {
      setEmail(invite.email);
      setStep("login-email");
      return;
    }

    if (meQuery.data.email?.toLowerCase() !== invite.email.toLowerCase()) {
      setError(
        `This invitation was sent to ${invite.email}. You are logged in as ${meQuery.data.email}. Please log out and log in with the correct email.`
      );
      setStep("error");
      return;
    }

    setStep("review");
  }, [inviteQuery.data, inviteQuery.error, inviteQuery.isLoading, meQuery.data, meQuery.isLoading]);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const result = await sendOtpMutation.mutateAsync({ email });
      if (result.success) {
        setStep("login-otp");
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
        await meQuery.refetch();
      } else {
        setError(result.message);
      }
    } catch (err: any) {
      setError(err.message ?? "Verification failed");
    }
  }

  async function handleAccept() {
    setError("");
    try {
      await acceptMutation.mutateAsync({ token });
      setStep("accepted");
      toast.success("You've joined the organization!");
      setTimeout(() => navigate("/"), 2000);
    } catch (err: any) {
      setError(err.message ?? "Failed to accept invitation");
      setStep("error");
    }
  }

  const invite = inviteQuery.data;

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
        {step === "accepted" ? "Welcome aboard!" : "Organization Invitation"}
      </p>

      {/* Loading */}
      {step === "loading" && (
        <Loader2 className="w-8 h-8 text-white/60 animate-spin" />
      )}

      {/* Error */}
      {step === "error" && (
        <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
          <div className="flex flex-col items-center text-center">
            <XCircle className="w-12 h-12 text-red-400 mb-4" />
            <p className="text-white/80 text-sm mb-6">{error}</p>
            <button
              onClick={() => navigate("/")}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white"
              style={{ background: "linear-gradient(135deg, #7B5EA7, #4A3570)" }}
            >
              Go Home
            </button>
          </div>
        </div>
      )}

      {/* Login - Email step */}
      {step === "login-email" && (
        <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
          {invite && <InviteSummary invite={invite} />}
          <p className="text-white/70 text-sm mb-4">Sign in to accept this invitation.</p>
          <form onSubmit={handleSendOtp}>
            <label className="block text-white/70 text-sm mb-2">Email Address</label>
            <div className="relative mb-4">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <input
                type="email"
                value={email}
                readOnly
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/10 text-white/60 border border-white/10 outline-none text-sm cursor-not-allowed"
              />
            </div>
            {error && <p className="text-red-400 text-xs mb-3">{error}</p>}
            <button
              type="submit"
              disabled={sendOtpMutation.isPending}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #7B5EA7, #4A3570)" }}
            >
              {sendOtpMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>Send Code <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Login - OTP step */}
      {step === "login-otp" && (
        <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
          {invite && <InviteSummary invite={invite} />}
          <form onSubmit={handleVerifyOtp}>
            <p className="text-white/70 text-sm mb-1">Code sent to</p>
            <p className="text-white font-medium text-sm mb-4">{email}</p>
            <label className="block text-white/70 text-sm mb-2">Verification Code</label>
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
            {error && <p className="text-red-400 text-xs mb-3">{error}</p>}
            <button
              type="submit"
              disabled={verifyOtpMutation.isPending || otp.length !== 6}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #22C55E, #16A34A)" }}
            >
              {verifyOtpMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>Verify & Sign In <ArrowRight className="w-4 h-4" /></>
              )}
            </button>
            <button
              type="button"
              onClick={() => { setStep("login-email"); setOtp(""); setError(""); }}
              className="w-full mt-3 py-2 text-white/50 text-xs hover:text-white/70 transition-colors"
            >
              Use a different email
            </button>
          </form>
        </div>
      )}

      {/* Review & Accept */}
      {step === "review" && invite && (
        <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
          {invite && <InviteSummary invite={invite} />}
          <p className="text-white/60 text-sm mb-5">
            You'll be added as a <span className="text-white/80 capitalize">{invite.role}</span> and gain access to the organization's portal.
          </p>
          {error && <p className="text-red-400 text-xs mb-3">{error}</p>}
          <button
            onClick={handleAccept}
            disabled={acceptMutation.isPending}
            className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
            style={{ background: "linear-gradient(135deg, #22C55E, #16A34A)" }}
          >
            {acceptMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>Accept Invitation <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </div>
      )}

      {/* Accepted */}
      {step === "accepted" && (
        <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }}>
          <div className="flex flex-col items-center text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mb-4" />
            <h3 className="text-white font-semibold text-lg mb-2">You're In!</h3>
            <p className="text-white/60 text-sm mb-4">
              You've successfully joined {invite?.orgName ?? "the organization"}.
            </p>
            <div className="flex items-center gap-2 text-white/40 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Redirecting...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
