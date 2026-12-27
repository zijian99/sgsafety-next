import type {
  AedStatus,
  AlertSeverity,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
} from '@/types/models';

export const CATEGORY_LABELS: Record<IncidentCategory, string> = {
  aed_issue: 'AED Fault / Missing',
  fallen_tree: 'Fallen Tree / Branch',
  road_obstruction: 'Road Obstruction',
  flooding: 'Flash Flooding / Ponding',
  fire_hazard: 'Fire / Electrical Hazard',
  medical_alert: 'Medical / First Aid Alert',
};

export const SEVERITY_ORDER: Record<IncidentSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const SEVERITY_STYLES: Record<IncidentSeverity, { label: string; badge: string }> = {
  critical: {
    label: 'Critical',
    badge: 'bg-rose-50 text-rose-700 border border-rose-200',
  },
  high: {
    label: 'High',
    badge: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  medium: {
    label: 'Medium',
    badge: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  low: {
    label: 'Low',
    badge: 'bg-slate-100 text-slate-700 border border-slate-200',
  },
};

export const STATUS_STYLES: Record<IncidentStatus, { label: string; badge: string }> = {
  open: {
    label: 'Open',
    badge: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  dispatched: {
    label: 'Dispatched',
    badge: 'bg-harbor-50 text-harbor-700 border border-harbor-200',
  },
  resolved: {
    label: 'Resolved',
    badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  },
};

export const AED_STATUS_STYLES: Record<AedStatus, { label: string; badge: string; dot: string }> = {
  operational: {
    label: 'Operational',
    badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    dot: '#059669',
  },
  needs_check: {
    label: 'Needs Check',
    badge: 'bg-amber-50 text-amber-800 border border-amber-200',
    dot: '#d97706',
  },
  out_of_service: {
    label: 'Out of Service',
    badge: 'bg-rose-50 text-rose-700 border border-rose-200',
    dot: '#e11d48',
  },
};

export const ALERT_SEVERITY_STYLES: Record<AlertSeverity, { label: string; badge: string; border: string }> = {
  urgent: {
    label: 'Urgent',
    badge: 'bg-rose-600 text-white',
    border: 'border-rose-200 bg-rose-50/70',
  },
  warning: {
    label: 'Warning',
    badge: 'bg-amber-600 text-white',
    border: 'border-amber-200 bg-amber-50/70',
  },
  advisory: {
    label: 'Advisory',
    badge: 'bg-harbor-700 text-white',
    border: 'border-harbor-200 bg-harbor-50/60',
  },
};

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}
