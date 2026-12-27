import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  Database,
  HeartPulse,
  MapPin,
  PhoneCall,
  Shield,
  Users,
} from 'lucide-react';
import { ILLUSTRATIONS } from '@/lib/illustrations';

const ARCHITECTURE_PILLARS = [
  {
    icon: MapPin,
    title: 'Hybrid Live + Verified AED Registry',
    desc: 'Queries data.gov.sg SCDF AED endpoints at runtime and merges with an audited islandwide Singapore registry and 2-digit postal sector fallback so critical AED discovery never goes blank.',
  },
  {
    icon: Cpu,
    title: 'Safety-First AI Co-Pilot',
    desc: 'Deterministic red-flag guardrails run locally in the browser with zero API keys required. Optional server-side Gemini proxy (/api/ai) enriches triage and dispatch summaries without exposing secrets to client bundles.',
  },
  {
    icon: Database,
    title: 'Dual-Mode Storage Abstraction',
    desc: 'Clean DataProvider interface seamlessly switches between zero-config sessionStorage Demo mode (Vercel public experience) and Firebase Auth + Firestore with production security rules.',
  },
  {
    icon: Shield,
    title: 'Accessible Urban Design',
    desc: 'Built with permanent A11y text scaling (Standard / Large / XL), high-contrast mode, calm-motion toggle, and wide comfortable form layouts tailored for high-stress scenarios.',
  },
];

const ROLES = [
  {
    title: 'Citizen Volunteer',
    caption: 'Report hazards, confirm active alerts, and locate 24h AEDs within minutes.',
    img: ILLUSTRATIONS.roleCitizen,
  },
  {
    title: 'Emergency Dispatcher',
    caption: 'Triage incidents by severity, dispatch field units, and publish area advisories.',
    img: ILLUSTRATIONS.roleDispatcher,
  },
  {
    title: 'AED Maintenance Engineer',
    caption: 'Track cabinet readiness, lithium battery cycles, and electrode pad expiry dates.',
    img: ILLUSTRATIONS.roleTechnician,
  },
  {
    title: 'AI Safety Co-Pilot',
    caption: 'Pre-fills hazard reports, enforces 995/999 red-flag alerts, and drafts dispatch briefs.',
    img: ILLUSTRATIONS.roleAiCopilot,
  },
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[1600px] space-y-14 px-5 py-10 sm:px-8 lg:px-12">
      <section className="card-surface overflow-hidden p-8 lg:p-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-harbor-50 px-3 py-1 text-xs font-semibold text-harbor-700 ring-1 ring-harbor-200">
              <HeartPulse className="h-3.5 w-3.5" />
              About SG Safety Next
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-harbor-950 sm:text-4xl">
              From university prototype to production-grade Singapore civic safety platform
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Originally inspired by NTU CZ2006 public safety coursework, SG Safety Next has been
              re-engineered from the ground up with React 19, TypeScript, Tailwind CSS v4, Leaflet,
              and a dual Citizen + Responder workflow designed for real-world resilience in
              Singapore.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/aed-map"
                className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800"
              >
                Explore AED Map
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Users className="h-4 w-4 text-harbor-600" />
                Try Demo Portals
              </Link>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-4">
            <img
              src={ILLUSTRATIONS.heroResponder}
              alt="SG Safety Next Responder"
              className="h-64 w-auto object-contain drop-shadow-md"
            />
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-harbor-950">Engineering & Safety Architecture</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {ARCHITECTURE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card-surface p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-harbor-50 text-harbor-700 ring-1 ring-harbor-200/70">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold text-harbor-950">Meet the Response Roles</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ROLES.map((r) => (
            <div key={r.title} className="card-surface flex flex-col items-center p-6 text-center">
              <img src={r.img} alt={r.title} className="h-40 w-auto object-contain" />
              <h3 className="mt-4 text-base font-bold text-slate-900">{r.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{r.caption}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-7">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-3xl space-y-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-amber-950">
              <PhoneCall className="h-5 w-5 text-rose-600" />
              Public Safety Notice & Data Attribution
            </h2>
            <p className="text-sm leading-relaxed text-amber-950/85">
              AED location feeds incorporate Singapore Government open data from{' '}
              <strong>data.gov.sg</strong> alongside verified community registry entries. Map
              tiles are powered by OpenStreetMap contributors via Leaflet. In any urgent cardiac,
              fire, or security incident, dial <strong>995 (SCDF)</strong> or{' '}
              <strong>999 (SPF)</strong> immediately.
            </p>
          </div>
          <Link
            to="/guide"
            className="inline-flex items-center gap-2 rounded-xl bg-harbor-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-harbor-900"
          >
            Read Emergency Playbook
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
