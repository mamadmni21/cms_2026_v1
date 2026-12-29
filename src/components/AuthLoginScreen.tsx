import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  Eye,
  EyeOff,
  Factory,
  Handshake,
  Landmark,
  Loader2,
  ShieldCheck,
  ShoppingCart,
  Users,
  Wallet,
} from 'lucide-react';

export interface EmailRegistrationPayload {
  fullName: string;
  department: string;
  email: string;
  password: string;
}

interface AuthLoginScreenProps {
  onSignIn: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailRegister: (payload: EmailRegistrationPayload) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onContinueLocal: () => void;
  signingIn: boolean;
  firebaseConfigured: boolean;
  errorMessage?: string | null;
}

type AuthMode = 'signin' | 'register';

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
    desc: 'Kanban pipeline, contacts, timeline, automation, and audit logs.',
    icon: Handshake,
    accent: 'text-amber-700 bg-amber-50 border-amber-200/80',
  },
  {
    code: 'FIN',
    name: 'Finance & Accounting',
    desc: 'Cash flow journal, AR/AP invoices, budgets vs actual, and CSV reports.',
    icon: Wallet,
    accent: 'text-teal-700 bg-teal-50 border-teal-200/80',
  },
  {
    code: 'PRC',
    name: 'Purchasing & Procurement',
    desc: 'Purchase requests, approval-to-PO flow, orders, and vendor directory.',
    icon: ShoppingCart,
    accent: 'text-rose-700 bg-rose-50 border-rose-200/80',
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

const DEPARTMENTS = [
  'Production',
  'Warehouse & Logistics',
  'Maintenance',
  'Quality Control',
  'Human Resources',
  'Procurement',
  'Sales & CRM',
  'Finance',
  'Engineering',
] as const;

export function AuthLoginScreen({
  onSignIn,
  onEmailSignIn,
  onEmailRegister,
  onResetPassword,
  onContinueLocal,
  signingIn,
  firebaseConfigured,
  errorMessage,
}: AuthLoginScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const displayedError = localError || errorMessage;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setInfoMessage(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signin') {
      if (!password) {
        setLocalError('Please enter your password.');
        return;
      }
      await onEmailSignIn(trimmedEmail, password);
      setPassword('');
      return;
    }

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setLocalError('Please enter your full name (2–120 characters).');
      return;
    }
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    await onEmailRegister({
      fullName: trimmedName,
      department: department.trim() || 'Production',
      email: trimmedEmail,
      password,
    });
    setPassword('');
    setConfirmPassword('');
  };

  const handleForgotPassword = async () => {
    setLocalError(null);
    setInfoMessage(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError('Enter your email address above first to receive a password reset link.');
      return;
    }
    await onResetPassword(trimmedEmail);
    setInfoMessage(`If an account exists for ${trimmedEmail}, a password reset email has been sent.`);
  };

  return (
    <div className="min-h-screen bg-[#f4f1ee] text-stone-900 flex flex-col justify-center px-4 py-10 pb-20">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Company Brand & Module Overview */}
        <section className="lg:col-span-6 xl:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-xl border border-stone-200/80 bg-white overflow-hidden shrink-0 flex items-center justify-center shadow-xs">
                <img
                  src="/trixula-logo.jpg"
                  alt="Trixula logo"
                  className="w-full h-full object-contain scale-145"
                />
              </span>
              <div>
                <p className="text-lg font-bold tracking-tight text-stone-900 leading-tight">
                  Trixula
                </p>
                <p className="text-xs text-stone-500">by PT Sepuh Trismatek Nusa</p>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900 mt-6 leading-tight">
              Unified Company Management System
            </h1>
            <p className="text-sm text-stone-600 mt-2 leading-relaxed max-w-xl">
              Manage warehouse inventory, part requisitions, workforce attendance, customer
              pipelines, finance &amp; accounting, purchasing &amp; procurement, ERP orders, and
              shop-floor production from one workspace synced to Cloud Firestore.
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

        {/* Right: Sign-In & Registration Card */}
        <section className="lg:col-span-6 xl:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Firebase Authentication &amp; Cloud Sync
            </div>

            <div>
              <h2 className="text-xl font-semibold tracking-tight text-stone-900">
                {mode === 'signin' ? 'Sign in to your workspace' : 'Create your account'}
              </h2>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                {mode === 'signin'
                  ? 'Use your email and password or continue with Google to sync records in Firestore.'
                  : 'Register with your email and password. A verification link will be sent to enable cloud writes.'}
              </p>
            </div>

            {!firebaseConfigured && (
              <div
                role="status"
                className="p-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs leading-relaxed flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Firebase environment variables are not active in this build. Set{' '}
                  <strong className="font-semibold">VITE_FIREBASE_*</strong> in Vercel Environment
                  Variables (without quotes) and trigger a <strong className="font-semibold">Redeploy</strong>, or
                  use Preview Mode below.
                </span>
              </div>
            )}

            {/* Mode Switcher */}
            <div
              className="grid grid-cols-2 p-1 rounded-xl bg-stone-100 border border-stone-200/80"
              role="tablist"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => switchMode('signin')}
                className={`h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Create Account
              </button>
            </div>

            {displayedError && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-red-200 bg-red-50 text-red-800 text-xs leading-relaxed"
              >
                {displayedError}
              </div>
            )}

            {infoMessage && (
              <div
                role="status"
                className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs leading-relaxed"
              >
                {infoMessage}
              </div>
            )}

            <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-3" noValidate>
              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="auth-full-name"
                      className="block text-[11px] font-semibold text-stone-700 mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-full-name"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Budi Santoso"
                      disabled={signingIn}
                      className="w-full h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b35]/30 focus:border-[#ff6b35]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-department"
                      className="block text-[11px] font-semibold text-stone-700 mb-1"
                    >
                      Department
                    </label>
                    <select
                      id="auth-department"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      disabled={signingIn}
                      className="w-full h-9 px-2.5 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#ff6b35]/30 focus:border-[#ff6b35]"
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-[11px] font-semibold text-stone-700 mb-1"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  disabled={signingIn}
                  className="w-full h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b35]/30 focus:border-[#ff6b35]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="auth-password"
                    className="block text-[11px] font-semibold text-stone-700"
                  >
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => void handleForgotPassword()}
                      disabled={signingIn}
                      className="text-[11px] font-medium text-[#00838f] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    required
                    minLength={mode === 'register' ? 8 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter password'}
                    disabled={signingIn}
                    className="w-full h-9 pl-3 pr-9 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b35]/30 focus:border-[#ff6b35]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-[11px] font-semibold text-stone-700 mb-1"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    disabled={signingIn}
                    className="w-full h-9 px-3 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#ff6b35]/30 focus:border-[#ff6b35]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="w-full h-10 px-4 rounded-xl bg-[#ff6b35] hover:bg-[#ea580c] disabled:bg-stone-300 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:cursor-not-allowed"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === 'signin' ? 'Signing in...' : 'Creating account...'}
                  </>
                ) : mode === 'signin' ? (
                  'Sign In with Email'
                ) : (
                  'Create Account'
                )}
              </button>
            </form>
          </div>

          <div className="space-y-2.5">
            <div className="relative flex items-center">
              <div className="flex-1 border-t border-stone-200" />
              <span className="px-2.5 text-[11px] text-stone-400">or</span>
              <div className="flex-1 border-t border-stone-200" />
            </div>

            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={signingIn}
              className="w-full h-10 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2.5 shadow-xs cursor-pointer disabled:cursor-not-allowed"
            >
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
            </button>

            <button
              type="button"
              onClick={onContinueLocal}
              disabled={signingIn}
              className="w-full h-9 px-4 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-medium transition-colors cursor-pointer"
            >
              Explore Preview Mode (Local)
            </button>

            <p className="text-[11px] text-stone-400 leading-relaxed text-center pt-0.5">
              Preview mode uses browser local storage only. Sign in to persist and share updates in
              Firestore.
            </p>
          </div>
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
