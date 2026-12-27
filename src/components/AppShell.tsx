import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Contrast,
  HeartPulse,
  LogOut,
  Menu,
  PhoneCall,
  Radio,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAccessibility, type FontScale } from '@/contexts/AccessibilityContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';

const FONT_OPTIONS: Array<{ value: FontScale; label: string }> = [
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
  { value: 'xl', label: 'XL' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, isDemoMode, signOut, resetDemo } = useAuth();
  const { fontScale, setFontScale, highContrast, setHighContrast, reducedMotion, setReducedMotion } =
    useAccessibility();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const a11yRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!a11yOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (a11yRef.current && !a11yRef.current.contains(e.target as Node)) {
        setA11yOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [a11yOpen]);

  const navItems = [
    { to: '/', label: 'Home', end: true },
    { to: '/aed-map', label: 'AED Map' },
    { to: '/guide', label: 'CPR Guide' },
    { to: '/about', label: 'About' },
    ...(user?.role === 'citizen'
      ? [
          { to: '/citizen', label: 'Citizen Hub', end: true },
          { to: '/citizen/report', label: 'Report' },
        ]
      : []),
    ...(user?.role === 'responder' ? [{ to: '/responder', label: 'Workbench' }] : []),
  ];

  const handleResetDemo = async () => {
    try {
      await resetDemo();
      pushToast('Demo session reset', {
        description: 'Restored initial Singapore incidents, AED statuses, and alerts.',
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
      pushToast('Signed out', { tone: 'info' });
      navigate('/');
    } catch {
      pushToast('Sign-out failed', { tone: 'error' });
    }
  };

  const a11yCustomized = fontScale !== 'standard' || highContrast || reducedMotion;

  return (
    <div className="flex min-h-screen flex-col">
      {/* 单行清爽顶栏（64px），顶部 2px 初音水蓝流光线 */}
      <header className="sticky top-0 z-40 border-b border-miku-200/60 bg-white/90 backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="h-[2.5px] w-full bg-gradient-to-r from-[#5CE6F5] via-[#22C4D8] to-[#38BDF8]"
        />

        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
          {/* 极简品牌标识 */}
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#5CE6F5] via-[#22C4D8] to-[#0EA5E9] text-white shadow-[0_6px_16px_-6px_rgba(34,196,216,0.75)]">
              <HeartPulse className="h-5 w-5" />
            </span>
            <span className="text-lg font-black tracking-tight text-slate-950">sgsafety</span>
          </Link>

          {/* 干净纯文字主导航 */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-semibold ${
                    isActive
                      ? 'bg-miku-50 text-miku-700'
                      : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-950'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* 右侧克制操作组：995 应急指引 + A11y 弹出菜单 + Demo Reset + 账号 */}
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => {
                pushToast('Singapore Emergency Hotline: 995 (SCDF)', {
                  description:
                    'Web demo safety guard — no call is placed. In a real emergency, dial 995 on your phone.',
                  tone: 'warning',
                });
                navigate('/guide');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-extrabold text-[#E11D48] hover:bg-rose-100"
              title="View 995 emergency guide (does not place a real call)"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              995
            </button>

            {isDemoMode ? (
              <button
                type="button"
                onClick={handleResetDemo}
                title="Interactive Demo Mode — Click to reset demo data"
                className="inline-flex items-center gap-1 rounded-full border border-miku-200 bg-miku-50/70 px-2.5 py-1.5 text-xs font-semibold text-miku-800 hover:bg-miku-100"
              >
                <RotateCcw className="h-3.5 w-3.5 text-miku-600" />
                <span>Demo</span>
              </button>
            ) : null}

            {/* 紧凑 A11y 弹出控制面板 */}
            <div ref={a11yRef} className="relative">
              <button
                type="button"
                onClick={() => setA11yOpen((v) => !v)}
                aria-expanded={a11yOpen}
                aria-label="Accessibility settings"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-semibold ${
                  a11yCustomized || a11yOpen
                    ? 'border-miku-400 bg-miku-50 text-miku-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>A11y</span>
              </button>

              {a11yOpen ? (
                <div className="animate-pop-in absolute right-0 mt-2 w-64 rounded-2xl border border-miku-200 bg-white p-4 shadow-xl">
                  <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Display & Accessibility
                  </p>

                  <div className="mt-3">
                    <p className="text-xs font-semibold text-slate-700">Text Size</p>
                    <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
                      {FONT_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setFontScale(opt.value)}
                          aria-pressed={fontScale === opt.value}
                          className={`rounded-lg py-1.5 text-xs font-bold ${
                            fontScale === opt.value
                              ? 'bg-miku-500 text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <button
                      type="button"
                      onClick={() => setHighContrast(!highContrast)}
                      aria-pressed={highContrast}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold ${
                        highContrast
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Contrast className="h-3.5 w-3.5" />
                        High Contrast
                      </span>
                      <span>{highContrast ? 'On' : 'Off'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setReducedMotion(!reducedMotion)}
                      aria-pressed={reducedMotion}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold ${
                        reducedMotion
                          ? 'border-miku-500 bg-miku-500 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Activity className="h-3.5 w-3.5" />
                        Calm Motion
                      </span>
                      <span>{reducedMotion ? 'On' : 'Off'}</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {user ? (
              <div className="ml-1 flex items-center gap-2">
                <Link
                  to={user.role === 'responder' ? '/responder' : '/citizen'}
                  className="inline-flex items-center gap-1.5 rounded-full border border-miku-200 bg-miku-50/70 px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-miku-400"
                >
                  {user.role === 'responder' ? (
                    <Radio className="h-3.5 w-3.5 text-miku-600" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5 text-miku-600" />
                  )}
                  <span>{user.displayName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="ml-1 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-semibold text-slate-800 hover:border-miku-300 hover:bg-miku-50 hover:text-miku-800"
              >
                Sign In
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="rounded-xl p-2 text-slate-600 hover:bg-miku-50 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen ? (
          <div className="animate-pop-in border-t border-miku-100 bg-white px-5 py-4 md:hidden">
            <div className="flex flex-col gap-1">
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
              <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    pushToast('Singapore Emergency Hotline: 995 (SCDF)', {
                      description:
                        'Web demo safety guard — no call is placed. In a real emergency, dial 995 on your phone.',
                      tone: 'warning',
                    });
                    navigate('/guide');
                  }}
                  className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-extrabold text-[#E11D48]"
                >
                  995 Guide
                </button>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void handleSignOut();
                    }}
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700"
                  >
                    Sign Out
                  </button>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-miku flex-1 py-2 text-center text-sm"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 border-t border-miku-100 bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-5 py-10 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#5CE6F5] to-[#0EA5E9] text-white">
                <HeartPulse className="h-4 w-4" />
              </span>
              <span className="text-base font-black text-slate-950">sgsafety</span>
            </div>
            <p className="text-xs text-slate-500">
              Informational Singapore public safety companion. Always dial{' '}
              <strong className="text-[#E11D48]">995 (SCDF)</strong> or{' '}
              <strong className="text-slate-800">999 (SPF)</strong> in life-threatening emergencies.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm font-medium text-slate-600">
            <Link to="/aed-map" className="hover:text-miku-600">
              AED Map
            </Link>
            <Link to="/guide" className="hover:text-miku-600">
              CPR Guide
            </Link>
            <Link to="/citizen/report" className="hover:text-miku-600">
              Report Hazard
            </Link>
            <Link to="/responder" className="hover:text-miku-600">
              Responder Desk
            </Link>
            <Link to="/about" className="hover:text-miku-600">
              About
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
