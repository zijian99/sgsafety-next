export type UserRole = 'citizen' | 'responder';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  district: string;
  certificationLevel?: string;
  createdAt: number;
}

export type AedStatus = 'operational' | 'needs_check' | 'out_of_service';
export type AedSource = 'data.gov.sg' | 'verified_registry';

export interface AedUnit {
  id: string;
  buildingName: string;
  locationDescription: string;
  floorLevel: string;
  unitNumber: string;
  postalCode: string;
  district: string;
  lat: number;
  lng: number;
  is24Hours: boolean;
  status: AedStatus;
  batteryExpiry: string;
  padExpiry: string;
  lastInspectedAt: number;
  lastInspectedBy?: string;
  source: AedSource;
  notes?: string;
}

export type IncidentCategory =
  | 'aed_issue'
  | 'fallen_tree'
  | 'road_obstruction'
  | 'flooding'
  | 'fire_hazard'
  | 'medical_alert';

export type IncidentSeverity = 'critical' | 'high' | 'medium' | 'low';
export type IncidentStatus = 'open' | 'dispatched' | 'resolved';

export interface DispatchNote {
  id: string;
  authorName: string;
  message: string;
  timestamp: number;
}

export interface SafetyIncident {
  id: string;
  title: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  description: string;
  locationLabel: string;
  postalCode: string;
  lat: number;
  lng: number;
  reporterUid: string;
  reporterName: string;
  confirmations: string[];
  assignedUnit?: string;
  dispatchNotes: DispatchNote[];
  createdAt: number;
  updatedAt: number;
}

export type AlertSeverity = 'advisory' | 'warning' | 'urgent';

export interface SafetyAlert {
  id: string;
  title: string;
  severity: AlertSeverity;
  area: string;
  message: string;
  publishedBy: string;
  publishedAt: number;
  active: boolean;
}

export interface CreateIncidentInput {
  title: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  description: string;
  locationLabel: string;
  postalCode: string;
  lat: number;
  lng: number;
  reporterUid: string;
  reporterName: string;
}

export interface UpdateIncidentDispatchInput {
  status: IncidentStatus;
  assignedUnit?: string;
  noteMessage: string;
  authorName: string;
}

export interface UpdateAedInspectionInput {
  status: AedStatus;
  batteryExpiry: string;
  padExpiry: string;
  notes?: string;
  inspectorName: string;
}

export interface CreateAlertInput {
  title: string;
  severity: AlertSeverity;
  area: string;
  message: string;
  publishedBy: string;
}

export interface CitizenAiAnalysis {
  engine: 'gemini' | 'local_rules';
  suggestedCategory: IncidentCategory;
  suggestedSeverity: IncidentSeverity;
  suggestedTitle: string;
  redFlagEmergency: boolean;
  emergencyNumber: '995' | '999' | 'none';
  emergencyHeadline?: string;
  firstAidSteps: string[];
  summary: string;
}

export interface ResponderAiBrief {
  engine: 'gemini' | 'local_rules';
  dispatchSummary: string;
  recommendedUnit: string;
  checklist: string[];
  alertDraft: {
    title: string;
    severity: AlertSeverity;
    area: string;
    message: string;
  };
}
