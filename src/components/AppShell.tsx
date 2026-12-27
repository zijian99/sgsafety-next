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
    { to: '/', label: 'Overview', end: true },
    { to: '/aed-map', label: 'AED Map' },
    { to: '/guide', label: 'CPR & 995' },
    { to: '/about', label: 'About' },
    ...(user?.role === 'citizen'
      ? [
          { to: '/citizen', label: 'Citizen Hub', end: true },
          { to: '/citizen/report', label: 'Report Hazard' },
        ]
      : []),
    ...(user?.role === 'responder' ? [{ to: '/responder', label: 'Workbench' }] : []),
  ];

  const handleResetDemo = async () => {
    try {
      await resetDemo();
      pushToast('Demo workspace reset', {
        description: 'Incidents, AED inspections, alerts, and session restored.',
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
      {/* 轻盈一体化通透顶栏：顶部细微水蓝发光线 + 主导航 + 胶囊工具条 */}
      <header className="sticky top-0 z-40 border-b border-miku-200/75 bg-white/88 backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#5CE6F5] via-[#22C4D8] to-[#38BDF8]"
        />

        {/* 常驻精简控制行：应急速拨 + Demo Reset + A11y */}
        <div className="border-b border-miku-100/80 bg-[#ECFCFE]/75">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2 px-5 py-1.5 text-xs sm:px-8 lg:px-12">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 font-semibold text-slate-700 ring-1 ring-miku-200/80">
                <PhoneCall className="h-3 w-3 text-[#FF3B6B]" />
                <a href="tel:995" className="font-bold text-[#E11D48] hover:underline">
                  995 SCDF
                </a>
                <span className="text-miku-300">/</span>
                <a href="tel:999" className="font-bold text-miku-700 hover:underline">
                  999 SPF
                </a>
                <span className="hidden text-miku-300 sm:inline">/</span>
                <a
                  href="tel:1777"
                  className="hidden font-medium text-slate-600 hover:text-miku-700 sm:inline"
                >
                  1777 Non-Urgent
                </a>
              </div>

              {isDemoMode ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-miku-900 ring-1 ring-miku-300/80">
                  <Sparkles className="h-3 w-3 text-miku-500" />
                  Interactive Demo
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-miku-100 px-1.5 py-0.5 text-[10px] font-bold text-miku-900 hover:bg-miku-200"
                    title="Reset demo session data"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    Reset
                  </button>
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5" role="region" aria-label="Accessibility controls">
              <div className="inline-flex items-center rounded-full bg-white p-0.5 ring-1 ring-miku-200/90">
                <span className="px-1.5 text-miku-600" aria-hidden="true">
                  <Type className="h-3 w-3" />
                </span>
                {FONT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFontScale(opt.value)}
                    aria-pressed={fontScale === opt.value}
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      fontScale === opt.value
                        ? 'bg-miku-500 text-white'
                        : 'text-slate-600 hover:bg-miku-50'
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
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                  highContrast
                    ? 'bg-slate-900 text-white ring-slate-900'
                    : 'bg-white text-slate-700 ring-miku-200/90 hover:bg-miku-50'
                }`}
              >
                <Contrast className="h-3 w-3" />
                <span className="hidden sm:inline">Contrast</span>
              </button>

              <button
                type="button"
                onClick={() => setReducedMotion(!reducedMotion)}
                aria-pressed={reducedMotion}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                  reducedMotion
                    ? 'bg-miku-500 text-white ring-miku-500'
                    : 'bg-white text-slate-700 ring-miku-200/90 hover:bg-miku-50'
                }`}
              >
                <Activity className="h-3 w-3" />
                <span className="hidden sm:inline">Calm Motion</span>
              </button>
            </div>
          </div>
        </div>

        {/* 主导航行 */}
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
          <Link to="/" className="group flex items-center gap-3">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5CE6F5] via-[#22C4D8] to-[#0EA5E9] text-white shadow-[0_6px_18px_-6px_rgba(34,196,216,0.75)]">
              <HeartPulse className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="flex items-center gap-1.5 text-base font-extrabold tracking-tight text-slate-900">
                SG Safety
                <span className="rounded-md bg-miku-100 px-1.5 py-0.5 text-xs font-extrabold text-miku-700">
                  NEXT
                </span>
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                Singapore AED & Civic Response
              </span>
            </div>
          </Link>

          <nav
            className="hidden items-center gap-1 rounded-full border border-miku-200/70 bg-miku-50/55 p-1 md:flex"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-full px-4 py-1.5 text-sm font-semibold ${
                    isActive
                      ? 'bg-white text-miku-700 shadow-xs ring-1 ring-miku-200/80'
                      : 'text-slate-600 hover:text-slate-900'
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
                  className="inline-flex items-center gap-2 rounded-full border border-miku-200 bg-miku-50/70 px-3.5 py-1.5 text-sm font-semibold text-slate-800 hover:border-miku-400 hover:bg-miku-100/70"
                >
                  {user.role === 'responder' ? (
                    <Radio className="h-4 w-4 text-miku-600" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-miku-600" />
                  )}
                  <span>{user.displayName}</span>
                  <span className="rounded-full bg-miku-500 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-miku-50 hover:text-miku-700"
                >
                  Sign In
                </Link>
                <Link to="/aed-map" className="btn-miku rounded-full px-4 py-2 text-sm">
                  <MapPin className="h-4 w-4" />
                  AED Locator
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-xl p-2 text-slate-600 hover:bg-miku-50 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen ? (
          <div className="animate-pop-in border-t border-miku-100 bg-white px-5 py-4 md:hidden">
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-miku-50 text-miku-700' : 'text-slate-700 hover:bg-slate-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-2 border-t border-slate-100 pt-3">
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
                    className="btn-miku block w-full px-3.5 py-2.5 text-center text-sm"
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

      <footer className="mt-20 border-t border-miku-200/70 bg-white">
        <div className="mx-auto max-w-[1600px] px-5 py-10 sm:px-8 lg:px-12">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#5CE6F5] to-[#0EA5E9] text-white">
                  <HeartPulse className="h-4 w-4" />
                </span>
                <span className="text-base font-extrabold text-slate-900">SG Safety Next</span>
              </div>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
                Singapore civic public safety and automated external defibrillator (AED) response
                platform. Blends live data.gov.sg registries with AI-assisted hazard reporting and
                responder dispatch workflows.
              </p>
              <p className="mt-3 text-xs text-slate-500">
                Disclaimer: SG Safety Next is an informational civic-tech platform and does not
                replace official SCDF (995) or SPF (999) dispatch channels.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wider text-miku-700 uppercase">
                Navigation
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/aed-map" className="hover:text-miku-600">
                    Interactive AED Map
                  </Link>
                </li>
                <li>
                  <Link to="/guide" className="hover:text-miku-600">
                    CPR & 995 Playbook
                  </Link>
                </li>
                <li>
                  <Link to="/citizen/report" className="hover:text-miku-600">
                    Citizen Hazard Reporting
                  </Link>
                </li>
                <li>
                  <Link to="/responder" className="hover:text-miku-600">
                    Responder Workbench
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wider text-miku-700 uppercase">
                Singapore Hotlines
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <strong className="text-[#E11D48]">995</strong> — SCDF Emergency Ambulance & Fire
                </li>
                <li>
                  <strong className="text-miku-700">999</strong> — Singapore Police Force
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

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-miku-100 pt-6 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} SG Safety Next · Singapore Civic Safety Network</span>
            <span>Open Data: data.gov.sg SCDF AED Registry · Map: OpenStreetMap / Leaflet</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
