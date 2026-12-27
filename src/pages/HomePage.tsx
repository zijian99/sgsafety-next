import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Download,
  HeartPulse,
  MapPin,
  Navigation,
  PhoneCall,
  Radio,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';

const CORE_PILLARS = [
  {
    icon: MapPin,
    title: 'Nearest 24h AED in seconds',
    desc: 'Live data.gov.sg SCDF records plus verified Singapore landmarks with floor, unit, and walking route.',
    to: '/aed-map',
    linkText: 'Open AED Map',
  },
  {
    icon: Sparkles,
    title: 'Instant 995 AI triage & CPR',
    desc: 'Describe an emergency in one sentence for automatic 995/999 red-flag alerts and step-by-step CPR prompts.',
    to: '/guide',
    linkText: 'View CPR Guide',
  },
  {
    icon: Radio,
    title: 'Live alerts & responder sync',
    desc: 'Report neighbourhood hazards on mobile while responders dispatch crews and audit AED readiness on the web.',
    to: '/responder',
    linkText: 'Try Web Demo',
  },
];

const ECOSYSTEM_MODES = [
  {
    id: 'citizen',
    tab: 'Citizen Mobile App',
    headline: 'Everyday safety in your pocket',
    desc: 'Designed for Singapore residents and commuters to locate nearby defibrillators, receive flash-flood advisories, and report hazards in seconds.',
    img: ILLUSTRATIONS.roleCitizen,
    points: [
      'One-tap GPS & 6-digit Singapore postal AED search',
      'Offline-ready 5-step CPR & 995 SCDF emergency guide',
      'AI-assisted hazard reporting with live status updates',
    ],
    cta: 'Try Citizen Web Demo',
    to: '/citizen/report',
  },
  {
    id: 'responder',
    tab: 'Responder Web Console',
    headline: 'Wide-screen dispatch & AED operations',
    desc: 'Community first responders and facility teams manage incoming incidents, track battery/pad expiry, and broadcast verified district advisories.',
    img: ILLUSTRATIONS.roleDispatcher,
    points: [
      'Severity-sorted live incident queue with instant dispatch logs',
      'AED maintenance panel synced directly to the public map',
      'AI-drafted community advisories with human review before publish',
    ],
    cta: 'Open Responder Workbench',
    to: '/responder',
  },
] as const;

const FAQS = [
  {
    q: 'Does sgsafety replace calling 995 or 999?',
    a: 'No. Always call 995 (SCDF) or 999 (SPF) first for any life-threatening emergency. sgsafety helps bystanders locate the nearest 24-hour AED and follow CPR steps while help is on the way.',
  },
  {
    q: 'Where do the Singapore AED locations come from?',
    a: 'sgsafety pulls live data from data.gov.sg (SCDF AED Registry) and pairs it with a verified Singapore landmark fallback dataset so AED discovery stays reliable even offline.',
  },
  {
    q: 'Can I test the app right now without downloading?',
    a: 'Yes. Open the Web AED Map or click Sign In → Auto-fill Demo to try both the Citizen and Responder experiences directly in your browser.',
  },
];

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
  const { pushToast } = useToast();
  const [activeMode, setActiveMode] = useState<'citizen' | 'responder'>('citizen');
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [downloadOpen, setDownloadOpen] = useState(false);

  const showSafeHotlineNotice = (number: string, agency: string) => {
    pushToast(`Singapore Hotline: ${number} (${agency})`, {
      description:
        'Demo safety guard — no real call was placed. Dial manually on your phone in a real emergency.',
      tone: 'warning',
    });
  };

  const currentMode = ECOSYSTEM_MODES.find((m) => m.id === activeMode) ?? ECOSYSTEM_MODES[0];

  return (
    <div className="space-y-24 pb-8">
      {/* 1. 极简高聚焦 Hero：只留标题、精炼简介、2 个主次按钮、单屏手机预览 + 漂浮 Chibi */}
      <section className="bg-miku-grid relative overflow-hidden border-b border-miku-200/60 bg-gradient-to-b from-[#E5FAFD] via-[#F4FCFE] to-[#F5FCFE]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-[#39D5E6]/25 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-[1600px] items-center gap-14 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:px-12 lg:py-24">
          <div className="space-y-7 lg:col-span-6">
            <h1 className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl xl:text-[60px] xl:leading-[1.06]">
              Find the nearest AED in{' '}
              <span className="bg-gradient-to-r from-[#0EA5BE] via-[#22C4D8] to-[#0284C7] bg-clip-text text-transparent">
                Singapore
              </span>
              , in seconds.
            </h1>

            <p className="max-w-lg text-lg leading-relaxed text-slate-600">
              <strong className="font-bold text-slate-900">sgsafety</strong> brings Singapore’s live
              AED network, 995 CPR guidance, and real-time neighbourhood hazard alerts together in
              one simple app.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => setDownloadOpen(true)}
                className="btn-miku rounded-2xl px-6 py-3.5 text-base"
              >
                <Download className="h-5 w-5" />
                Download sgsafety
              </button>

              <Link
                to="/aed-map"
                className="inline-flex items-center gap-2 rounded-2xl border border-miku-300 bg-white px-6 py-3.5 text-base font-bold text-slate-800 hover:bg-miku-50"
              >
                Open Web AED Map
                <ArrowRight className="h-4 w-4 text-miku-600" />
              </Link>
            </div>

            <p className="text-xs font-medium tracking-wide text-slate-500">
              iOS & Android App · Live data.gov.sg AED Feed · Free Web Companion
            </p>
          </div>

          {/* 右侧：干净单屏手机预览 + 无框漂浮 Chibi */}
          <div className="relative flex items-center justify-center lg:col-span-6 lg:justify-end">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[400px] w-[400px] rounded-full bg-gradient-to-tr from-[#39D5E6]/35 via-[#67E4F2]/25 to-[#FF3B6B]/10 blur-2xl"
            />

            <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-end">
              <div className="relative z-10 w-[296px] rounded-[42px] border-[7px] border-slate-900 bg-slate-950 p-2.5 shadow-[0_28px_60px_-20px_rgba(14,165,190,0.42)]">
                <div className="mx-auto mb-2 flex h-5 w-24 items-center justify-center rounded-full bg-slate-900">
                  <span className="h-1.5 w-1.5 rounded-full bg-miku-400" />
                </div>

                <div className="overflow-hidden rounded-[30px] bg-white">
                  <div className="bg-gradient-to-r from-[#22C4D8] to-[#0EA5E9] px-4 py-4 text-white">
                    <div className="flex items-center justify-between text-[11px] font-semibold opacity-90">
                      <span>sgsafety</span>
                      <span>Bishan · GPS</span>
                    </div>
                    <p className="mt-1.5 text-base font-extrabold">Nearest 24h AED</p>
                  </div>

                  <div className="space-y-3 p-4">
                    <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#E4FAFD] to-[#EEF9FF]">
                      <span className="h-24 w-24 rounded-full border border-miku-400/50" />
                      <span className="absolute h-14 w-14 rounded-full border border-miku-500/70 bg-miku-300/20" />
                      <span className="absolute flex h-8 w-8 items-center justify-center rounded-full bg-[#FF3B6B] text-white shadow-md">
                        <Zap className="h-4 w-4" />
                      </span>
                      <span className="absolute right-2.5 bottom-2.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        22m away
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-extrabold text-slate-950">Junction 8</p>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          24h Open
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Level 1 Fire Command Centre · S579837
                      </p>
                    </div>

                    <Link
                      to="/aed-map"
                      className="btn-miku w-full py-2 text-xs"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      Start Walking Route
                    </Link>
                  </div>
                </div>
              </div>

              <img
                src={ILLUSTRATIONS.heroResponder}
                alt="sgsafety mascot"
                className="animate-float-gentle relative z-20 h-64 w-auto object-contain drop-shadow-[0_18px_28px_rgba(14,165,190,0.28)] sm:-ml-10 sm:mb-2 sm:h-72"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. 三大核心价值：大留白清爽横排，零堆砌 */}
      <section className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-10 md:grid-cols-3">
          {CORE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="space-y-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-miku-100/80 text-miku-700">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="text-xl font-extrabold text-slate-950">{item.title}</h2>
                <p className="text-sm leading-relaxed text-slate-600">{item.desc}</p>
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1.5 pt-1 text-sm font-bold text-miku-600 hover:text-miku-700"
                >
                  {item.linkText}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. 双端体验切换（Citizen App vs Responder Web Console） */}
      <section className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:px-12">
        <div className="bento-panel p-8 sm:p-12">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-miku-100 pb-6">
            <h2 className="text-2xl font-black text-slate-950 sm:text-3xl">
              Built for citizens on mobile & responders on web
            </h2>

            <div className="inline-flex rounded-full bg-miku-50 p-1 ring-1 ring-miku-200/80">
              {ECOSYSTEM_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMode(m.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold sm:text-sm ${
                    activeMode === m.id
                      ? 'bg-miku-500 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {m.tab}
                </button>
              ))}
            </div>
          </div>

          <div
            key={currentMode.id}
            className="animate-msg-in mt-10 grid items-center gap-10 lg:grid-cols-12"
          >
            <div className="relative flex items-center justify-center lg:col-span-5">
              <div
                aria-hidden="true"
                className="h-60 w-60 rounded-full bg-gradient-to-tr from-[#39D5E6]/30 via-[#A4F1FC]/35 to-white blur-xl"
              />
              <img
                src={currentMode.img}
                alt={currentMode.tab}
                className="absolute h-60 w-auto object-contain drop-shadow-[0_14px_24px_rgba(14,165,190,0.22)]"
              />
            </div>

            <div className="space-y-5 lg:col-span-7">
              <h3 className="text-2xl font-extrabold text-slate-950">{currentMode.headline}</h3>
              <p className="max-w-xl text-base leading-relaxed text-slate-600">
                {currentMode.desc}
              </p>

              <ul className="space-y-2.5">
                {currentMode.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm font-medium text-slate-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-miku-500" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to={currentMode.to} className="btn-miku px-5 py-2.5 text-sm">
                  {currentMode.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-miku-50"
                >
                  Demo Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 极简收口：下载横幅 + 3 条核心 FAQ + 995 应急条 */}
      <section className="mx-auto max-w-[1600px] space-y-12 px-5 sm:px-8 lg:px-12">
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 px-8 py-10 text-white lg:flex lg:items-center lg:justify-between lg:px-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-12 h-64 w-64 rounded-full bg-[#39D5E6]/35 blur-3xl"
          />
          <div className="relative max-w-xl space-y-2">
            <h2 className="text-2xl font-black sm:text-3xl">Ready to get sgsafety?</h2>
            <p className="text-sm text-slate-300">
              Download the mobile app for Singapore AED radar & push advisories, or explore the
              interactive web version right away.
            </p>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-3 lg:mt-0">
            <button
              type="button"
              onClick={() => setDownloadOpen(true)}
              className="btn-miku px-5 py-3 text-sm"
            >
              <Smartphone className="h-4 w-4" />
              Download App
            </button>
            <Link
              to="/aed-map"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20"
            >
              Try Web AED Map
            </Link>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <h2 className="text-xl font-black text-slate-950">Questions</h2>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="border-b border-miku-200/70 pb-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 py-2 text-left text-sm font-bold text-slate-900"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-miku-600 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <p className="pt-1 pb-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-rose-200/80 bg-rose-50/50 p-7 lg:col-span-5">
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#E11D48] uppercase">
                <HeartPulse className="h-4 w-4" />
                Singapore Emergency
              </p>
              <h3 className="text-lg font-extrabold text-slate-950">
                Always call 995 or 999 first in life-threatening situations
              </h3>
              <p className="text-sm text-slate-600">
                sgsafety complements public emergency readiness and does not replace official SCDF
                or SPF dispatch.
              </p>
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => showSafeHotlineNotice('995', 'SCDF Ambulance & Fire')}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF3B6B] py-3 text-sm font-extrabold text-white hover:bg-[#E11D48]"
              >
                <PhoneCall className="h-4 w-4" />
                995 SCDF
              </button>
              <button
                type="button"
                onClick={() => showSafeHotlineNotice('999', 'Singapore Police Force')}
                className="btn-miku flex-1 py-3 text-sm"
              >
                <PhoneCall className="h-4 w-4" />
                999 SPF
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 下载 sgsafety 弹窗 */}
      {downloadOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Download sgsafety"
          onClick={() => setDownloadOpen(false)}
        >
          <div
            className="animate-pop-in w-full max-w-md rounded-3xl border border-miku-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-black text-slate-950">Download sgsafety</h3>
                <p className="mt-0.5 text-xs text-slate-500">iOS · Android · Singapore Public Beta</p>
              </div>
              <button
                type="button"
                onClick={() => setDownloadOpen(false)}
                aria-label="Close download modal"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex flex-col items-center rounded-2xl bg-miku-50/70 p-5 text-center">
              <StylizedQrGraphic />
              <p className="mt-3 text-sm font-bold text-slate-900">Scan with your phone camera</p>
              <p className="mt-1 text-xs text-slate-600">
                Mobile store builds are in public beta review. Use the live mobile-ready Web App
                below anytime.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Link
                to="/aed-map"
                onClick={() => setDownloadOpen(false)}
                className="btn-miku py-2.5 text-sm"
              >
                Open Web AED Map
              </Link>
              <Link
                to="/login"
                onClick={() => setDownloadOpen(false)}
                className="inline-flex items-center justify-center rounded-xl border border-miku-200 py-2.5 text-sm font-bold text-slate-800 hover:bg-miku-50"
              >
                Try Demo Portal
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
