import { FALLBACK_SG_AEDS } from '@/data/sgAedFallback';
import type {
  AedUnit,
  CreateAlertInput,
  CreateIncidentInput,
  SafetyAlert,
  SafetyIncident,
  UpdateAedInspectionInput,
  UpdateIncidentDispatchInput,
  UserProfile,
  UserRole,
} from '@/types/models';

export interface DataProvider {
  readonly mode: 'demo' | 'firebase';
  getCurrentUser(): Promise<UserProfile | null>;
  signIn(email: string, password: string): Promise<UserProfile>;
  register(input: {
    email: string;
    password: string;
    displayName: string;
    role: UserRole;
    district: string;
  }): Promise<UserProfile>;
  signOut(): Promise<void>;
  listIncidents(): Promise<SafetyIncident[]>;
  createIncident(input: CreateIncidentInput): Promise<SafetyIncident>;
  confirmIncident(incidentId: string, uid: string): Promise<SafetyIncident>;
  updateIncidentDispatch(
    incidentId: string,
    input: UpdateIncidentDispatchInput
  ): Promise<SafetyIncident>;
  listAedOverrides(): Promise<AedUnit[]>;
  updateAedInspection(aedUnit: AedUnit, input: UpdateAedInspectionInput): Promise<AedUnit>;
  listAlerts(): Promise<SafetyAlert[]>;
  createAlert(input: CreateAlertInput): Promise<SafetyAlert>;
  toggleAlertActive(alertId: string, active: boolean): Promise<SafetyAlert>;
  resetDemoState?(): void;
}

const STORAGE_KEY = 'sgsafety_next_demo_state_v1';

interface DemoAccount {
  password: string;
  profile: UserProfile;
}

interface DemoState {
  currentUid: string | null;
  accounts: DemoAccount[];
  incidents: SafetyIncident[];
  aedOverrides: AedUnit[];
  alerts: SafetyAlert[];
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}

function buildSeedState(): DemoState {
  const now = Date.now();
  const min = 60_000;

  const citizenProfile: UserProfile = {
    uid: 'demo-citizen-01',
    email: 'citizen@sgsafety.sg',
    displayName: 'Wei Ming Tan',
    role: 'citizen',
    district: 'Bishan / Toa Payoh',
    createdAt: now - 86_400_000 * 40,
  };

  const responderProfile: UserProfile = {
    uid: 'demo-responder-01',
    email: 'responder@sgsafety.sg',
    displayName: 'Officer Rachel Lim',
    role: 'responder',
    district: 'Central Division · Community First Responder',
    certificationLevel: 'BCLS + AED Instructor',
    createdAt: now - 86_400_000 * 180,
  };

  const incidents: SafetyIncident[] = [
    {
      id: 'inc-2026-001',
      title: 'AED Cabinet Status LED Flashing Amber at Junction 8',
      category: 'aed_issue',
      severity: 'high',
      status: 'dispatched',
      description:
        'Cabinet beside Level 1 Fire Command Centre is emitting a low-battery chirp every 30 seconds. Door seal intact, pads visible.',
      locationLabel: 'Junction 8 Shopping Centre, Bishan',
      postalCode: '579837',
      lat: 1.3506,
      lng: 103.8485,
      reporterUid: citizenProfile.uid,
      reporterName: citizenProfile.displayName,
      confirmations: [citizenProfile.uid, 'demo-citizen-02', 'demo-citizen-03'],
      assignedUnit: 'AED-Maint-Central-02',
      dispatchNotes: [
        {
          id: 'dn-01',
          authorName: responderProfile.displayName,
          message: 'Dispatched AED maintenance kit with fresh lithium battery & adult pads. ETA 10 mins.',
          timestamp: now - min * 16,
        },
      ],
      createdAt: now - min * 48,
      updatedAt: now - min * 16,
    },
    {
      id: 'inc-2026-002',
      title: 'Flash Ponding at Bukit Timah Underpass near Sixth Ave',
      category: 'flooding',
      severity: 'critical',
      status: 'open',
      description:
        'Rapid water pooling (~20cm) after intense squall; pedestrian underpass steps slippery and drainage grate clogged with branches.',
      locationLabel: 'Bukit Timah Rd / Sixth Ave Underpass',
      postalCode: '269694',
      lat: 1.3308,
      lng: 103.7972,
      reporterUid: 'demo-citizen-02',
      reporterName: 'Jia Hui Ong',
      confirmations: ['demo-citizen-02', 'demo-citizen-04', 'demo-citizen-05', 'demo-citizen-06'],
      dispatchNotes: [],
      createdAt: now - min * 22,
      updatedAt: now - min * 22,
    },
    {
      id: 'inc-2026-003',
      title: 'Fallen Rain Tree Branch Blocking Park Connector Cycle Lane',
      category: 'fallen_tree',
      severity: 'high',
      status: 'open',
      description:
        'Large tree limb dropped across both cycling and pedestrian lanes along Kallang Park Connector near Stadium MRT footpath.',
      locationLabel: 'Kallang Park Connector (Stadium Link)',
      postalCode: '397629',
      lat: 1.3048,
      lng: 103.8754,
      reporterUid: 'demo-citizen-03',
      reporterName: 'Daniel Koh',
      confirmations: ['demo-citizen-03', 'demo-citizen-07'],
      dispatchNotes: [],
      createdAt: now - min * 65,
      updatedAt: now - min * 65,
    },
    {
      id: 'inc-2026-004',
      title: 'Overheating Electrical Riser Smell at Tiong Bahru Walkway',
      category: 'fire_hazard',
      severity: 'critical',
      status: 'dispatched',
      description:
        'Acrid burning plastic smell coming from ground-floor utility riser cabinet near covered walkway. No visible flames; security alerted 995.',
      locationLabel: 'Tiong Bahru Rd Blk 18 Covered Linkway',
      postalCode: '160018',
      lat: 1.2869,
      lng: 103.8311,
      reporterUid: 'demo-citizen-04',
      reporterName: 'Mei Ling Chua',
      confirmations: ['demo-citizen-04', 'demo-citizen-08', 'demo-citizen-09'],
      assignedUnit: 'SCDF-CFR-Alpha-07',
      dispatchNotes: [
        {
          id: 'dn-02',
          authorName: responderProfile.displayName,
          message: 'Perimeter cordoned off 20m; SCDF Red Rhino en route from Alexandra Fire Station.',
          timestamp: now - min * 8,
        },
      ],
      createdAt: now - min * 19,
      updatedAt: now - min * 8,
    },
    {
      id: 'inc-2026-005',
      title: 'Construction Barrier Displaced onto Clementi Bus Bay',
      category: 'road_obstruction',
      severity: 'medium',
      status: 'resolved',
      description:
        'Two water-filled traffic barriers shifted into leftmost bus lane during gusty wind, partially obstructing Bus 154 approach.',
      locationLabel: 'Commonwealth Ave West (Clementi MRT Exit B)',
      postalCode: '129588',
      lat: 1.3154,
      lng: 103.7651,
      reporterUid: citizenProfile.uid,
      reporterName: citizenProfile.displayName,
      confirmations: [citizenProfile.uid, 'demo-citizen-05'],
      assignedUnit: 'LTA-TrafficMarshal-03',
      dispatchNotes: [
        {
          id: 'dn-03',
          authorName: 'Marshal Kevin Ng',
          message: 'Barriers repositioned and anchored; bus bay reopened to normal traffic.',
          timestamp: now - min * 95,
        },
      ],
      createdAt: now - min * 150,
      updatedAt: now - min * 95,
    },
  ];

  const alerts: SafetyAlert[] = [
    {
      id: 'alert-2026-001',
      title: 'Heavy Squall & Flash Ponding Watch — Central / Bukit Timah',
      severity: 'warning',
      area: 'Bukit Timah, Dunearn Rd & Bishan',
      message:
        'PUB water-level sensors indicate rapid canal rise. Pedestrians should avoid low-lying underpasses and watch for wet branches along park connectors.',
      publishedBy: responderProfile.displayName,
      publishedAt: now - min * 28,
      active: true,
    },
    {
      id: 'alert-2026-002',
      title: 'Temporary AED Servicing — Heartbeat@Bedok Atrium Unit',
      severity: 'advisory',
      area: 'Bedok Central (S467360)',
      message:
        'Atrium pillar AED is undergoing cabinet latch replacement. Nearest 24-hour operational AED is located at Bedok CC Main Lobby (140m east).',
      publishedBy: 'Eng. Marcus Tan',
      publishedAt: now - min * 110,
      active: true,
    },
  ];

  return {
    currentUid: null,
    accounts: [
      { password: 'SafetyDemo2026!', profile: citizenProfile },
      { password: 'ResponderDemo2026!', profile: responderProfile },
    ],
    incidents,
    aedOverrides: FALLBACK_SG_AEDS.map((u) => ({ ...u })),
    alerts,
  };
}

function loadDemoState(): DemoState {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildSeedState();
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed || !Array.isArray(parsed.incidents) || !Array.isArray(parsed.accounts)) {
      const seed = buildSeedState();
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return buildSeedState();
  }
}

function saveDemoState(state: DemoState): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 浏览器隐私模式禁用 sessionStorage 时忽略持久化，维持当前内存操作
  }
}

export const DEMO_CREDENTIALS = {
  citizen: {
    email: 'citizen@sgsafety.sg',
    password: 'SafetyDemo2026!',
    label: 'Citizen Volunteer (Wei Ming Tan)',
  },
  responder: {
    email: 'responder@sgsafety.sg',
    password: 'ResponderDemo2026!',
    label: 'Community Responder (Officer Rachel Lim)',
  },
} as const;

export const mockProvider: DataProvider = {
  mode: 'demo',

  async getCurrentUser() {
    const state = loadDemoState();
    if (!state.currentUid) return null;
    const found = state.accounts.find((a) => a.profile.uid === state.currentUid);
    return found ? { ...found.profile } : null;
  },

  async signIn(email, password) {
    const state = loadDemoState();
    const normalizedEmail = email.trim().toLowerCase();
    const found = state.accounts.find(
      (a) => a.profile.email.toLowerCase() === normalizedEmail && a.password === password
    );
    if (!found) {
      throw new Error('Invalid email or password. Use Auto-fill Demo or check your credentials.');
    }
    state.currentUid = found.profile.uid;
    saveDemoState(state);
    return { ...found.profile };
  },

  async register({ email, password, displayName, role, district }) {
    const state = loadDemoState();
    const normalizedEmail = email.trim().toLowerCase();
    if (state.accounts.some((a) => a.profile.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }
    const profile: UserProfile = {
      uid: makeId(role === 'responder' ? 'resp' : 'cit'),
      email: normalizedEmail,
      displayName: displayName.trim(),
      role,
      district: district.trim() || 'Central Singapore',
      certificationLevel: role === 'responder' ? 'Community First Responder' : undefined,
      createdAt: Date.now(),
    };
    state.accounts.push({ password, profile });
    state.currentUid = profile.uid;
    saveDemoState(state);
    return { ...profile };
  },

  async signOut() {
    const state = loadDemoState();
    state.currentUid = null;
    saveDemoState(state);
  },

  async listIncidents() {
    const state = loadDemoState();
    return [...state.incidents].sort((a, b) => b.createdAt - a.createdAt);
  },

  async createIncident(input) {
    const state = loadDemoState();
    const now = Date.now();
    const created: SafetyIncident = {
      id: makeId('inc'),
      ...input,
      status: 'open',
      confirmations: [input.reporterUid],
      dispatchNotes: [],
      createdAt: now,
      updatedAt: now,
    };
    state.incidents.unshift(created);
    saveDemoState(state);
    return { ...created };
  },

  async confirmIncident(incidentId, uid) {
    const state = loadDemoState();
    const target = state.incidents.find((inc) => inc.id === incidentId);
    if (!target) {
      throw new Error('Incident not found.');
    }
    if (!target.confirmations.includes(uid)) {
      target.confirmations.push(uid);
      target.updatedAt = Date.now();
      saveDemoState(state);
    }
    return { ...target, confirmations: [...target.confirmations] };
  },

  async updateIncidentDispatch(incidentId, input) {
    const state = loadDemoState();
    const target = state.incidents.find((inc) => inc.id === incidentId);
    if (!target) {
      throw new Error('Incident not found.');
    }
    const now = Date.now();
    target.status = input.status;
    if (input.assignedUnit !== undefined && input.assignedUnit.trim()) {
      target.assignedUnit = input.assignedUnit.trim();
    }
    if (input.noteMessage.trim()) {
      target.dispatchNotes.push({
        id: makeId('dn'),
        authorName: input.authorName,
        message: input.noteMessage.trim(),
        timestamp: now,
      });
    }
    target.updatedAt = now;
    saveDemoState(state);
    return { ...target, dispatchNotes: [...target.dispatchNotes] };
  },

  async listAedOverrides() {
    const state = loadDemoState();
    return state.aedOverrides.map((u) => ({ ...u }));
  },

  async updateAedInspection(aedUnit, input) {
    const state = loadDemoState();
    const updated: AedUnit = {
      ...aedUnit,
      status: input.status,
      batteryExpiry: input.batteryExpiry,
      padExpiry: input.padExpiry,
      notes: input.notes?.trim() || undefined,
      lastInspectedAt: Date.now(),
      lastInspectedBy: input.inspectorName,
    };
    const idx = state.aedOverrides.findIndex((u) => u.id === aedUnit.id);
    if (idx >= 0) {
      state.aedOverrides[idx] = updated;
    } else {
      state.aedOverrides.unshift(updated);
    }
    saveDemoState(state);
    return { ...updated };
  },

  async listAlerts() {
    const state = loadDemoState();
    return [...state.alerts].sort((a, b) => b.publishedAt - a.publishedAt);
  },

  async createAlert(input) {
    const state = loadDemoState();
    const created: SafetyAlert = {
      id: makeId('alert'),
      ...input,
      publishedAt: Date.now(),
      active: true,
    };
    state.alerts.unshift(created);
    saveDemoState(state);
    return { ...created };
  },

  async toggleAlertActive(alertId, active) {
    const state = loadDemoState();
    const target = state.alerts.find((a) => a.id === alertId);
    if (!target) {
      throw new Error('Safety alert not found.');
    }
    target.active = active;
    saveDemoState(state);
    return { ...target };
  },

  resetDemoState() {
    const seed = buildSeedState();
    saveDemoState(seed);
  },
};
