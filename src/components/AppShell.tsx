import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Contrast,
  HeartPulse,
  LogOut,
  MapPin,
  Menu,
  PhoneCall,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import { useAccessibility, type FontScale } from '@/contexts/AccessibilityContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

const FONT_OPTIONS: Array<{ value: FontScale; label: string }> = [
  { value: 'standard', label: 'A' },
  { value: 'large', label: 'A+' },
  { value: 'xl', label: 'A++' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isDemoMode, signOut, resetDemo } = useAuth();
  const { fontScale, setFontScale, highContrast, setHighContrast, reducedMotion, setReducedMotion } =
    useAccessibility();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/aed-map', label: 'AED Map' },
    { to: '/guide', label: 'CPR & 995 Guide' },
    { to: '/about', label: 'About' },
    ...(user?.role === 'citizen'
      ? [
          { to: '/citizen', label: 'Citizen Hub', end: true },
          { to: '/citizen/report', label: 'Report Hazard' },
        ]
      : []),
    ...(user?.role === 'responder' ? [{ to: '/responder', label: 'Responder Workbench' }] : []),
  ];

  const handleResetDemo = async () => {
    try {
      await resetDemo();
      pushToast('Demo workspace reset', {
        description: 'Incidents, AED inspections, alerts, and session restored to initial snapshot.',
        tone: 'info',
      });
      navigate('/');
    } catch {
      pushToast('Unable to reset demo state', { tone: 'error' });
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      pushToast('Signed out cleanly', { tone: 'info' });
      navigate('/');
    } catch {
      pushToast('Sign-out failed', { tone: 'error' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* 顶部应急与无障碍控制条 */}
      <div className="border-b border-harbor-800/15 bg-harbor-900 text-slate-100">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-5 py-1.5 text-xs sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
              <PhoneCall className="h-3.5 w-3.5" />
              Singapore Emergency:
              <a href="tel:995" className="underline decoration-amber-300/60 hover:text-white">
                995 (SCDF)
              </a>
              <span className="text-slate-400">·</span>
              <a href="tel:999" className="underline decoration-amber-300/60 hover:text-white">
                999 (SPF)
              </a>
              <span className="hidden text-slate-400 sm:inline">·</span>
              <a
                href="tel:1777"
                className="hidden underline decoration-amber-300/60 hover:text-white sm:inline"
              >
                1777 (Non-Emergency)
              </a>
            </span>

            {isDemoMode ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-harbor-800 px-2.5 py-0.5 text-[11px] font-medium text-sky-200 ring-1 ring-sky-400/30">
                <Sparkles className="h-3 w-3 text-amber-300" />
                Interactive Demo
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-white/20"
                  title="Reset demo session data"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  Reset
                </button>
              </span>
            ) : null}
          </div>

          {/* 常驻 A11y 无障碍控制条 */}
          <div className="flex items-center gap-2" role="region" aria-label="Accessibility controls">
            <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5">
              <span className="px-1.5 text-[11px] text-slate-300" aria-hidden="true">
                <Type className="h-3 w-3" />
              </span>
              {FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFontScale(opt.value)}
                  aria-pressed={fontScale === opt.value}
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                    fontScale === opt.value
                      ? 'bg-white text-harbor-900'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setHighContrast(!highContrast)}
              aria-pressed={highContrast}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                highContrast
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Contrast className="h-3 w-3" />
              <span className="hidden sm:inline">Contrast</span>
            </button>

            <button
              type="button"
              onClick={() => setReducedMotion(!reducedMotion)}
              aria-pressed={reducedMotion}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                reducedMotion
                  ? 'bg-sky-300 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Activity className="h-3 w-3" />
              <span className="hidden sm:inline">Calm Motion</span>
            </button>
          </div>
        </div>
      </div>

      {/* 主导航栏 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-harbor-700 to-harbor-500 text-white shadow-sm">
              <HeartPulse className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-harbor-900">
                SG Safety<span className="text-harbor-500"> Next</span>
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Public Safety & AED Network
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-medium ${
                    isActive
                      ? 'bg-harbor-50 text-harbor-700 ring-1 ring-harbor-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <Link
                  to={user.role === 'responder' ? '/responder' : '/citizen'}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 hover:border-harbor-300 hover:bg-harbor-50"
                >
                  {user.role === 'responder' ? (
                    <Radio className="h-4 w-4 text-harbor-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-harbor-600" />
                  )}
                  <span>{user.displayName}</span>
                  <span className="rounded-md bg-harbor-700 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-harbor-700 hover:bg-harbor-50"
                >
                  Sign In
                </Link>
                <Link
                  to="/aed-map"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-harbor-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-harbor-800"
                >
                  <MapPin className="h-4 w-4" />
                  Find Nearest AED
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen ? (
          <div className="animate-pop-in border-t border-slate-200 bg-white px-5 py-4 md:hidden">
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-harbor-50 text-harbor-700' : 'text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-2 border-t border-slate-200 pt-3">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void handleSignOut();
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-left text-sm font-semibold text-slate-700"
                  >
                    Sign Out ({user.displayName})
                  </button>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full rounded-xl bg-harbor-700 px-3.5 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Sign In / Demo Accounts
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-[1600px] px-5 py-10 sm:px-8 lg:px-12">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-harbor-700 text-white">
                  <HeartPulse className="h-4 w-4" />
                </span>
                <span className="text-base font-bold text-harbor-900">SG Safety Next</span>
              </div>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
                Civic public safety and automated external defibrillator (AED) response platform for
                Singapore. Connects live data.gov.sg registries with community hazard reporting and
                responder dispatch workflows.
              </p>
              <p className="mt-3 text-xs text-slate-500">
                Disclaimer: SG Safety Next is an informational civic-tech platform and does not
                replace official SCDF (995) or SPF (999) dispatch channels. In any life-threatening
                emergency, call 995 or 999 immediately.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/aed-map" className="hover:text-harbor-700">
                    Interactive AED Map
                  </Link>
                </li>
                <li>
                  <Link to="/guide" className="hover:text-harbor-700">
                    CPR & 995 First-Aid Guide
                  </Link>
                </li>
                <li>
                  <Link to="/citizen/report" className="hover:text-harbor-700">
                    Citizen Hazard Reporting
                  </Link>
                </li>
                <li>
                  <Link to="/responder" className="hover:text-harbor-700">
                    Responder Workbench
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Singapore Hotlines
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <strong className="text-rose-700">995</strong> — SCDF Emergency Ambulance & Fire
                </li>
                <li>
                  <strong className="text-harbor-800">999</strong> — Singapore Police Force
                </li>
                <li>
                  <strong className="text-slate-800">1777</strong> — Non-Emergency Ambulance
                </li>
                <li>
                  <strong className="text-slate-800">71999</strong> — Police Emergency SMS
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} SG Safety Next · Built for Singapore Civic Safety</span>
            <span>Open Data: data.gov.sg SCDF AED Registry · Map: OpenStreetMap / Leaflet</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
