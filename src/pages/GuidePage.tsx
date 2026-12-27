import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  HeartPulse,
  MapPin,
  PhoneCall,
  ShieldAlert,
  Zap,
} from 'lucide-react';

interface GuideStep {
  step: string;
  title: string;
  summary: string;
  details: string[];
  criticalTip: string;
}

const CPR_STEPS: GuideStep[] = [
  {
    step: 'Step 1 · D-R',
    title: 'Check Danger & Responsiveness',
    summary: 'Ensure the scene is safe from traffic, electrical hazards, or fire before approaching.',
    details: [
      'Tap the casualty firmly on both shoulders and shout loudly: "Hello! Are you OK?"',
      'Look for normal breathing for no more than 10 seconds (occasional gasping is NOT normal breathing).',
    ],
    criticalTip: 'If unresponsive and not breathing normally, treat immediately as cardiac arrest.',
  },
  {
    step: 'Step 2 · S',
    title: 'Shout for Help — Dial 995 & Fetch AED',
    summary: 'Activate Singapore Civil Defence Force (SCDF) emergency dispatch on speakerphone.',
    details: [
      'Call 995 immediately and state exact building name, floor, and 6-digit Singapore postal code.',
      'Point to a specific bystander to fetch the nearest 24-hour AED using the SG Safety AED Map.',
    ],
    criticalTip: 'Keep your phone on speaker so the SCDF dispatcher can count compressions with you.',
  },
  {
    step: 'Step 3 · C',
    title: 'Start Hands-Only Chest Compressions',
    summary: 'Push hard and fast at the centre of the chest without interruption.',
    details: [
      'Place the heel of one hand on the lower half of the breastbone, interlock your other hand on top, and lock elbows.',
      'Push 4–6 cm deep at 100–120 compressions per minute (to the beat of "Stayin’ Alive").',
      'Allow the chest to recoil fully after each push; swap rescuers every 2 minutes to prevent fatigue.',
    ],
    criticalTip: 'Continuous compressions keep oxygenated blood reaching the brain until defibrillation.',
  },
  {
    step: 'Step 4 · AED',
    title: 'Power On AED & Attach Electrode Pads',
    summary: 'Turn on the AED immediately upon arrival and obey its voice instructions.',
    details: [
      'Bare and dry the casualty’s chest; peel and press pads exactly as shown on the diagrams (upper right chest & lower left side).',
      'Shout "Everyone clear!" while the AED analyses heart rhythm — nobody should touch the casualty.',
    ],
    criticalTip: 'An AED will only advise a shock if a shockable rhythm is detected — it cannot shock a normal heart.',
  },
  {
    step: 'Step 5 · Shock & Resume',
    title: 'Deliver Shock (If Advised) & Continue CPR',
    summary: 'Minimise pauses to under 5 seconds and continue until SCDF paramedics take over.',
    details: [
      'Visually confirm everyone is clear, then press the flashing Shock button (or allow auto-shock models to deliver).',
      'Immediately resume chest compressions for 2 minutes until the AED prompts the next rhythm analysis.',
    ],
    criticalTip: 'Do not remove the AED pads until SCDF paramedics arrive and take over.',
  },
];

const HOTLINES = [
  {
    number: '995',
    agency: 'SCDF Emergency Ambulance & Fire',
    when: 'Unconsciousness, cardiac arrest, chest pain, stroke, severe bleeding, active fire, or trapped casualties.',
    accent: 'border-rose-200 bg-rose-50/70',
    btn: 'bg-rose-600 hover:bg-rose-700',
  },
  {
    number: '999',
    agency: 'Singapore Police Force (SPF)',
    when: 'Immediate personal safety threat, violent crime, weapons, suspicious unattended threats, or emergency policing.',
    accent: 'border-harbor-200 bg-harbor-50/70',
    btn: 'bg-harbor-800 hover:bg-harbor-900',
  },
  {
    number: '1777',
    agency: 'Non-Emergency Ambulance',
    when: 'Conscious, stable patients needing medical transport for minor fractures, mild fever, or scheduled hospital visits.',
    accent: 'border-amber-200 bg-amber-50/70',
    btn: 'bg-amber-600 hover:bg-amber-700',
  },
];

export function GuidePage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = CPR_STEPS[activeIndex] ?? CPR_STEPS[0]!;
  const progressPct = Math.round(((activeIndex + 1) / CPR_STEPS.length) * 100);

  return (
    <div className="mx-auto max-w-[1600px] space-y-10 px-5 py-10 sm:px-8 lg:px-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
            <HeartPulse className="h-3.5 w-3.5" />
            Singapore First-Aid & Emergency Playbook
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-harbor-950 sm:text-3xl">
            Interactive CPR, AED & 995 Response Guide
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Aligned with Singapore Resuscitation and First Aid Council (SRFAC) D-R-S-C-AED sequence.
          </p>
        </div>

        <Link
          to="/aed-map"
          className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800"
        >
          <MapPin className="h-4 w-4" />
          Open Nearest AED Map
        </Link>
      </div>

      {/* 新加坡一键应急热线矩阵 */}
      <section className="grid gap-5 md:grid-cols-3">
        {HOTLINES.map((h) => (
          <div key={h.number} className={`rounded-2xl border p-6 shadow-xs ${h.accent}`}>
            <div className="flex items-center justify-between gap-3">
              <span className="text-3xl font-extrabold tracking-tight text-slate-950">
                {h.number}
              </span>
              <a
                href={`tel:${h.number}`}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white ${h.btn}`}
              >
                <PhoneCall className="h-3.5 w-3.5" />
                Dial {h.number}
              </a>
            </div>
            <h2 className="mt-3 text-base font-bold text-slate-900">{h.agency}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{h.when}</p>
          </div>
        ))}
      </section>

      {/* 交互式 CPR / AED 步骤向导（带动画进度条） */}
      <section className="card-surface overflow-hidden p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-harbor-600 uppercase">
              Interactive Bystander Walkthrough
            </p>
            <h2 className="mt-1 text-xl font-bold text-harbor-950">
              5-Step Cardiac Arrest & AED Sequence
            </h2>
          </div>
          <span className="rounded-full bg-harbor-50 px-3 py-1 text-xs font-bold text-harbor-700 ring-1 ring-harbor-200">
            Step {activeIndex + 1} of {CPR_STEPS.length} · {progressPct}%
          </span>
        </div>

        {/* 步骤进度条 */}
        <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-harbor-700 to-harbor-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-5">
          {CPR_STEPS.map((item, idx) => {
            const active = idx === activeIndex;
            const passed = idx < activeIndex;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold ${
                  active
                    ? 'border-harbor-600 bg-harbor-700 text-white shadow-xs'
                    : passed
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="block opacity-80">{item.step}</span>
                <span className="mt-0.5 block truncate">{item.title}</span>
              </button>
            );
          })}
        </div>

        <div key={current.step} className="animate-msg-in mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
          <div className="flex items-center gap-2 text-xs font-bold text-harbor-700 uppercase">
            <Zap className="h-4 w-4 text-amber-600" />
            {current.step}
          </div>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">{current.title}</h3>
          <p className="mt-1.5 text-sm text-slate-600">{current.summary}</p>

          <ul className="mt-5 space-y-2.5">
            {current.details.map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-sm text-slate-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-950">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{current.criticalTip}</span>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              Previous Step
            </button>
            <button
              type="button"
              disabled={activeIndex === CPR_STEPS.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(CPR_STEPS.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-harbor-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800 disabled:opacity-40"
            >
              Next Step
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 防灾场景速查 */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="card-surface p-6">
          <div className="flex items-center gap-2 text-rose-700">
            <Flame className="h-5 w-5" />
            <h3 className="text-lg font-bold text-slate-900">HDB / Building Fire Evacuation</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>• Alert household members, grab keys if safe, and exit via fire-rated staircases.</li>
            <li>• Never use lifts; crawl low under smoke layers and feel doors with the back of your hand before opening.</li>
            <li>• Dial 995 once outside and direct SCDF officers to the dry riser or hydrant point.</li>
          </ul>
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center gap-2 text-amber-700">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="text-lg font-bold text-slate-900">Flash Floods & Severe Squalls</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>• Avoid pedestrian underpasses, open monsoon drains, and basement carparks during heavy downpours.</li>
            <li>• Stay clear of mature roadside trees during lightning warnings and report uprooted branches via Citizen Portal.</li>
            <li>• Never drive through floodwater deeper than half a tyre height.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
