import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Download,
  HeartPulse,
  MapPin,
  Navigation,
  PhoneCall,
  QrCode,
  Radio,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import { ALERT_SEVERITY_STYLES, formatRelativeTime } from '@/lib/labels';
import { getDataProvider } from '@/services/dataProvider';
import type { SafetyAlert, SafetyIncident } from '@/types/models';

type PhoneScreen = 'radar' | 'sos' | 'alerts';

const QUICK_DISTRICTS = [
  { name: 'Bishan', postal: '579837' },
  { name: 'Orchard', postal: '238801' },
  { name: 'Marina Bay', postal: '018972' },
  { name: 'NTU Campus', postal: '639798' },
  { name: 'Tampines', postal: '528523' },
  { name: 'Jurong East', postal: '608549' },
];

const ROLE_SHOWCASE = [
  {
    id: 'citizen',
    label: 'Citizen App',
    title: 'Everyday Preparedness in One Tap',
    subtitle: 'Mobile App + Citizen Web Hub',
    img: ILLUSTRATIONS.roleCitizen,
    desc: 'Built for commuters, joggers, students, and families across Singapore. Find the closest 24-hour AED, report neighbourhood hazards with GPS pins, and verify nearby advisories.',
    highlights: [
      'Instant GPS & 6-digit Singapore postal AED radar',
      '1-sentence AI hazard report with automatic 995/999 red-flag alert',
      'Live status tracking from Open → Dispatched → Resolved',
    ],
    ctaLabel: 'Open Citizen Web Demo',
    ctaTo: '/citizen/report',
  },
  {
    id: 'dispatcher',
    label: 'Responder Desk',
    title: 'Wide-Screen Command & Dispatch',
    subtitle: 'Web Operations Workbench',
    img: ILLUSTRATIONS.roleDispatcher,
    desc: 'While citizens use the mobile app on the move, community first responders and coordinators triage live severity queues and broadcast verified neighbourhood alerts from the web console.',
    highlights: [
      'Severity-sorted live incident stream with instant search',
      'One-click unit dispatch & chronological field timeline',
      'Human-reviewed community advisory broadcast to app users',
    ],
    ctaLabel: 'Launch Responder Workbench',
    ctaTo: '/responder',
  },
  {
    id: 'engineer',
    label: 'AED Ops Team',
    title: 'Islandwide AED Readiness Tracking',
    subtitle: 'Preventive Battery & Pad Audits',
    img: ILLUSTRATIONS.roleTechnician,
    desc: 'Keep every public defibrillator ready when seconds count. Track lithium battery cycles, electrode pad expiry dates, and cabinet alarm reports in real time.',
    highlights: [
      'Flagged AEDs surface automatically to maintenance crews',
      'Update battery & adult/paediatric pad expiry dates in seconds',
      'Operational status syncs immediately to the public AED map',
    ],
    ctaLabel: 'Inspect AED Map',
    ctaTo: '/aed-map',
  },
  {
    id: 'copilot',
    label: 'AI Safety Co-Pilot',
    title: 'Deterministic Guardrails + Gemini',
    subtitle: 'Zero-Key Local Safety Engine',
    img: ILLUSTRATIONS.roleAiCopilot,
    desc: 'Works offline and with zero API keys via Singapore clinical & public-safety rules. Hard red-flag triggers for cardiac arrest, active fire, or violence can never be downgraded.',
    highlights: [
      'Auto-extracts category, severity, and title from plain text',
      'Surfaces immediate step-by-step CPR & evacuation instructions',
      'Optional server-side Gemini proxy (/api/ai) keeps keys off browsers',
    ],
    ctaLabel: 'Test AI Co-Pilot Now',
    ctaTo: '/citizen/report',
  },
];

const FAQS = [
  {
    q: 'Is SG Safety available on mobile and on the web?',
    a: 'Yes. SG Safety is designed as a Singapore mobile companion app (iOS & Android) backed by this web platform for instant browser access, public AED lookup, and the wide-screen Responder Command Workbench.',
  },
  {
    q: 'Does the app replace calling 995 or 999?',
    a: 'Never. For any life-threatening medical emergency, active fire, or violent incident, always call 995 (SCDF) or 999 (SPF) first. SG Safety accelerates finding the nearest 24h AED and guiding bystander CPR while help is en route.',
  },
  {
    q: 'Where do the Singapore AED locations come from?',
    a: 'Live records are pulled directly from data.gov.sg (SCDF AED Registry) and merged with a verified 36-landmark Singapore fallback dataset so the map remains fast and reliable even during rate limits.',
  },
  {
    q: 'Can I preview both Citizen and Responder workflows right in my browser?',
    a: 'Yes. Click Try Web Demo or Sign In and use Auto-fill Demo to switch between Citizen Volunteer and Community Responder accounts with zero setup.',
  },
];

// 风格化二维码 SVG（用于下载弹窗展示，避免依赖外部二维码接口）
function StylizedQrGraphic() {
  const cells = [
    '11111110101101111111',
    '10000010010101000001',
    '10111010111001011101',
    '10111010001101011101',
    '10111010101001011101',
    '10000010110101000001',
    '11111110101011111111',
    '00000000110010000000',
    '10110111001101101011',
    '01001010110010010110',
    '11011101011101101101',
    '00100110100110110010',
    '10111011011001011101',
    '00000000101101001010',
    '11111110010110110111',
    '10000010101001001001',
    '10111010110111011110',
    '10111010001100101001',
    '10000010110011010110',
    '11111110101101101101',
  ];

  return (
    <svg viewBox="0 0 20 20" className="h-36 w-36 rounded-xl bg-white p-2.5 ring-1 ring-miku-200">
      {cells.map((row, y) =>
        row.split('').map((bit, x) =>
          bit === '1' ? (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="0.92"
              height="0.92"
              rx="0.18"
              fill={x < 7 && y < 7 ? '#0EA5BE' : '#0F172A'}
            />
          ) : null
        )
      )}
    </svg>
  );
}

export function HomePage() {
  const { user, demoVersion } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [incidents, setIncidents] = useState<SafetyIncident[]>([]);
  const [postalQuick, setPostalQuick] = useState('');
  const [phoneScreen, setPhoneScreen] = useState<PhoneScreen>('radar');
  const [activeRoleId, setActiveRoleId] = useState(ROLE_SHOWCASE[0]!.id);
  const [openFaq, setOpenFaq] = useState(0);
  const [downloadModal, setDownloadModal] = useState<'ios' | 'android' | 'qr' | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const provider = await getDataProvider();
        const [alertList, incList] = await Promise.all([
          provider.listAlerts(),
          provider.listIncidents(),
        ]);
        if (!active) return;
        setAlerts(alertList.filter((a) => a.active));
        setIncidents(incList);
      } catch (err) {
        console.error('[HomePage] failed to load overview stats', err);
      }
    })();
    return () => {
      active = false;
    };
  }, [demoVersion]);

  const activeRole = ROLE_SHOWCASE.find((r) => r.id === activeRoleId) ?? ROLE_SHOWCASE[0]!;
  const openIncidentsCount = incidents.filter((i) => i.status !== 'resolved').length;
  const topAlert = alerts[0];

  const handleQuickPostalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = postalQuick.replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleaned)) {
      pushToast('Enter a 6-digit Singapore postal code', {
        description: 'Example: 579837 (Bishan) or 238801 (Orchard).',
        tone: 'warning',
      });
      return;
    }
    navigate(`/aed-map?postal=${cleaned}`);
  };

  return (
    <div className="space-y-20 pb-8">
      {/* 全宽通透初音水蓝 Hero：左侧 App 主张 + 下载入口，右侧交互式手机 App 模型 + 浮动 Chibi */}
      <section className="bg-miku-grid relative overflow-hidden border-b border-miku-200/70 bg-gradient-to-b from-[#E5FAFD] via-[#F4FCFE] to-[#F5FCFE]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-[#39D5E6]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/6 h-80 w-80 rounded-full bg-[#67E4F2]/25 blur-3xl"
        />

        <div className="relative mx-auto max-w-[1600px] px-5 pt-8 pb-16 sm:px-8 lg:px-12 lg:pt-12 lg:pb-20">
          {/* 轻盈单行实时社区安全脉冲条 */}
          {topAlert ? (
            <div className="mb-8 inline-flex max-w-full flex-wrap items-center gap-2.5 rounded-full border border-miku-200 bg-white/90 py-1.5 pr-4 pl-2 text-xs shadow-xs backdrop-blur-md">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  ALERT_SEVERITY_STYLES[topAlert.severity].badge
                }`}
              >
                Live {topAlert.severity}
              </span>
              <span className="truncate font-semibold text-slate-800">{topAlert.title}</span>
              <span className="hidden text-slate-400 sm:inline">·</span>
              <span className="hidden text-slate-500 sm:inline">
                {topAlert.area} ({formatRelativeTime(topAlert.publishedAt)})
              </span>
              <Link
                to="/citizen"
                className="inline-flex items-center gap-1 font-bold text-miku-600 hover:text-miku-700"
              >
                Feed
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ) : null}

          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* 左栏：App 产品定位 + 下载按钮 + 6 位邮编速查 */}
            <div className="space-y-7 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-miku-300/80 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-miku-700 shadow-2xs">
                <Smartphone className="h-3.5 w-3.5 text-miku-500" />
                SG Safety App · iOS, Android & Live Web Companion
              </div>

              <h1 className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl xl:text-[56px] xl:leading-[1.08]">
                Carry Singapore’s{' '}
                <span className="bg-gradient-to-r from-[#0EA5BE] via-[#22C4D8] to-[#0284C7] bg-clip-text text-transparent">
                  AED & Safety Radar
                </span>{' '}
                in your pocket.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Download the SG Safety app for instant GPS AED routing, lock-screen weather & hazard
                alerts, and 1-tap 995 guidance — or launch our full interactive Web AED Map and
                Responder Command Desk right in your browser.
              </p>

              {/* App 下载主 CTA 组 */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDownloadModal('ios')}
                  className="inline-flex items-center gap-3 rounded-2xl bg-slate-950 px-5 py-3 text-left text-white shadow-md hover:bg-slate-800"
                >
                  <Download className="h-5 w-5 text-[#67E4F2]" />
                  <span className="leading-tight">
                    <span className="block text-[10px] font-medium text-slate-300">
                      Download on the
                    </span>
                    <span className="block text-sm font-bold">App Store (iOS)</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDownloadModal('android')}
                  className="btn-miku rounded-2xl px-5 py-3 text-left"
                >
                  <Smartphone className="h-5 w-5 text-white" />
                  <span className="leading-tight">
                    <span className="block text-[10px] font-medium text-miku-50">Get it on</span>
                    <span className="block text-sm font-bold">Google Play</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDownloadModal('qr')}
                  className="inline-flex items-center gap-2 rounded-2xl border border-miku-300 bg-white/95 px-4 py-3.5 text-sm font-bold text-miku-800 hover:bg-miku-50"
                >
                  <QrCode className="h-4 w-4 text-miku-600" />
                  Scan QR
                </button>
              </div>

              {/* Hero 内置 6 位新加坡邮编速查条 */}
              <form
                onSubmit={handleQuickPostalSubmit}
                className="flex max-w-xl flex-col gap-2 rounded-2xl border border-miku-200/90 bg-white/95 p-2 shadow-[0_10px_30px_-15px_rgba(14,165,190,0.28)] sm:flex-row sm:items-center"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-miku-500" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={postalQuick}
                    onChange={(e) => setPostalQuick(e.target.value.replace(/\D/g, ''))}
                    placeholder="Try live web AED map: enter 6-digit SG postal (e.g. 238801)"
                    className="w-full rounded-xl bg-transparent py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-miku shrink-0 px-4 py-2.5 text-sm">
                  Find AEDs
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* 关键指标轻量化横排 */}
              <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
                <div>
                  <span className="text-xl font-black text-slate-950">90+</span>
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    Live + Verified SG AEDs
                  </span>
                </div>
                <span className="h-4 w-px bg-miku-200" />
                <div>
                  <span className="text-xl font-black text-miku-600">&lt; 4 min</span>
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    Target AED Retrieval
                  </span>
                </div>
                <span className="h-4 w-px bg-miku-200" />
                <div>
                  <span className="text-xl font-black text-slate-950">{openIncidentsCount}</span>
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    Active Field Reports
                  </span>
                </div>
              </div>
            </div>

            {/* 右栏：交互式手机 App 预览模型 + 漂浮 Chibi 形象 */}
            <div className="relative flex items-center justify-center lg:col-span-6 lg:justify-end">
              {/* 柔和初音水蓝光环 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-gradient-to-tr from-[#39D5E6]/35 via-[#67E4F2]/25 to-[#FF3B6B]/12 blur-2xl"
              />

              <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-end">
                {/* 交互式手机设备框架 */}
                <div className="relative z-10 w-[308px] rounded-[42px] border-[7px] border-slate-900 bg-slate-950 p-2.5 shadow-[0_30px_65px_-20px_rgba(14,165,190,0.45)]">
                  {/* 顶部灵动岛 */}
                  <div className="mx-auto mb-2 flex h-5 w-24 items-center justify-center rounded-full bg-slate-900">
                    <span className="h-1.5 w-1.5 rounded-full bg-miku-400" />
                  </div>

                  {/* 手机屏幕内容区 */}
                  <div className="overflow-hidden rounded-[30px] bg-[#F4FCFE]">
                    {/* App 顶部状态栏 */}
                    <div className="bg-gradient-to-r from-[#22C4D8] to-[#0EA5E9] px-4 pt-3.5 pb-4 text-white">
                      <div className="flex items-center justify-between text-[11px] font-semibold opacity-90">
                        <span>SG Safety App</span>
                        <span>Bishan · GPS ON</span>
                      </div>
                      <p className="mt-2 text-base font-extrabold">
                        {phoneScreen === 'radar'
                          ? 'Nearest 24h AED Radar'
                          : phoneScreen === 'sos'
                            ? '1-Tap Emergency SOS'
                            : 'Live District Alerts'}
                      </p>

                      {/* 手机内部交互切换胶囊 */}
                      <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-white/20 p-0.5 text-[11px] font-bold">
                        {(
                          [
                            ['radar', 'AED Radar'],
                            ['sos', '995 SOS'],
                            ['alerts', 'Alerts'],
                          ] as const
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setPhoneScreen(id)}
                            className={`rounded-full py-1 ${
                              phoneScreen === id
                                ? 'bg-white text-miku-700 shadow-xs'
                                : 'text-white/90 hover:bg-white/10'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 手机屏幕主体 */}
                    <div className="h-[312px] space-y-3 p-3.5">
                      {phoneScreen === 'radar' ? (
                        <div key="radar" className="animate-msg-in space-y-2.5">
                          <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-2xl border border-miku-200 bg-gradient-to-br from-[#DCFAFD] to-[#EBF9FF]">
                            <span className="h-24 w-24 rounded-full border border-miku-400/50" />
                            <span className="absolute h-14 w-14 rounded-full border border-miku-500/70 bg-miku-300/20" />
                            <span className="absolute flex h-7 w-7 items-center justify-center rounded-full bg-[#FF3B6B] text-white shadow-md">
                              <Zap className="h-3.5 w-3.5" />
                            </span>
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-miku-700">
                              65 AEDs nearby
                            </span>
                            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              22m away
                            </span>
                          </div>

                          <div className="rounded-2xl border border-miku-200/80 bg-white p-3 shadow-2xs">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-extrabold text-slate-900">
                                Junction 8 Shopping Centre
                              </span>
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                24h
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              Level 1 Fire Command Centre · S579837
                            </p>
                            <Link
                              to="/aed-map"
                              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-miku-500 py-1.5 text-[11px] font-bold text-white hover:bg-miku-600"
                            >
                              <Navigation className="h-3 w-3" />
                              Open Live Web Map
                            </Link>
                          </div>

                          <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-[11px]">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span>Bishan Community Club</span>
                              <span className="text-miku-600">279m</span>
                            </div>
                            <p className="text-[10px] text-slate-500">Main Lobby Wall · Operational</p>
                          </div>
                        </div>
                      ) : null}

                      {phoneScreen === 'sos' ? (
                        <div key="sos" className="animate-msg-in space-y-2.5">
                          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-center">
                            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FF3B6B] text-white shadow-md">
                              <PhoneCall className="h-5 w-5" />
                            </span>
                            <p className="mt-2 text-xs font-extrabold text-rose-950">
                              SCDF Emergency · 995
                            </p>
                            <p className="mt-0.5 text-[11px] text-rose-700">
                              Shares GPS + postal code while starting hands-only CPR rhythm
                            </p>
                            <a
                              href="tel:995"
                              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF3B6B] py-2 text-xs font-extrabold text-white"
                            >
                              Dial 995 Now
                            </a>
                          </div>
                          <Link
                            to="/guide"
                            className="flex items-center justify-between rounded-xl border border-miku-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-miku-50"
                          >
                            <span>Open 5-Step CPR Playbook</span>
                            <ArrowRight className="h-3.5 w-3.5 text-miku-600" />
                          </Link>
                          <Link
                            to="/citizen/report"
                            className="flex items-center justify-between rounded-xl border border-miku-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-miku-50"
                          >
                            <span>Launch AI Emergency Triage</span>
                            <Sparkles className="h-3.5 w-3.5 text-miku-500" />
                          </Link>
                        </div>
                      ) : null}

                      {phoneScreen === 'alerts' ? (
                        <div key="alerts" className="animate-msg-in space-y-2.5">
                          {(alerts.length > 0 ? alerts : []).slice(0, 2).map((al) => (
                            <div
                              key={al.id}
                              className="rounded-2xl border border-miku-200/80 bg-white p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                                    ALERT_SEVERITY_STYLES[al.severity].badge
                                  }`}
                                >
                                  {al.severity}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {formatRelativeTime(al.publishedAt)}
                                </span>
                              </div>
                              <p className="mt-1.5 text-xs font-bold text-slate-900">{al.title}</p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">
                                {al.message}
                              </p>
                            </div>
                          ))}
                          <Link
                            to="/responder"
                            className="flex items-center justify-center gap-1.5 rounded-xl bg-miku-500 py-2 text-xs font-bold text-white hover:bg-miku-600"
                          >
                            <Radio className="h-3.5 w-3.5" />
                            Manage Alerts in Workbench
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* 无边框漂浮 Chibi 看板娘（不再关进死板白框里！） */}
                <div className="relative z-20 flex flex-col items-center sm:-ml-10 sm:mb-2">
                  <img
                    src={ILLUSTRATIONS.heroResponder}
                    alt="SG Safety App Mascot"
                    className="animate-float-gentle h-64 w-auto object-contain drop-shadow-[0_18px_28px_rgba(14,165,190,0.28)] sm:h-72"
                  />
                  <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-miku-200 bg-white/95 px-3 py-1 text-[11px] font-bold text-miku-800 shadow-sm">
                    <ShieldCheck className="h-3.5 w-3.5 text-miku-500" />
                    SCDF 995 Aligned · Free App
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 非对称 Bento 能力展板（彻底原创排版，展示 App 核心体验 + 一键直达网页端） */}
      <section className="mx-auto max-w-[1600px] space-y-8 px-5 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold tracking-widest text-miku-600 uppercase">
              Why SG Safety App
            </p>
            <h2 className="mt-1.5 text-3xl font-black tracking-tight text-slate-950">
              Engineered for every Singapore neighbourhood
            </h2>
          </div>
          <Link
            to="/aed-map"
            className="inline-flex items-center gap-1.5 rounded-full border border-miku-300 bg-white px-4 py-2 text-sm font-bold text-miku-700 hover:bg-miku-50"
          >
            Open Full Web AED Map
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* 大号 Bento：新加坡各区 AED 雷达速跳 */}
          <div className="bento-panel flex flex-col justify-between p-7 sm:p-8 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-miku-50 px-3 py-1 text-xs font-bold text-miku-700 ring-1 ring-miku-200">
                <MapPin className="h-3.5 w-3.5 text-miku-500" />
                Live data.gov.sg + Verified Registry
              </span>
              <h3 className="mt-4 text-2xl font-extrabold text-slate-950">
                Sub-30-second AED radar with floor & unit precision
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                Whether you are at an MRT interchange, HDB void deck, or university campus, jump
                straight to any district below to inspect live 24-hour AED units and battery status.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {QUICK_DISTRICTS.map((d) => (
                  <Link
                    key={d.postal}
                    to={`/aed-map?postal=${d.postal}`}
                    className="group flex items-center justify-between rounded-2xl border border-miku-200/80 bg-miku-50/45 px-4 py-3 hover:border-miku-400 hover:bg-miku-100/70"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{d.name}</p>
                      <p className="text-xs font-medium text-miku-700">S{d.postal}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-miku-500 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-miku-100 pt-5 text-xs text-slate-500">
              <span>Includes OneMap postal lookup + offline 2-digit sector fallback</span>
              <Link to="/aed-map" className="font-bold text-miku-600 hover:underline">
                Explore interactive map →
              </Link>
            </div>
          </div>

          {/* 右侧高亮水蓝渐变 Bento：AI 安全副驾驶 */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#1EC5D9] via-[#13AEC4] to-[#0284C7] p-7 text-white shadow-[0_18px_40px_-18px_rgba(14,165,190,0.65)] sm:p-8 lg:col-span-5">
            <div className="relative z-10 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Zero-Key AI Safety Co-Pilot
              </span>
              <h3 className="text-2xl font-extrabold">
                Describe danger in one sentence — get instant 995 guardrails
              </h3>
              <p className="text-sm leading-relaxed text-white/90">
                Built-in deterministic rules spot cardiac arrest, active fire, or security threats
                immediately without needing any external API key, and pre-fill community reports.
              </p>
            </div>

            <div className="relative z-10 mt-6 flex items-end justify-between gap-4">
              <div className="space-y-2.5">
                <Link
                  to="/citizen/report"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-miku-700 shadow-sm hover:bg-miku-50"
                >
                  Try AI Report Demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <p className="text-[11px] font-medium text-white/80">
                  Optional server-side Gemini proxy supported locally
                </p>
              </div>
              <img
                src={ILLUSTRATIONS.roleAiCopilot}
                alt="AI Safety Co-Pilot Chibi"
                className="h-40 w-auto shrink-0 object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.22)]"
              />
            </div>
          </div>
        </div>

        {/* 3 项 App 特性轻量横条 */}
        <div className="grid gap-5 md:grid-cols-3">
          <div className="card-interactive p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-[#FF3B6B]">
              <HeartPulse className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">
              Interactive CPR & 995 Guide
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              SRFAC-aligned 5-step D-R-S-C-AED guidance with visual progress and one-tap calls to
              995, 999, and 1777.
            </p>
            <Link
              to="/guide"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-miku-600 hover:text-miku-700"
            >
              Open Guide <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="card-interactive p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-miku-50 text-miku-600">
              <BellRing className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">
              Flash Flood & Hazard Advisories
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Receive verified neighbourhood alerts for flash ponding, fallen trees, and AED cabinet
              maintenance updates.
            </p>
            <Link
              to="/citizen"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-miku-600 hover:text-miku-700"
            >
              View Live Feed <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="card-interactive p-6">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Wrench className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-lg font-extrabold text-slate-900">
              Responder Command Workbench
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Wide dual-pane web console for severity triage, unit dispatch timelines, AED battery
              audits, and community broadcasts.
            </p>
            <Link
              to="/responder"
              className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-miku-600 hover:text-miku-700"
            >
              Open Workbench <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 交互式角色舞台（切换查看 Citizen App / Responder Desk / AED Ops / AI Co-Pilot，彻底告别 4 个雷同白卡） */}
      <section className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="bento-panel p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold tracking-widest text-miku-600 uppercase">
                Connected Ecosystem
              </p>
              <h2 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">
                Mobile app for citizens, command console for responders
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {ROLE_SHOWCASE.map((r) => {
                const active = r.id === activeRole.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveRoleId(r.id)}
                    className={`rounded-full px-4 py-2 text-xs font-bold sm:text-sm ${
                      active
                        ? 'bg-miku-500 text-white shadow-sm'
                        : 'border border-miku-200 bg-miku-50/50 text-slate-700 hover:bg-miku-100/70'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            key={activeRole.id}
            className="animate-msg-in mt-8 grid items-center gap-8 lg:grid-cols-12"
          >
            <div className="relative flex items-center justify-center py-4 lg:col-span-5">
              <div
                aria-hidden="true"
                className="h-64 w-64 rounded-full bg-gradient-to-tr from-[#39D5E6]/35 via-[#A4F1FC]/40 to-white blur-xl"
              />
              <img
                src={activeRole.img}
                alt={activeRole.label}
                className="absolute h-64 w-auto object-contain drop-shadow-[0_14px_24px_rgba(14,165,190,0.24)]"
              />
            </div>

            <div className="space-y-5 lg:col-span-7">
              <span className="inline-block rounded-full bg-miku-50 px-3 py-1 text-xs font-bold text-miku-700 ring-1 ring-miku-200">
                {activeRole.subtitle}
              </span>
              <h3 className="text-2xl font-extrabold text-slate-950 sm:text-3xl">
                {activeRole.title}
              </h3>
              <p className="max-w-2xl text-base leading-relaxed text-slate-600">
                {activeRole.desc}
              </p>

              <ul className="space-y-2.5">
                {activeRole.highlights.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm font-medium text-slate-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-miku-500" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={activeRole.ctaTo} className="btn-miku px-5 py-2.5 text-sm">
                  {activeRole.ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!user ? (
                  <Link
                    to="/login"
                    className="rounded-xl border border-miku-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-miku-50"
                  >
                    Auto-fill Demo Accounts
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* App 下载横幅 + 在线体验入口 */}
      <section className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 px-8 py-10 text-white shadow-xl lg:px-12 lg:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#39D5E6]/35 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#FF3B6B]/20 blur-3xl"
          />

          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#67E4F2]">
                <Smartphone className="h-3.5 w-3.5" />
                Ready on iOS, Android & Browser
              </span>
              <h2 className="text-2xl font-black sm:text-3xl">
                Get SG Safety on your phone — or explore the live web demo now
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
                Install the mobile app for background hazard notifications and offline CPR prompts,
                or test both Citizen & Responder web portals immediately with zero signup.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <button
                type="button"
                onClick={() => setDownloadModal('qr')}
                className="btn-miku px-5 py-3 text-sm"
              >
                <Download className="h-4 w-4" />
                Download App
              </button>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20"
              >
                Try Live Web Demo
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + 新加坡 995/999 应急免责卡片 */}
      <section className="mx-auto grid max-w-[1600px] gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-2xl font-black text-slate-950">Frequently Asked Questions</h2>
          <div className="space-y-2.5">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card-surface overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 hover:bg-miku-50/40"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-miku-600 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-miku-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-miku-50 p-7 shadow-xs">
            <div className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-[#E11D48]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Emergency Disclaimer — Singapore
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-slate-950">
              In life-threatening emergencies, call 995 or 999 first
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              SG Safety Next supports AED discovery, bystander CPR guidance, and community hazard
              coordination. It does not replace official SCDF or SPF emergency dispatch.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <a
                href="tel:995"
                className="flex flex-col rounded-2xl bg-[#FF3B6B] p-4 text-white shadow-sm hover:bg-[#E11D48]"
              >
                <span className="text-2xl font-black">995</span>
                <span className="text-xs font-medium text-rose-100">
                  SCDF Ambulance & Fire
                </span>
              </a>
              <a
                href="tel:999"
                className="flex flex-col rounded-2xl bg-gradient-to-br from-[#22C4D8] to-[#0EA5E9] p-4 text-white shadow-sm hover:opacity-95"
              >
                <span className="text-2xl font-black">999</span>
                <span className="text-xs font-medium text-miku-50">
                  Singapore Police Force
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* App 下载 / 二维码弹窗 */}
      {downloadModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Download SG Safety App"
          onClick={() => setDownloadModal(null)}
        >
          <div
            className="animate-pop-in w-full max-w-md rounded-3xl border border-miku-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-miku-50 px-2.5 py-0.5 text-xs font-bold text-miku-700">
                  <Smartphone className="h-3.5 w-3.5" />
                  {downloadModal === 'ios'
                    ? 'iOS App Preview'
                    : downloadModal === 'android'
                      ? 'Android App Preview'
                      : 'Scan to Open Mobile App'}
                </span>
                <h3 className="mt-2 text-xl font-extrabold text-slate-950">
                  Get SG Safety on Mobile
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDownloadModal(null)}
                aria-label="Close download modal"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center rounded-2xl border border-miku-100 bg-miku-50/60 p-5 text-center">
              <StylizedQrGraphic />
              <p className="mt-3 text-sm font-bold text-slate-900">
                Public Beta Build · v1.0 (Singapore)
              </p>
              <p className="mt-1 text-xs text-slate-600">
                App Store & Google Play store listings are in public beta review. You can experience
                every feature immediately in our mobile-responsive Web App.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                to="/aed-map"
                onClick={() => setDownloadModal(null)}
                className="btn-miku py-2.5 text-sm"
              >
                <MapPin className="h-4 w-4" />
                Launch Web AED Map
              </Link>
              <Link
                to="/login"
                onClick={() => setDownloadModal(null)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-miku-200 bg-white py-2.5 text-sm font-bold text-slate-800 hover:bg-miku-50"
              >
                <BookOpen className="h-4 w-4 text-miku-600" />
                Try Demo Portal
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
