import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  MapPin,
  Radio,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { SafetyMap, type MapMarkerItem } from '@/components/SafetyMap';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  AED_STATUS_STYLES,
  ALERT_SEVERITY_STYLES,
  CATEGORY_LABELS,
  SEVERITY_ORDER,
  SEVERITY_STYLES,
  STATUS_STYLES,
  formatRelativeTime,
} from '@/lib/labels';
import { fetchSingaporeAeds } from '@/services/aedService';
import { generateResponderBrief } from '@/services/aiProvider';
import { getDataProvider } from '@/services/dataProvider';
import type {
  AedStatus,
  AedUnit,
  AlertSeverity,
  IncidentStatus,
  ResponderAiBrief,
  SafetyAlert,
  SafetyIncident,
} from '@/types/models';

type WorkbenchTab = 'detail' | 'dispatch' | 'aed' | 'alerts';

const WORKBENCH_TABS: Array<{ id: WorkbenchTab; label: string; icon: typeof ClipboardList }> = [
  { id: 'detail', label: 'Incident Detail & Map', icon: MapPin },
  { id: 'dispatch', label: 'Dispatch & Timeline', icon: Send },
  { id: 'aed', label: 'AED Maintenance', icon: Wrench },
  { id: 'alerts', label: 'Community Alerts', icon: BellRing },
];

export function ResponderWorkbenchPage() {
  const { user, demoVersion } = useAuth();
  const { pushToast } = useToast();

  const [incidents, setIncidents] = useState<SafetyIncident[]>([]);
  const [aeds, setAeds] = useState<AedUnit[]>([]);
  const [alerts, setAlerts] = useState<SafetyAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const [queueSearch, setQueueSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentStatus>('all');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('detail');

  // AI 调度副驾驶状态
  const [aiBrief, setAiBrief] = useState<ResponderAiBrief | null>(null);
  const [generatingBrief, setGeneratingBrief] = useState(false);

  // 派单表单状态
  const [dispatchStatus, setDispatchStatus] = useState<IncidentStatus>('dispatched');
  const [assignedUnit, setAssignedUnit] = useState('');
  const [dispatchNote, setDispatchNote] = useState('');
  const [savingDispatch, setSavingDispatch] = useState(false);

  // AED 巡检表单状态
  const [aedSearch, setAedSearch] = useState('');
  const [selectedAedId, setSelectedAedId] = useState<string | null>(null);
  const [aedStatus, setAedStatus] = useState<AedStatus>('operational');
  const [batteryExpiry, setBatteryExpiry] = useState('2028-06-30');
  const [padExpiry, setPadExpiry] = useState('2028-01-31');
  const [aedNotes, setAedNotes] = useState('');
  const [savingAed, setSavingAed] = useState(false);

  // 社区通告草稿表单状态
  const [alertTitle, setAlertTitle] = useState('');
  const [alertSeverity, setAlertSeverity] = useState<AlertSeverity>('warning');
  const [alertArea, setAlertArea] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [publishingAlert, setPublishingAlert] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const provider = await getDataProvider();
        const [incList, overrides, alertList] = await Promise.all([
          provider.listIncidents(),
          provider.listAedOverrides(),
          provider.listAlerts(),
        ]);
        const aedRes = await fetchSingaporeAeds(overrides);
        if (!active) return;

        setIncidents(incList);
        setAeds(aedRes.units);
        setAlerts(alertList);
        if (incList.length > 0) {
          setSelectedIncidentId((prev) => prev ?? incList[0]?.id ?? null);
        }
        const flaggedAed =
          aedRes.units.find((u) => u.status !== 'operational') ?? aedRes.units[0] ?? null;
        if (flaggedAed) {
          setSelectedAedId((prev) => prev ?? flaggedAed.id);
        }
      } catch (err) {
        console.error('[ResponderWorkbench] load error', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [demoVersion]);

  const sortedQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return [...incidents]
      .filter((inc) => {
        if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
        if (!q) return true;
        return (
          inc.title.toLowerCase().includes(q) ||
          inc.locationLabel.toLowerCase().includes(q) ||
          inc.postalCode.includes(q) ||
          CATEGORY_LABELS[inc.category].toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.status === 'resolved' && b.status !== 'resolved') return 1;
        if (a.status !== 'resolved' && b.status === 'resolved') return -1;
        const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        if (sevDiff !== 0) return sevDiff;
        return b.createdAt - a.createdAt;
      });
  }, [incidents, queueSearch, statusFilter]);

  const selectedIncident = useMemo(() => {
    if (!selectedIncidentId) return sortedQueue[0] ?? null;
    return sortedQueue.find((i) => i.id === selectedIncidentId) ?? sortedQueue[0] ?? null;
  }, [sortedQueue, selectedIncidentId]);

  useEffect(() => {
    if (!selectedIncident) return;
    setDispatchStatus(selectedIncident.status === 'open' ? 'dispatched' : selectedIncident.status);
    setAssignedUnit(selectedIncident.assignedUnit ?? '');
    setAiBrief(null);
  }, [selectedIncident?.id]);

  const filteredAeds = useMemo(() => {
    const q = aedSearch.trim().toLowerCase();
    return [...aeds]
      .filter((u) => {
        if (!q) return true;
        return (
          u.buildingName.toLowerCase().includes(q) ||
          u.postalCode.includes(q) ||
          u.district.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const rank = (s: AedStatus) => (s === 'out_of_service' ? 0 : s === 'needs_check' ? 1 : 2);
        return rank(a.status) - rank(b.status);
      });
  }, [aeds, aedSearch]);

  const selectedAed = useMemo(() => {
    if (!selectedAedId) return filteredAeds[0] ?? null;
    return filteredAeds.find((u) => u.id === selectedAedId) ?? filteredAeds[0] ?? null;
  }, [filteredAeds, selectedAedId]);

  useEffect(() => {
    if (!selectedAed) return;
    setAedStatus(selectedAed.status);
    setBatteryExpiry(selectedAed.batteryExpiry);
    setPadExpiry(selectedAed.padExpiry);
    setAedNotes(selectedAed.notes ?? '');
  }, [selectedAed?.id]);

  const handleGenerateBrief = async () => {
    if (!selectedIncident) return;
    setGeneratingBrief(true);
    try {
      const brief = await generateResponderBrief(selectedIncident);
      setAiBrief(brief);
      if (!assignedUnit.trim()) {
        setAssignedUnit(brief.recommendedUnit);
      }
      pushToast('AI Dispatch Brief generated', {
        description: `Recommended unit: ${brief.recommendedUnit}`,
        tone: 'success',
      });
    } catch {
      pushToast('Unable to generate dispatch brief', { tone: 'warning' });
    } finally {
      setGeneratingBrief(false);
    }
  };

  const handleApplyAlertDraft = async () => {
    if (!selectedIncident) return;
    setGeneratingBrief(true);
    try {
      const brief = aiBrief ?? (await generateResponderBrief(selectedIncident));
      setAiBrief(brief);
      setAlertTitle(brief.alertDraft.title);
      setAlertSeverity(brief.alertDraft.severity);
      setAlertArea(brief.alertDraft.area);
      setAlertMessage(brief.alertDraft.message);
      setActiveTab('alerts');
      pushToast('Community advisory draft loaded', {
        description: 'Review and edit wording before publishing to citizens.',
        tone: 'info',
      });
    } catch {
      pushToast('Could not draft alert', { tone: 'warning' });
    } finally {
      setGeneratingBrief(false);
    }
  };

  const handleUpdateDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !user || savingDispatch) return;
    setSavingDispatch(true);
    try {
      const provider = await getDataProvider();
      const updated = await provider.updateIncidentDispatch(selectedIncident.id, {
        status: dispatchStatus,
        assignedUnit: assignedUnit.trim(),
        noteMessage:
          dispatchNote.trim() ||
          `Status updated to ${dispatchStatus.toUpperCase()}${
            assignedUnit.trim() ? ` (${assignedUnit.trim()})` : ''
          }.`,
        authorName: user.displayName,
      });
      setIncidents((prev) => prev.map((inc) => (inc.id === updated.id ? updated : inc)));
      setDispatchNote('');
      pushToast(`Incident marked ${STATUS_STYLES[updated.status].label}`, {
        description: updated.assignedUnit ? `Assigned unit: ${updated.assignedUnit}` : undefined,
        tone: 'success',
      });
    } catch {
      pushToast('Failed to update incident dispatch', { tone: 'error' });
    } finally {
      setSavingDispatch(false);
    }
  };

  const handleSaveAedInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAed || !user || savingAed) return;
    setSavingAed(true);
    try {
      const provider = await getDataProvider();
      const updated = await provider.updateAedInspection(selectedAed, {
        status: aedStatus,
        batteryExpiry,
        padExpiry,
        notes: aedNotes,
        inspectorName: user.displayName,
      });
      setAeds((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      pushToast(`AED ${updated.buildingName} inspection saved`, {
        description: `Status: ${AED_STATUS_STYLES[updated.status].label} · Synced to live AED Map.`,
        tone: 'success',
      });
    } catch {
      pushToast('Failed to save AED inspection', { tone: 'error' });
    } finally {
      setSavingAed(false);
    }
  };

  const handlePublishAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || publishingAlert) return;
    setPublishingAlert(true);
    try {
      const provider = await getDataProvider();
      const created = await provider.createAlert({
        title: alertTitle.trim(),
        severity: alertSeverity,
        area: alertArea.trim(),
        message: alertMessage.trim(),
        publishedBy: user.displayName,
      });
      setAlerts((prev) => [created, ...prev]);
      setAlertTitle('');
      setAlertArea('');
      setAlertMessage('');
      pushToast('Community safety alert published', {
        description: 'Citizens now see this advisory on Home & Citizen Hub.',
        tone: 'success',
      });
    } catch {
      pushToast('Unable to publish alert', { tone: 'error' });
    } finally {
      setPublishingAlert(false);
    }
  };

  const handleToggleAlert = async (alert: SafetyAlert) => {
    try {
      const provider = await getDataProvider();
      const updated = await provider.toggleAlertActive(alert.id, !alert.active);
      setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      pushToast(updated.active ? 'Alert re-activated' : 'Alert archived', { tone: 'info' });
    } catch {
      pushToast('Failed to update alert state', { tone: 'error' });
    }
  };

  const incidentMapMarkers = useMemo<MapMarkerItem[]>(() => {
    if (!selectedIncident) return [];
    const list: MapMarkerItem[] = [
      {
        id: selectedIncident.id,
        lat: selectedIncident.lat,
        lng: selectedIncident.lng,
        label: `${selectedIncident.title} (S${selectedIncident.postalCode})`,
        color: selectedIncident.severity === 'critical' ? '#e11d48' : '#d97706',
        selected: true,
        kind: 'incident',
      },
    ];
    for (const u of aeds.slice(0, 12)) {
      list.push({
        id: u.id,
        lat: u.lat,
        lng: u.lng,
        label: `AED: ${u.buildingName}`,
        color: AED_STATUS_STYLES[u.status].dot,
        kind: 'aed',
      });
    }
    return list;
  }, [selectedIncident, aeds]);

  const activeTabIndex = WORKBENCH_TABS.findIndex((t) => t.id === activeTab);
  const openCount = incidents.filter((i) => i.status === 'open').length;
  const dispatchedCount = incidents.filter((i) => i.status === 'dispatched').length;
  const flaggedAedCount = aeds.filter((u) => u.status !== 'operational').length;

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-5 py-8 sm:px-8 lg:px-12">
      {/* 顶部指挥台 KPI 状态条 */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-harbor-50 px-3 py-1 text-xs font-semibold text-harbor-700 ring-1 ring-harbor-200">
            <Radio className="h-3.5 w-3.5" />
            Responder Operations & AED Maintenance Workbench
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-harbor-950 sm:text-3xl">
            Command Desk · {user?.displayName}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">{user?.district}</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-2.5">
            <p className="text-xs font-semibold text-amber-800">Open Queue</p>
            <p className="text-xl font-extrabold text-amber-950">{openCount}</p>
          </div>
          <div className="rounded-2xl border border-harbor-200 bg-harbor-50/70 px-4 py-2.5">
            <p className="text-xs font-semibold text-harbor-700">Dispatched</p>
            <p className="text-xl font-extrabold text-harbor-950">{dispatchedCount}</p>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-2.5">
            <p className="text-xs font-semibold text-rose-700">AEDs Flagged</p>
            <p className="text-xl font-extrabold text-rose-950">{flaggedAedCount}</p>
          </div>
        </div>
      </div>

      {/* 宽屏双栏调度台：左侧队列 4 列 + 右侧 4 个宽敞独立 Tab 8 列 */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* 左侧实时事件队列 */}
        <aside className="card-surface flex max-h-[840px] flex-col overflow-hidden lg:col-span-4">
          <div className="space-y-3 border-b border-slate-100 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Incident Queue ({sortedQueue.length})
              </h2>
              <span className="text-xs font-medium text-slate-500">Severity sorted</span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Search title, area, postal code…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['all', 'open', 'dispatched', 'resolved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                    statusFilter === st
                      ? 'bg-harbor-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Loading live queue…</div>
            ) : sortedQueue.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No matching incidents.</div>
            ) : (
              sortedQueue.map((inc) => {
                const isSelected = selectedIncident?.id === inc.id;
                const sev = SEVERITY_STYLES[inc.severity];
                const st = STATUS_STYLES[inc.status];
                return (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => setSelectedIncidentId(inc.id)}
                    className={`w-full p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-l-4 border-harbor-600 bg-harbor-50/85'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${sev.badge}`}>
                          {sev.label}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.badge}`}>
                          {st.label}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {formatRelativeTime(inc.updatedAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-slate-900">{inc.title}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {inc.locationLabel} · S{inc.postalCode}
                    </p>
                    <p className="mt-1.5 text-[11px] font-medium text-harbor-700">
                      {CATEGORY_LABELS[inc.category]} · {inc.confirmations.length} confirmation(s)
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* 右侧宽敞工作区（4 个独立 Tab + 滑动胶囊指示条） */}
        <section className="card-surface flex flex-col overflow-hidden lg:col-span-8">
          {/* 滑动胶囊 Tab 导航 */}
          <div className="border-b border-slate-100 bg-slate-50/70 p-3 sm:p-4">
            <div className="relative grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1 sm:grid-cols-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 hidden rounded-xl bg-white shadow-xs transition-all duration-200 sm:block"
                style={{
                  width: 'calc(25% - 6px)',
                  left: `calc(${activeTabIndex * 25}% + 3px)`,
                }}
              />
              {WORKBENCH_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold sm:text-sm ${
                      active
                        ? 'bg-white text-harbor-900 shadow-xs sm:bg-transparent sm:shadow-none'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-harbor-600" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 p-6">
            {/* TAB 1: Incident Detail & Map + AI Dispatch Co-Pilot */}
            {activeTab === 'detail' ? (
              selectedIncident ? (
                <div key={selectedIncident.id} className="animate-msg-in space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                            SEVERITY_STYLES[selectedIncident.severity].badge
                          }`}
                        >
                          {SEVERITY_STYLES[selectedIncident.severity].label} Priority
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                            STATUS_STYLES[selectedIncident.status].badge
                          }`}
                        >
                          {STATUS_STYLES[selectedIncident.status].label}
                        </span>
                        <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-700">
                          {CATEGORY_LABELS[selectedIncident.category]}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-slate-950">
                        {selectedIncident.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-slate-700">
                        {selectedIncident.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={generatingBrief}
                        onClick={() => void handleGenerateBrief()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-harbor-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800 disabled:opacity-60"
                      >
                        <Sparkles className="h-4 w-4" />
                        {generatingBrief ? 'Generating…' : 'AI Dispatch Brief'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleApplyAlertDraft()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-harbor-300 bg-harbor-50 px-4 py-2.5 text-sm font-semibold text-harbor-800 hover:bg-harbor-100"
                      >
                        <BellRing className="h-4 w-4" />
                        Draft Alert
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase">Location</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedIncident.locationLabel} (S{selectedIncident.postalCode})
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase">
                        Reporter & Verifications
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedIncident.reporterName} · {selectedIncident.confirmations.length}{' '}
                        verified
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase">
                        Assigned Unit
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selectedIncident.assignedUnit || 'Unassigned'}
                      </p>
                    </div>
                  </div>

                  {aiBrief ? (
                    <div className="animate-msg-in rounded-2xl border border-harbor-200 bg-harbor-50/70 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-harbor-800 uppercase">
                          <Sparkles className="h-4 w-4 text-amber-600" />
                          AI Responder Brief ({aiBrief.engine === 'gemini' ? 'Gemini' : 'Local Rules'})
                        </span>
                        <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-harbor-800 ring-1 ring-harbor-200">
                          Recommended Unit: {aiBrief.recommendedUnit}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-800">{aiBrief.dispatchSummary}</p>
                      <ul className="mt-3 space-y-1.5 text-sm text-slate-700">
                        {aiBrief.checklist.map((step) => (
                          <li key={step} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div>
                    <p className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
                      Incident Coordinates & Surrounding AED Coverage
                    </p>
                    <SafetyMap
                      center={[selectedIncident.lat, selectedIncident.lng]}
                      zoom={15}
                      markers={incidentMapMarkers}
                      selectedId={selectedIncident.id}
                      className="h-[340px] w-full rounded-xl"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Select an incident from the left queue.</p>
              )
            ) : null}

            {/* TAB 2: Dispatch & Timeline */}
            {activeTab === 'dispatch' ? (
              selectedIncident ? (
                <div className="animate-msg-in space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-harbor-950">
                      Dispatch Controls — {selectedIncident.title}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Transition incident status, assign a response unit, and append a timestamped
                      field record.
                    </p>
                  </div>

                  <form
                    onSubmit={handleUpdateDispatch}
                    className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="disp-status"
                          className="block text-sm font-semibold text-slate-800"
                        >
                          Incident Status
                        </label>
                        <select
                          id="disp-status"
                          value={dispatchStatus}
                          onChange={(e) => setDispatchStatus(e.target.value as IncidentStatus)}
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                        >
                          <option value="open">Open — Awaiting Dispatch</option>
                          <option value="dispatched">Dispatched — Crew En Route</option>
                          <option value="resolved">Resolved — Scene Cleared</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="disp-unit"
                          className="block text-sm font-semibold text-slate-800"
                        >
                          Assigned Response Unit
                        </label>
                        <input
                          id="disp-unit"
                          type="text"
                          maxLength={64}
                          value={assignedUnit}
                          onChange={(e) => setAssignedUnit(e.target.value)}
                          placeholder="e.g. SCDF-CFR-Alpha-07 / AED-Maint-02"
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="disp-note"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Field Dispatch Log Entry
                      </label>
                      <textarea
                        id="disp-note"
                        rows={3}
                        maxLength={500}
                        value={dispatchNote}
                        onChange={(e) => setDispatchNote(e.target.value)}
                        placeholder="Record ETA, cordon details, SCDF handover, or clearance confirmation…"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => void handleGenerateBrief()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-harbor-300 bg-white px-3.5 py-2 text-sm font-semibold text-harbor-800 hover:bg-harbor-50"
                      >
                        <Sparkles className="h-4 w-4 text-amber-600" />
                        Suggest Unit via AI
                      </button>

                      <button
                        type="submit"
                        disabled={savingDispatch}
                        className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800 disabled:opacity-60"
                      >
                        <Send className="h-4 w-4" />
                        {savingDispatch ? 'Updating…' : 'Save Dispatch Update'}
                      </button>
                    </div>
                  </form>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Operations Timeline ({selectedIncident.dispatchNotes.length})
                    </h3>
                    {selectedIncident.dispatchNotes.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                        No dispatch log entries yet. Submit an update above to start the audit trail.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {[...selectedIncident.dispatchNotes].reverse().map((note) => (
                          <div
                            key={note.id}
                            className="rounded-xl border border-slate-200 bg-white p-4"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-harbor-800">{note.authorName}</span>
                              <span className="text-slate-500">
                                {formatRelativeTime(note.timestamp)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm text-slate-700">{note.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : null
            ) : null}

            {/* TAB 3: AED Maintenance */}
            {activeTab === 'aed' ? (
              <div className="animate-msg-in space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-harbor-950">
                      AED Readiness & Battery / Pad Audit
                    </h2>
                    <p className="text-xs text-slate-500">
                      Flagged devices appear at the top. Updates immediately reflect on the public
                      AED Map.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={aedSearch}
                      onChange={(e) => setAedSearch(e.target.value)}
                      placeholder="Filter AED building or postal…"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-harbor-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* 宽敞列表选择器 */}
                <div className="grid max-h-56 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredAeds.slice(0, 20).map((unit) => {
                    const active = selectedAed?.id === unit.id;
                    const badge = AED_STATUS_STYLES[unit.status];
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={() => setSelectedAedId(unit.id)}
                        className={`rounded-xl border p-3.5 text-left ${
                          active
                            ? 'border-harbor-600 bg-harbor-50/85 ring-1 ring-harbor-500'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-slate-900">
                            {unit.buildingName}
                          </span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.badge}`}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          S{unit.postalCode} · Battery {unit.batteryExpiry} · Pads {unit.padExpiry}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {selectedAed ? (
                  <form
                    onSubmit={handleSaveAedInspection}
                    className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <HeartPulse className="h-5 w-5 text-rose-600" />
                        <div>
                          <h3 className="text-base font-bold text-slate-900">
                            {selectedAed.buildingName}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {selectedAed.locationDescription} · {selectedAed.floorLevel}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-slate-500">
                        Last checked {formatRelativeTime(selectedAed.lastInspectedAt)}
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="aed-st"
                          className="block text-sm font-semibold text-slate-800"
                        >
                          Readiness Status
                        </label>
                        <select
                          id="aed-st"
                          value={aedStatus}
                          onChange={(e) => setAedStatus(e.target.value as AedStatus)}
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                        >
                          <option value="operational">Operational (Green Ready)</option>
                          <option value="needs_check">Needs Check (Amber Alert)</option>
                          <option value="out_of_service">Out of Service (Pulled)</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="aed-bat"
                          className="block text-sm font-semibold text-slate-800"
                        >
                          Lithium Battery Expiry
                        </label>
                        <input
                          id="aed-bat"
                          type="date"
                          required
                          value={batteryExpiry}
                          onChange={(e) => setBatteryExpiry(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="aed-pad"
                          className="block text-sm font-semibold text-slate-800"
                        >
                          Electrode Pads Expiry
                        </label>
                        <input
                          id="aed-pad"
                          type="date"
                          required
                          value={padExpiry}
                          onChange={(e) => setPadExpiry(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="aed-notes"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Inspection & Servicing Notes
                      </label>
                      <textarea
                        id="aed-notes"
                        rows={2}
                        maxLength={400}
                        value={aedNotes}
                        onChange={(e) => setAedNotes(e.target.value)}
                        placeholder="e.g. Replaced 4-year lithium pack, tested cabinet alarm contact, verified spare razor/gloves."
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingAed}
                        className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {savingAed ? 'Saving…' : 'Save AED Inspection'}
                      </button>
                    </div>
                  </form>
                ) : null}
              </div>
            ) : null}

            {/* TAB 4: Community Alerts */}
            {activeTab === 'alerts' ? (
              <div className="animate-msg-in space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-harbor-950">
                      Publish Community Safety Advisory
                    </h2>
                    <p className="text-xs text-slate-500">
                      AI drafts require responder review before broadcasting to citizens.
                    </p>
                  </div>

                  {selectedIncident ? (
                    <button
                      type="button"
                      disabled={generatingBrief}
                      onClick={() => void handleApplyAlertDraft()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-harbor-300 bg-harbor-50 px-3.5 py-2 text-sm font-semibold text-harbor-800 hover:bg-harbor-100"
                    >
                      <Sparkles className="h-4 w-4 text-amber-600" />
                      AI Draft from Selected Incident
                    </button>
                  ) : null}
                </div>

                <form
                  onSubmit={handlePublishAlert}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                >
                  <div className="grid gap-4 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <label
                        htmlFor="al-title"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Advisory Title
                      </label>
                      <input
                        id="al-title"
                        type="text"
                        required
                        maxLength={120}
                        value={alertTitle}
                        onChange={(e) => setAlertTitle(e.target.value)}
                        placeholder="e.g. Flash Ponding Advisory — Bukit Timah Underpass"
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label
                        htmlFor="al-sev"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Severity Tier
                      </label>
                      <select
                        id="al-sev"
                        value={alertSeverity}
                        onChange={(e) => setAlertSeverity(e.target.value as AlertSeverity)}
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                      >
                        <option value="advisory">Advisory (Informational)</option>
                        <option value="warning">Warning (Take Caution)</option>
                        <option value="urgent">Urgent (Immediate Avoidance)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="al-area" className="block text-sm font-semibold text-slate-800">
                      Affected District / Postal Zone
                    </label>
                    <input
                      id="al-area"
                      type="text"
                      required
                      maxLength={100}
                      value={alertArea}
                      onChange={(e) => setAlertArea(e.target.value)}
                      placeholder="e.g. Bishan Central & Junction 8 (S579837)"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="al-msg" className="block text-sm font-semibold text-slate-800">
                      Public Broadcast Message
                    </label>
                    <textarea
                      id="al-msg"
                      rows={3}
                      required
                      maxLength={600}
                      value={alertMessage}
                      onChange={(e) => setAlertMessage(e.target.value)}
                      placeholder="Provide clear, calm guidance for nearby residents and commuters…"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-harbor-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                      Human verification required before public broadcast
                    </span>
                    <button
                      type="submit"
                      disabled={publishingAlert}
                      className="inline-flex items-center gap-2 rounded-xl bg-harbor-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-harbor-800 disabled:opacity-60"
                    >
                      <BellRing className="h-4 w-4" />
                      {publishingAlert ? 'Publishing…' : 'Publish Advisory'}
                    </button>
                  </div>
                </form>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Broadcast History ({alerts.length})
                  </h3>
                  <div className="space-y-2.5">
                    {alerts.map((al) => {
                      const st = ALERT_SEVERITY_STYLES[al.severity];
                      return (
                        <div
                          key={al.id}
                          className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border p-4 ${
                            al.active ? st.border : 'border-slate-200 bg-slate-50 opacity-70'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${st.badge}`}
                              >
                                {st.label}
                              </span>
                              <span className="text-xs font-semibold text-slate-600">
                                {al.area}
                              </span>
                              <span className="text-xs text-slate-500">
                                · {formatRelativeTime(al.publishedAt)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm font-bold text-slate-900">{al.title}</p>
                            <p className="mt-1 text-xs text-slate-700">{al.message}</p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleToggleAlert(al)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            {al.active ? 'Archive' : 'Re-activate'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
