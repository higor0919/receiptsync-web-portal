import { Receipt, Building2, User, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'wouter';

export default function Landing() {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6"
      style={{ background: 'linear-gradient(135deg, #1E1B3A 0%, #2D2550 60%, #4A3570 100%)' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg"
          style={{ background: 'linear-gradient(135deg, #7B5EA7, #9B7EC8)' }}
        >
          <Receipt className="w-6 h-6 text-white" />
        </div>
        <span
          className="text-white text-2xl font-bold"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ReceiptSync
        </span>
      </div>

      <p className="text-white/60 text-sm mb-12 text-center">
        Choose your portal to continue
      </p>

      {/* Portal cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full max-w-2xl">

        {/* User Personal Portal */}
        <Link href="/portal">
          <a className="group block rounded-2xl p-6 cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-2xl"
             style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}>
            <div className="flex items-start justify-between mb-5">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                   style={{ background: 'linear-gradient(135deg, #22C55E, #16A34A)' }}>
                <User className="w-6 h-6 text-white" />
              </div>
              <ArrowRight className="w-5 h-5 text-white/30 group-hover:text-white/70 group-hover:translate-x-1 transition-all" />
            </div>
            <h2 className="text-white text-lg font-bold mb-1" style={{ fontFamily: 'var(--font-display)' }}>
              Personal Portal
            </h2>
            <p className="text-white/50 text-sm mb-5">
              View and manage your own receipts, spending insights, and budget alerts.
            </p>
            <div className="space-y-2">
              {['My Receipts & History', 'Spending Insights & Charts', 'Budget & Alert Rules', 'Account Settings'].map(f => (
                <div key={f} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span className="text-white/60 text-xs">{f}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 w-full py-2.5 rounded-xl text-center text-sm font-semibold text-white transition-opacity"
                 style={{ background: 'linear-gradient(135deg, #22C55E, #16A34A)' }}>
              Open Personal Portal →
            </div>
          </a>
        </Link>

        {/* Admin / Corporate Dashboard */}
        <Link href="/admin">
          <a className="group block rounded-2xl p-6 cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-2xl"
             style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }}>
            <div className="flex items-start justify-between mb-5">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center"
                   style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}>
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <ArrowRight className="w-5 h-5 text-white/30 group-hover:text-white/70 group-hover:translate-x-1 transition-all" />
            </div>
            <h2 className="text-white text-lg font-bold mb-1" style={{ fontFamily: 'var(--font-display)' }}>
              Admin Dashboard
            </h2>
            <p className="text-white/50 text-sm mb-5">
              Manage your organization, team members, receipts, and corporate analytics.
            </p>
            <div className="space-y-2">
              {['Team Member Management', 'Organization-wide Receipts', 'Corporate Analytics', 'Invite & Role Control'].map(f => (
                <div key={f} className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                  <span className="text-white/60 text-xs">{f}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 w-full py-2.5 rounded-xl text-center text-sm font-semibold text-white transition-opacity"
                 style={{ background: 'linear-gradient(135deg, #7B5EA7, #4A3570)' }}>
              Open Admin Dashboard →
            </div>
          </a>
        </Link>
      </div>

      {/* Footer */}
      <p className="text-white/30 text-xs mt-10">
        ReceiptSync · Corporate Plan · Acme Corp
      </p>
    </div>
  );
}
