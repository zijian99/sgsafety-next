import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Radio, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import { DEMO_CREDENTIALS } from '@/services/dataProvider';

export function LoginPage() {
  const { signIn, isDemoMode } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as { from?: string; roleHint?: string } | null) ?? null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleAutoFill = (role: 'citizen' | 'responder') => {
    const creds = DEMO_CREDENTIALS[role];
    setEmail(creds.email);
    setPassword(creds.password);
    setErrorMsg('');
    pushToast(`Filled ${role === 'responder' ? 'Responder' : 'Citizen'} demo credentials`, {
      description: 'Click Sign In to enter the interactive portal.',
      tone: 'info',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      const profile = await signIn(email, password);
      setPassword('');
      pushToast(`Welcome back, ${profile.displayName}`, {
        description:
          profile.role === 'responder'
            ? 'Responder Command Workbench unlocked.'
            : 'Citizen Safety Portal unlocked.',
        tone: 'success',
      });

      const target =
        state?.from && state.from.startsWith('/')
          ? state.from
          : profile.role === 'responder'
            ? '/responder'
            : '/citizen';
      navigate(target, { replace: true });
    } catch {
      setErrorMsg('Invalid email or password. Please verify your credentials or use Auto-fill Demo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] px-5 py-12 sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-5xl items-stretch gap-8 lg:grid-cols-12">
        {/* 左侧欢迎视觉 */}
        <div className="flex flex-col justify-between rounded-3xl border border-harbor-200/80 bg-gradient-to-br from-harbor-50 via-white to-sky-50 p-8 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-harbor-700 ring-1 ring-harbor-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Dual-Role Safety Access
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-harbor-950">
              Sign in to SG Safety Next
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Report neighbourhood hazards as a Citizen Volunteer or manage live dispatches, AED
              readiness, and community advisories in the Responder Workbench.
            </p>
          </div>

          <div className="my-6 flex justify-center">
            <img
              src={ILLUSTRATIONS.authWelcome}
              alt="SG Safety welcome navigator"
              className="h-60 w-auto object-contain drop-shadow-md"
            />
          </div>

          <p className="text-xs text-slate-500">
            Session data stays isolated in browser sessionStorage during Interactive Demo mode.
          </p>
        </div>

        {/* 右侧表单与一键 Demo 填入 */}
        <div className="card-surface p-8 lg:col-span-7">
          {isDemoMode ? (
            <div className="mb-6 rounded-2xl border border-harbor-200 bg-harbor-50/70 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-harbor-800">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Auto-fill Demo Credentials (Zero-Config Interactive Mode)
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleAutoFill('citizen')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-harbor-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-harbor-800 hover:bg-harbor-50"
                >
                  <UserCheck className="h-4 w-4 text-harbor-600" />
                  Auto-fill Citizen Demo
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoFill('responder')}
                  className="flex items-center justify-center gap-2 rounded-xl bg-harbor-700 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800"
                >
                  <Radio className="h-4 w-4" />
                  Auto-fill Responder Demo
                </button>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  required
                  maxLength={128}
                  autoComplete="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="citizen@sgsafety.sg"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-slate-800"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-11 pl-10 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg ? (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
                {errorMsg}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-harbor-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-harbor-800 disabled:opacity-60"
            >
              {submitting ? 'Signing In…' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            New to SG Safety Next?{' '}
            <Link to="/register" className="font-semibold text-harbor-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
