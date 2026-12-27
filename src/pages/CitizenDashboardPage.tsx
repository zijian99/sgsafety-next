import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HeartPulse,
  MapPin,
  PlusCircle,
  ShieldCheck,
  ThumbsUp,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ILLUSTRATIONS } from '@/lib/illustrations';
import {
  ALERT_SEVERITY_STYLES,
  CATEGORY_LABELS,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatRelativeTime,
} from '@/lib/labels';
import { getDataProvider } from '@/services/dataProvider';
import type { SafetyAlert, SafetyIncident } from '@/types/models';

export function CitizenDashboardPage() {
  const { user, demoVersion } = useAuth();
  const { pushToast } = useToast();
  const [incidents, setIncidents] = useState<SafetyIncident[]>([]);
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const provider = await getDataProvider();
      const [incList, alertList] = await Promise.all([
        provider.listIncidents(),
        provider.listAlerts(),
      ]);
      setIncidents(incList);
      setAlerts(alertList.filter((a) => a.active));
    } catch (err) {
      console.error('[CitizenDashboard] load error', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [demoVersion]);

  const handleConfirm = async (incidentId: string) => {
    if (!user) return;
    try {
      const provider = await getDataProvider();
      const updated = await provider.confirmIncident(incidentId, user.uid);
      setIncidents((prev) => prev.map((inc) => (inc.id === updated.id ? updated : inc)));
      pushToast('Community confirmation recorded', { tone: 'success' });
    } catch {
      pushToast('Unable to record confirmation', { tone: 'error' });
    }
  };

  const myReports = incidents.filter((inc) => inc.reporterUid === user?.uid);
  const activeCount = incidents.filter((inc) => inc.status !== 'resolved').length;

  return (
    <div className="mx-auto max-w-[1600px] space-y-8 px-5 py-8 sm:px-8 lg:px-12">
      {/* 欢迎卡片 */}
      <section className="card-surface overflow-hidden p-6 sm:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-harbor-50 px-3 py-1 text-xs font-semibold text-harbor-700 ring-1 ring-harbor-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Citizen Safety Portal · {user?.district}
            </span>
            <h1 className="text-2xl font-extrabold text-harbor-950 sm:text-3xl">
              Welcome back, {user?.displayName}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
              Monitor live neighbourhood advisories, verify community hazard reports, and launch the
              AI Safety Co-Pilot whenever you spot an AED issue or public safety hazard.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/citizen/report"
                className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800"
              >
                <PlusCircle className="h-4 w-4" />
                Report New Hazard (AI Co-Pilot)
              </Link>
              <Link
                to="/aed-map"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                <MapPin className="h-4 w-4 text-harbor-600" />
                Find Nearest AED
              </Link>
              <Link
                to="/guide"
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
              >
                <HeartPulse className="h-4 w-4" />
                CPR & 995 Playbook
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center gap-6 lg:col-span-4 lg:justify-end">
            <div className="space-y-3 text-right">
              <div>
                <p className="text-2xl font-extrabold text-harbor-900">{myReports.length}</p>
                <p className="text-xs font-medium text-slate-500">Your Reports</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-amber-700">{activeCount}</p>
                <p className="text-xs font-medium text-slate-500">Active Islandwide</p>
              </div>
            </div>
            <img
              src={ILLUSTRATIONS.roleCitizen}
              alt="Citizen safety volunteer"
              className="h-40 w-auto object-contain drop-shadow-sm"
            />
          </div>
        </div>
      </section>

      {/* 社区活跃通告 */}
      {alerts.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-harbor-950">Active Neighbourhood Advisories</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {alerts.map((alert) => {
              const st = ALERT_SEVERITY_STYLES[alert.severity];
              return (
                <div key={alert.id} className={`rounded-2xl border p-5 ${st.border}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${st.badge}`}>
                      {st.label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatRelativeTime(alert.publishedAt)}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-slate-900">{alert.title}</h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">Area: {alert.area}</p>
                  <p className="mt-2 text-sm text-slate-700">{alert.message}</p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* 社区实时动态与状态追踪 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-harbor-950">
              Live Community Safety Feed ({incidents.length})
            </h2>
            <p className="text-xs text-slate-500">
              Track progress from Open → Dispatched → Resolved and confirm hazards you witness nearby.
            </p>
          </div>
          <Link
            to="/citizen/report"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-harbor-700 hover:text-harbor-900"
          >
            Submit New Report
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="card-surface p-8 text-center text-sm text-slate-500">
            Loading community incidents…
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {incidents.map((inc) => {
              const sev = SEVERITY_STYLES[inc.severity];
              const st = STATUS_STYLES[inc.status];
              const confirmed = Boolean(user && inc.confirmations.includes(user.uid));
              return (
                <article key={inc.id} className="card-surface flex flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${sev.badge}`}>
                          {sev.label}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.badge}`}>
                          {st.label}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          {CATEGORY_LABELS[inc.category]}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatRelativeTime(inc.updatedAt)}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-slate-900">{inc.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {inc.description}
                    </p>
                    <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-harbor-600" />
                      {inc.locationLabel} (S{inc.postalCode})
                    </p>

                    {inc.dispatchNotes.length > 0 ? (
                      <div className="mt-3 rounded-xl bg-harbor-50/70 px-3.5 py-2.5 text-xs text-harbor-900">
                        <span className="font-semibold">Latest Responder Update: </span>
                        {inc.dispatchNotes[inc.dispatchNotes.length - 1]?.message}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">
                      Reported by <strong className="text-slate-700">{inc.reporterName}</strong>
                      {inc.assignedUnit ? ` · Unit ${inc.assignedUnit}` : ''}
                    </span>

                    <button
                      type="button"
                      disabled={confirmed}
                      onClick={() => void handleConfirm(inc.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                        confirmed
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-harbor-300 hover:bg-harbor-50 hover:text-harbor-800'
                      }`}
                    >
                      {confirmed ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <ThumbsUp className="h-3.5 w-3.5" />
                      )}
                      {confirmed ? 'Confirmed' : 'Confirm'} ({inc.confirmations.length})
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {incidents.some((i) => i.severity === 'critical' && i.status !== 'resolved') ? (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm text-amber-950">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            Active critical community incidents are currently being tracked. Follow responder
            cordons and dial <strong>995</strong> immediately if anyone is in danger.
          </span>
        </div>
      ) : null}
    </div>
  );
}
