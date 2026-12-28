import {
  Boxes,
  ClipboardList,
  Factory,
  Handshake,
  Landmark,
  Loader2,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface AuthLoginScreenProps {
  onSignIn: () => Promise<void>;
  onContinueLocal: () => void;
  signingIn: boolean;
  errorMessage?: string | null;
}

const SUITE_MODULES = [
  {
    code: 'WMS',
    name: 'Warehouse Management',
    desc: 'Rack layout mapping, bin tracking, and stock control.',
    icon: Boxes,
    accent: 'text-[#ff6b35] bg-orange-50 border-orange-200/80',
  },
  {
    code: 'PRS',
    name: 'Part Requester',
    desc: 'Material requisition cart, approvals, and attachments.',
    icon: ClipboardList,
    accent: 'text-[#00838f] bg-cyan-50 border-cyan-200/80',
  },
  {
    code: 'HRM',
    name: 'Human Resources',
    desc: 'Employee directory, shifts, and daily attendance log.',
    icon: Users,
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-200/80',
  },
  {
    code: 'CRM',
    name: 'Customer Relations',
    desc: 'Lead tracking, sales pipeline stages, and deal values.',
    icon: Handshake,
    accent: 'text-amber-700 bg-amber-50 border-amber-200/80',
  },
  {
    code: 'ERP',
    name: 'Resource Planning',
    desc: 'Purchase orders, sales orders, and approval status.',
    icon: Landmark,
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
  },
  {
    code: 'MES',
    name: 'Manufacturing Execution',
    desc: 'Shop-floor work orders, output meters, and QC checks.',
    icon: Factory,
    accent: 'text-sky-700 bg-sky-50 border-sky-200/80',
  },
] as const;

export function AuthLoginScreen({
  onSignIn,
  onContinueLocal,
  signingIn,
  errorMessage,
}: AuthLoginScreenProps) {
  return (
    <div className="min-h-screen bg-[#f4f1ee] text-stone-900 flex flex-col justify-center px-4 py-10 pb-20">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Company Brand & Module Overview */}
        <section className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 28 24"
                className="w-8 h-7 shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <rect x="0" y="9" width="2.5" height="6" rx="1.25" fill="#fb923c" />
                <rect x="4.5" y="6" width="2.5" height="12" rx="1.25" fill="#f97316" />
                <rect x="9" y="3" width="2.5" height="18" rx="1.25" fill="#ff6b35" />
                <rect x="13.5" y="1" width="2.5" height="22" rx="1.25" fill="#ea580c" />
                <rect x="18" y="4" width="2.5" height="16" rx="1.25" fill="#ff6b35" />
                <rect x="22.5" y="8" width="2.5" height="8" rx="1.25" fill="#fb923c" />
              </svg>
              <div>
                <p className="text-sm font-bold tracking-tight text-stone-900">
                  PT Sepuh Trismatek Nusa
                </p>
                <p className="text-xs text-stone-500">Enterprise Operations Suite</p>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 mt-6 leading-tight">
              Unified Company Management System
            </h1>
            <p className="text-sm text-stone-600 mt-2 leading-relaxed max-w-xl">
              Manage warehouse inventory, part requisitions, workforce attendance, customer
              pipelines, procurement orders, and shop-floor production from one workspace synced to
              Cloud Firestore.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SUITE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.code}
                  className="p-3 rounded-xl border border-stone-200/80 bg-stone-50/60 flex items-start gap-3"
                >
                  <span
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${mod.accent}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-900">
                      {mod.code} · {mod.name}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">{mod.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Google Account Sign-In Card */}
        <section className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Firebase Authentication &amp; Cloud Sync
            </div>

            <div>
              <h2 className="text-xl font-semibold tracking-tight text-stone-900">
                Sign in to your workspace
              </h2>
              <p className="text-xs text-stone-500 mt-1.5 leading-relaxed">
                Continue with your Google account to save and sync all WMS, HRM, CRM, ERP, and MES
                records securely in Firestore.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {errorMessage && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-red-200 bg-red-50 text-red-800 text-xs leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="w-full h-11 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2.5 shadow-xs cursor-pointer disabled:cursor-not-allowed"
            >
              {signingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 5.04c1.66 0 3.15.57 4.32 1.69l3.24-3.24C17.61 1.67 15.05.6 12 .6 7.46.6 3.56 3.21 1.67 7.01l3.77 2.93C6.33 7.12 8.93 5.04 12 5.04z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.17-2 3.71-4.95 3.71-8.7z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.44 14.06A7.13 7.13 0 0 1 5.06 12c0-.72.13-1.42.38-2.06L1.67 7.01A11.39 11.39 0 0 0 .6 12c0 1.84.44 3.58 1.07 4.99l3.77-2.93z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23.4c3.05 0 5.61-1.01 7.48-2.73l-3.71-2.88c-1.01.68-2.3 1.08-3.77 1.08-3.07 0-5.67-2.08-6.56-4.88L1.67 16.92C3.56 20.79 7.46 23.4 12 23.4z"
                    />
                  </svg>
                  Continue with Google
                </>
              )}
            </button>

            <div className="relative py-1 flex items-center">
              <div className="flex-1 border-t border-stone-200" />
              <span className="px-2.5 text-[11px] text-stone-400">or</span>
              <div className="flex-1 border-t border-stone-200" />
            </div>

            <button
              type="button"
              onClick={onContinueLocal}
              disabled={signingIn}
              className="w-full h-10 px-4 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-medium transition-colors cursor-pointer"
            >
              Explore Preview Mode (Local)
            </button>
          </div>

          <p className="text-[11px] text-stone-400 leading-relaxed">
            Preview mode uses browser local storage only. Sign in with Google to persist and share
            updates in Firestore.
          </p>
        </section>
      </div>

      {/* Floating copyright footer */}
      <footer className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-1.5rem)] px-4 py-1.5 bg-white/95 backdrop-blur-xs border border-slate-200/90 rounded-full shadow-md text-[11px] sm:text-xs text-slate-600 whitespace-nowrap truncate">
        &copy; {new Date().getFullYear()}{' '}
        <strong className="text-slate-800">PT Sepuh Trismatek Nusa</strong>. All rights reserved.
      </footer>
    </div>
  );
}
