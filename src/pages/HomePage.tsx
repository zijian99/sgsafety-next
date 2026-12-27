import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  HeartPulse,
  MapPin,
  PhoneCall,
  Radio,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import { ALERT_SEVERITY_STYLES, formatRelativeTime } from '@/lib/labels';
import { getDataProvider } from '@/services/dataProvider';
import type { SafetyAlert, SafetyIncident } from '@/types/models';

const FEATURE_HIGHLIGHTS = [
  {
    icon: MapPin,
    title: 'Real-Time Singapore AED Map',
    desc: 'Combines live data.gov.sg SCDF AED records with a verified islandwide registry, GPS proximity ranking, 6-digit postal lookup, and one-tap navigation.',
    to: '/aed-map',
    cta: 'Open AED Map',
  },
  {
    icon: Sparkles,
    title: 'Dual-Role AI Safety Co-Pilot',
    desc: 'Citizens describe emergencies in plain language for instant category/severity autofill and 995/999 red-flag alerts. Responders get dispatch checklists and alert drafts.',
    to: '/citizen/report',
    cta: 'Try Hazard Report',
  },
  {
    icon: Radio,
    title: 'Responder Dispatch & AED Ops',
    desc: 'Wide dual-pane command workbench for prioritising live hazards, updating dispatch timelines, tracking AED battery/pad expiry, and broadcasting advisories.',
    to: '/responder',
    cta: 'Open Workbench',
  },
  {
    icon: BookOpen,
    title: 'Interactive CPR & 995 Playbook',
    desc: 'Step-by-step hands-only CPR and AED pad placement guides with clear Singapore hotline guidance for SCDF (995), SPF (999), and non-emergency 1777.',
    to: '/guide',
    cta: 'View First-Aid Guide',
  },
];

const TEAM_ROLES = [
  {
    name: 'Citizen Volunteer',
    subtitle: 'Community Eyes & First Aid',
    img: ILLUSTRATIONS.roleCitizen,
    desc: 'Locates nearby 24h AEDs, reports neighbourhood hazards with pinpointed map locations, and verifies active community incidents.',
    badge: 'Citizen Portal',
  },
  {
    name: 'Emergency Dispatcher',
    subtitle: 'Triage & Field Coordination',
    img: ILLUSTRATIONS.roleDispatcher,
    desc: 'Triages incoming reports by severity, assigns response units, maintains live audit timelines, and publishes verified area advisories.',
    badge: 'Responder Desk',
  },
  {
    name: 'AED Ops Engineer',
    subtitle: 'Readiness & Battery Compliance',
    img: ILLUSTRATIONS.roleTechnician,
    desc: 'Audits cabinet alarms, logs lithium battery and electrode pad expiry dates, and keeps islandwide AED availability accurate.',
    badge: 'AED Maintenance',
  },
  {
    name: 'AI Safety Co-Pilot',
    subtitle: 'Deterministic Guardrails + Gemini',
    img: ILLUSTRATIONS.roleAiCopilot,
    desc: 'Runs zero-key local safety rules that never downgrade life-threatening 995/999 red flags, with optional server-side Gemini proxy.',
    badge: 'Zero-Key Ready',
  },
];

const SCENARIOS = [
  {
    tag: 'Cardiac Arrest',
    title: 'Bystander Collapse at MRT Concourse',
    steps: 'Call 995 immediately → Start chest compressions (100–120/min) → Search 6-digit postal code on AED Map for nearest 24h unit.',
    accent: 'border-rose-200 bg-rose-50/50 text-rose-700',
  },
  {
    tag: 'Severe Weather',
    title: 'Flash Ponding & Fallen Rain Tree Branch',
    steps: 'Pin exact road or PCN segment in Citizen Report → AI classifies severity → Responders dispatch clearance crew & publish area advisory.',
    accent: 'border-amber-200 bg-amber-50/50 text-amber-800',
  },
  {
    tag: 'Equipment Health',
    title: 'AED Cabinet Chirping / Low Battery LED',
    steps: 'Log AED fault with floor & unit number → Responder Workbench flags device as Needs Check → Technician logs replacement expiry dates.',
    accent: 'border-harbor-200 bg-harbor-50/60 text-harbor-700',
  },
];

const FAQS = [
  {
    q: 'Does SG Safety Next replace calling 995 or 999?',
    a: 'No. For any life-threatening medical emergency, active fire, or violent incident, always call 995 (SCDF) or 999 (SPF) first. This platform complements public preparedness by helping locate nearby AEDs, guiding bystander CPR, and coordinating community hazard awareness.',
  },
  {
    q: 'Where does the Singapore AED location data come from?',
    a: 'The AED Map fetches live records from data.gov.sg (SCDF AED Registry) and blends them with a curated verified Singapore landmark registry so the map stays responsive even when public APIs rate-limit or run offline.',
  },
  {
    q: 'Can I test both Citizen and Responder portals without creating an account?',
    a: 'Yes. In Interactive Demo mode, visit the Sign In page and use Auto-fill Demo to enter as either a Citizen Volunteer or a Community First Responder. All changes persist in sessionStorage and can be reset anytime from the top bar.',
  },
  {
    q: 'How does the AI Safety Co-Pilot work without an API key?',
    a: 'SG Safety Next ships with a deterministic Singapore clinical & hazard rule engine that runs locally in the browser with zero configuration. When running locally with a server-side GEMINI_API_KEY, the /api/ai Vite middleware upgrades responses while keeping hard 995/999 safety rules enforced.',
  },
];

export function HomePage() {
  const { user, demoVersion } = useAuth();
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [incidents, setIncidents] = useState<SafetyIncident[]>([]);
  const [openFaq, setOpenFaq] = useState<number>(0);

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
        setAlerts(alertList.filter((a) => a.active).slice(0, 2));
        setIncidents(incList);
      } catch (err) {
        console.error('[HomePage] failed to load overview stats', err);
      }
    })();
    return () => {
      active = false;
    };
  }, [demoVersion]);

  const openIncidentsCount = incidents.filter((i) => i.status !== 'resolved').length;
  const resolvedCount = incidents.filter((i) => i.status === 'resolved').length;

  return (
    <div className="mx-auto max-w-[1600px] space-y-16 px-5 py-10 sm:px-8 lg:px-12">
      {/* 顶部活跃社区安全通告条 */}
      {alerts.length > 0 ? (
        <section aria-label="Active community advisories" className="space-y-3">
          {alerts.map((alert) => {
            const style = ALERT_SEVERITY_STYLES[alert.severity];
            return (
              <div
                key={alert.id}
                className={`animate-msg-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 ${style.border}`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ${style.badge}`}
                  >
                    {style.label}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {alert.title}
                      <span className="ml-2 font-normal text-slate-600">· {alert.area}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-700">{alert.message}</p>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Updated {formatRelativeTime(alert.publishedAt)}
                </span>
              </div>
            );
          })}
        </section>
      ) : null}

      {/* Hero 主视觉 */}
      <section className="relative overflow-hidden rounded-3xl border border-harbor-200/70 bg-gradient-to-br from-white via-harbor-50/70 to-sky-50/70 p-8 shadow-sm lg:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-harbor-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-harbor-800 shadow-xs">
              <ShieldCheck className="h-4 w-4 text-harbor-600" />
              Singapore Civic Safety · Live AED Locator & Responder Dispatch
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-harbor-950 sm:text-5xl sm:leading-[1.12]">
              Locate the nearest AED in seconds.{' '}
              <span className="text-harbor-600">Coordinate safer neighbourhoods.</span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              SG Safety Next unites Singapore’s public AED network, AI-assisted hazard triage, and a
              full responder operations workbench into one accessible platform — ready for citizens
              and community first responders across every district.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/aed-map"
                className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-harbor-800"
              >
                <MapPin className="h-4 w-4" />
                Find Nearest AED
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={user?.role === 'responder' ? '/responder' : '/citizen/report'}
                className="inline-flex items-center gap-2 rounded-xl border border-harbor-300 bg-white px-5 py-3 text-sm font-semibold text-harbor-800 hover:bg-harbor-50"
              >
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                {user?.role === 'responder' ? 'Open Responder Workbench' : 'Report a Safety Hazard'}
              </Link>
              <Link
                to="/guide"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-white/80"
              >
                <HeartPulse className="h-4 w-4 text-rose-600" />
                CPR & 995 Guide
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4">
                <p className="text-2xl font-extrabold text-harbor-900">90+</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Live + Verified AEDs</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4">
                <p className="text-2xl font-extrabold text-harbor-900">{openIncidentsCount}</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Active Field Reports</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4">
                <p className="text-2xl font-extrabold text-emerald-700">{resolvedCount}</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Resolved Today</p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4">
                <p className="text-2xl font-extrabold text-amber-700">&lt; 4 min</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">Target AED Retrieval</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center lg:col-span-5">
            <div className="relative flex w-full max-w-md flex-col items-center rounded-3xl border border-white/80 bg-white/75 p-6 shadow-sm backdrop-blur-sm">
              <img
                src={ILLUSTRATIONS.heroResponder}
                alt="Singapore community first responder holding an AED kit"
                className="h-72 w-auto object-contain drop-shadow-md sm:h-80"
              />
              <div className="mt-4 grid w-full grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center gap-2 rounded-xl bg-harbor-50 px-3 py-2 font-medium text-harbor-900">
                  <Clock className="h-4 w-4 text-harbor-600" />
                  24/7 Postal Lookup
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 font-medium text-amber-900">
                  <Users className="h-4 w-4 text-amber-600" />
                  Dual Citizen / Ops
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 核心能力亮点 */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-harbor-600 uppercase">
              Platform Capabilities
            </p>
            <h2 className="mt-1 text-2xl font-bold text-harbor-950 sm:text-3xl">
              Built for rapid citizen action and responder clarity
            </h2>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-harbor-700 hover:text-harbor-900"
          >
            Try Citizen & Responder Demo Accounts
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {FEATURE_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} to={item.to} className="card-interactive flex flex-col p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-harbor-50 text-harbor-700 ring-1 ring-harbor-200/70">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-harbor-700">
                  {item.cta}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 应急响应角色展示 */}
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold tracking-wider text-harbor-600 uppercase">
            Response Network
          </p>
          <h2 className="mt-1 text-2xl font-bold text-harbor-950 sm:text-3xl">
            Every role connected in one closed safety loop
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {TEAM_ROLES.map((role) => (
            <div key={role.name} className="card-interactive flex flex-col overflow-hidden">
              <div className="flex h-52 items-center justify-center bg-gradient-to-b from-harbor-50/80 to-white p-4">
                <img
                  src={role.img}
                  alt={role.name}
                  className="h-44 w-auto object-contain drop-shadow-sm"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <span className="w-fit rounded-full bg-harbor-50 px-2.5 py-0.5 text-[11px] font-semibold text-harbor-700 ring-1 ring-harbor-200/70">
                  {role.badge}
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">{role.name}</h3>
                <p className="text-xs font-medium text-harbor-600">{role.subtitle}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{role.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 新加坡常见安全场景 */}
      <section className="space-y-6">
        <div>
          <p className="text-xs font-bold tracking-wider text-harbor-600 uppercase">
            Real-World Singapore Scenarios
          </p>
          <h2 className="mt-1 text-2xl font-bold text-harbor-950 sm:text-3xl">
            How SG Safety Next bridges critical minutes
          </h2>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {SCENARIOS.map((sc) => (
            <div key={sc.title} className="card-surface flex flex-col justify-between p-6">
              <div>
                <span
                  className={`inline-block rounded-lg border px-2.5 py-1 text-xs font-bold ${sc.accent}`}
                >
                  {sc.tag}
                </span>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{sc.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{sc.steps}</p>
              </div>
              <div className="mt-5 flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Verified workflow supported in Citizen & Responder portals
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ + 995/999 免责声明 */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <p className="text-xs font-bold tracking-wider text-harbor-600 uppercase">FAQ</p>
            <h2 className="mt-1 text-2xl font-bold text-harbor-950">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="card-surface overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-rose-200 bg-gradient-to-br from-rose-50 via-white to-amber-50/70 p-7 shadow-xs">
            <div className="inline-flex items-center gap-2 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-800">
              <PhoneCall className="h-3.5 w-3.5" />
              Emergency Disclaimer — Singapore
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Always dial 995 or 999 first in life-threatening situations
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
              SG Safety Next provides AED discovery, bystander CPR guidance, and community hazard
              coordination. It is not a substitute for official emergency dispatch.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <a
                href="tel:995"
                className="flex flex-col rounded-2xl bg-rose-600 p-4 text-white shadow-xs hover:bg-rose-700"
              >
                <span className="text-2xl font-extrabold">995</span>
                <span className="text-xs font-medium text-rose-100">
                  SCDF Ambulance & Fire Rescue
                </span>
              </a>
              <a
                href="tel:999"
                className="flex flex-col rounded-2xl bg-harbor-800 p-4 text-white shadow-xs hover:bg-harbor-900"
              >
                <span className="text-2xl font-extrabold">999</span>
                <span className="text-xs font-medium text-sky-100">
                  Singapore Police Force (SPF)
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
