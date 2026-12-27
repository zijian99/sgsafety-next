import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  MapPin,
  PhoneCall,
  Send,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import { SafetyMap, type MapMarkerItem } from '@/components/SafetyMap';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import {
  CATEGORY_LABELS,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatRelativeTime,
} from '@/lib/labels';
import { lookupSingaporePostalCode } from '@/services/aedService';
import { analyzeCitizenReport } from '@/services/aiProvider';
import { getDataProvider } from '@/services/dataProvider';
import type {
  CitizenAiAnalysis,
  IncidentCategory,
  IncidentSeverity,
  SafetyIncident,
} from '@/types/models';

const QUICK_PROMPTS = [
  'Elderly man collapsed and is not breathing near Bishan MRT Exit C!',
  'AED cabinet at Toa Payoh HDB Hub is beeping with amber low-battery LED.',
  'Large rain tree branch fell across Kallang Park Connector blocking cyclists.',
];

export function CitizenReportPage() {
  const { user, demoVersion } = useAuth();
  const { pushToast } = useToast();

  const [aiPrompt, setAiPrompt] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<CitizenAiAnalysis | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<IncidentCategory>('aed_issue');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [description, setDescription] = useState('');
  const [locationLabel, setLocationLabel] = useState('Bishan Central / Junction 8');
  const [postalCode, setPostalCode] = useState('579837');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 1.3506,
    lng: 103.8485,
  });

  const [submitting, setSubmitting] = useState(false);
  const [incidents, setIncidents] = useState<SafetyIncident[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const provider = await getDataProvider();
        const list = await provider.listIncidents();
        if (active) setIncidents(list);
      } catch (err) {
        console.error('[CitizenReportPage] failed to load feed', err);
      }
    })();
    return () => {
      active = false;
    };
  }, [demoVersion]);

  const handleAnalyze = async (overrideText?: string) => {
    const input = (overrideText ?? aiPrompt).trim();
    if (!input) {
      pushToast('Describe what you see first', {
        description: 'Enter one sentence so the AI Co-Pilot can classify severity and autofill.',
        tone: 'warning',
      });
      return;
    }
    if (overrideText !== undefined) {
      setAiPrompt(overrideText);
    }
    setAnalyzing(true);
    try {
      const result = await analyzeCitizenReport(input);
      setAiResult(result);
      setCategory(result.suggestedCategory);
      setSeverity(result.suggestedSeverity);
      setTitle(result.suggestedTitle);
      setDescription(input);
      pushToast(
        result.redFlagEmergency
          ? `RED FLAG: Call ${result.emergencyNumber} immediately!`
          : 'AI Co-Pilot pre-filled the hazard form',
        {
          description: result.summary,
          tone: result.redFlagEmergency ? 'error' : 'success',
        }
      );
    } catch {
      pushToast('AI Co-Pilot unavailable right now', { tone: 'warning' });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLocatePostal = async () => {
    const cleaned = postalCode.replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleaned)) {
      pushToast('Enter a 6-digit Singapore postal code', { tone: 'warning' });
      return;
    }
    const found = await lookupSingaporePostalCode(cleaned);
    if (!found) return;
    setCoords({ lat: found.lat, lng: found.lng });
    setLocationLabel(found.label.replace(/\s*\(S\d{6}\)$/, ''));
    pushToast(`Map pinned to S${found.postalCode}`, { description: found.label, tone: 'info' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;
    const cleanPostal = postalCode.replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleanPostal)) {
      pushToast('Please enter a valid 6-digit Singapore postal code', { tone: 'warning' });
      return;
    }

    setSubmitting(true);
    try {
      const provider = await getDataProvider();
      const created = await provider.createIncident({
        title: title.trim(),
        category,
        severity,
        description: description.trim(),
        locationLabel: locationLabel.trim(),
        postalCode: cleanPostal,
        lat: coords.lat,
        lng: coords.lng,
        reporterUid: user.uid,
        reporterName: user.displayName,
      });
      setIncidents((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setAiPrompt('');
      pushToast('Hazard report submitted to Responder Queue', {
        description: `Reference ${created.id} is now visible in the live operations queue.`,
        tone: 'success',
      });
    } catch {
      pushToast('Failed to submit report', { tone: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (incidentId: string) => {
    if (!user) return;
    try {
      const provider = await getDataProvider();
      const updated = await provider.confirmIncident(incidentId, user.uid);
      setIncidents((prev) => prev.map((inc) => (inc.id === updated.id ? updated : inc)));
      pushToast('Verification added', { tone: 'success' });
    } catch {
      pushToast('Could not confirm incident', { tone: 'error' });
    }
  };

  const mapMarkers = useMemo<MapMarkerItem[]>(() => {
    const existing: MapMarkerItem[] = incidents.slice(0, 15).map((inc) => ({
      id: inc.id,
      lat: inc.lat,
      lng: inc.lng,
      label: `${inc.title} (${inc.status})`,
      color:
        inc.severity === 'critical'
          ? '#e11d48'
          : inc.severity === 'high'
            ? '#d97706'
            : '#0b4f6c',
      kind: 'incident',
    }));

    existing.push({
      id: '__picked__',
      lat: coords.lat,
      lng: coords.lng,
      label: `Selected Report Pin (${coords.lat}, ${coords.lng})`,
      color: '#0284c7',
      selected: true,
      kind: 'pick',
    });

    return existing;
  }, [incidents, coords]);

  return (
    <div className="mx-auto max-w-[1600px] space-y-8 px-5 py-8 sm:px-8 lg:px-12">
      {/* AI 安全副驾驶快速描述栏 */}
      <section className="rounded-3xl border border-harbor-200 bg-gradient-to-br from-harbor-50/90 via-white to-sky-50/70 p-6 shadow-xs sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-9">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-harbor-800 ring-1 ring-harbor-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Citizen AI Safety Co-Pilot · Auto-Triage & 995/999 Guardrails
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-harbor-950 sm:text-3xl">
              Describe an emergency or safety hazard in one sentence
            </h1>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAnalyze();
                  }
                }}
                placeholder="e.g. Person collapsed near Bishan MRT / AED cabinet beeping / Fallen tree blocking path…"
                className="flex-1 rounded-xl border border-harbor-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-harbor-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void handleAnalyze()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-harbor-700 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-harbor-800 disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {analyzing ? 'Analysing…' : 'Analyse & Auto-Fill'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Quick test scenarios:</span>
              {QUICK_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => void handleAnalyze(sample)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-left text-slate-700 hover:border-harbor-300 hover:bg-harbor-50"
                >
                  {sample.slice(0, 48)}…
                </button>
              ))}
            </div>
          </div>

          <div className="hidden justify-center lg:col-span-3 lg:flex">
            <img
              src={ILLUSTRATIONS.roleAiCopilot}
              alt="AI safety co-pilot assistant"
              className="h-44 w-auto object-contain drop-shadow-md"
            />
          </div>
        </div>

        {/* AI 分析结果卡片 + 致命急症硬红牌 */}
        {aiResult ? (
          <div
            className={`animate-msg-in mt-6 rounded-2xl border p-5 ${
              aiResult.redFlagEmergency
                ? 'border-rose-300 bg-rose-50 text-rose-950'
                : 'border-harbor-200 bg-white text-slate-900'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {aiResult.redFlagEmergency ? (
                    <AlertOctagon className="h-5 w-5 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  )}
                  <h2 className="text-base font-bold">
                    {aiResult.redFlagEmergency
                      ? aiResult.emergencyHeadline
                      : `Auto-Filled: ${CATEGORY_LABELS[aiResult.suggestedCategory]} (${aiResult.suggestedSeverity.toUpperCase()})`}
                  </h2>
                </div>
                <p className="text-sm opacity-90">{aiResult.summary}</p>
              </div>

              {aiResult.redFlagEmergency && aiResult.emergencyNumber !== 'none' ? (
                <a
                  href={`tel:${aiResult.emergencyNumber}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-rose-700"
                >
                  <PhoneCall className="h-4 w-4" />
                  CALL {aiResult.emergencyNumber} NOW
                </a>
              ) : null}
            </div>

            <div className="mt-4 border-t border-black/10 pt-3.5">
              <p className="text-xs font-bold tracking-wider uppercase opacity-75">
                Immediate Safety & First-Aid Checklist
              </p>
              <ol className="mt-2 space-y-1.5 text-sm">
                {aiResult.firstAidSteps.map((step, i) => (
                  <li key={step} className="flex gap-2">
                    <span className="font-bold">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}
      </section>

      {/* 上报表单 + 交互式地图选点 */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="card-surface space-y-5 p-6 lg:col-span-6">
          <div>
            <h2 className="text-lg font-bold text-harbor-950">Submit Safety Hazard Report</h2>
            <p className="text-xs text-slate-500">
              Click anywhere on the map or enter a 6-digit postal code to pinpoint the hazard.
            </p>
          </div>

          <div>
            <label htmlFor="rep-title" className="block text-sm font-semibold text-slate-800">
              Incident Headline
            </label>
            <input
              id="rep-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Concise summary of the safety issue"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rep-cat" className="block text-sm font-semibold text-slate-800">
                Hazard Category
              </label>
              <select
                id="rep-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
              >
                {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rep-sev" className="block text-sm font-semibold text-slate-800">
                Severity Level
              </label>
              <select
                id="rep-sev"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
              >
                <option value="critical">Critical — Life / Major Hazard</option>
                <option value="high">High — Urgent Field Dispatch</option>
                <option value="medium">Medium — Standard Safety Check</option>
                <option value="low">Low — Routine Maintenance</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label htmlFor="rep-loc" className="block text-sm font-semibold text-slate-800">
                Landmark / Street Description
              </label>
              <input
                id="rep-loc"
                type="text"
                required
                maxLength={120}
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5">
              <label htmlFor="rep-postal" className="block text-sm font-semibold text-slate-800">
                6-Digit Postal Code
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="rep-postal"
                  type="text"
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleLocatePostal()}
                  className="shrink-0 rounded-xl border border-harbor-300 bg-harbor-50 px-3 text-xs font-semibold text-harbor-800 hover:bg-harbor-100"
                >
                  Pin
                </button>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="rep-desc" className="block text-sm font-semibold text-slate-800">
              Detailed Observation
            </label>
            <textarea
              id="rep-desc"
              rows={4}
              required
              maxLength={800}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include exact floor, unit, obstructions, or AED cabinet LED state…"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs font-medium text-slate-500">
              Pinned Coordinates: <strong className="text-slate-700">{coords.lat}, {coords.lng}</strong>
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-harbor-800 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting…' : 'Submit Safety Report'}
            </button>
          </div>
        </form>

        <div className="card-surface flex flex-col p-4 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between px-1">
            <div>
              <h2 className="text-base font-bold text-harbor-950">Click Map to Pin Exact Spot</h2>
              <p className="text-xs text-slate-500">
                Blue pin marks your report location; existing community reports are shown for context.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-harbor-50 px-2.5 py-1 text-xs font-semibold text-harbor-700">
              <MapPin className="h-3.5 w-3.5" />
              Interactive Pin
            </span>
          </div>
          <SafetyMap
            center={[coords.lat, coords.lng]}
            zoom={14}
            markers={mapMarkers}
            onPickLocation={(lat, lng) => {
              setCoords({ lat, lng });
              pushToast('Location pin updated', {
                description: `Pinned at ${lat}, ${lng}`,
                tone: 'info',
              });
            }}
            className="h-[460px] flex-1 rounded-xl"
          />
        </div>
      </section>

      {/* 最近社区上报与状态追踪 */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-harbor-950">
          Recent Reports & Status Tracking ({incidents.length})
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {incidents.slice(0, 6).map((inc) => {
            const sev = SEVERITY_STYLES[inc.severity];
            const st = STATUS_STYLES[inc.status];
            const confirmed = Boolean(user && inc.confirmations.includes(user.uid));
            return (
              <div key={inc.id} className="card-surface flex flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${sev.badge}`}>
                      {sev.label}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.badge}`}>
                      {st.label}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold text-slate-900">{inc.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{inc.description}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {inc.locationLabel} · S{inc.postalCode} · {formatRelativeTime(inc.updatedAt)}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500">{CATEGORY_LABELS[inc.category]}</span>
                  <button
                    type="button"
                    disabled={confirmed}
                    onClick={() => void handleConfirm(inc.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      confirmed
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'border border-slate-200 text-slate-700 hover:bg-harbor-50'
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {inc.confirmations.length}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
