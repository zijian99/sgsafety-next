import type {
  AlertSeverity,
  CitizenAiAnalysis,
  IncidentCategory,
  IncidentSeverity,
  ResponderAiBrief,
  SafetyIncident,
} from '@/types/models';

const RED_FLAG_MEDICAL_RE =
  /\b(unconscious|not breathing|no pulse|cardiac arrest|collapsed|heart attack|chest pain|choking|stroke|seizure|severe bleeding|drowning|fainted|unresponsive)\b|昏迷|无呼吸|心跳骤停|倒地|胸痛|抽搐|大出血|窒息/i;

const RED_FLAG_FIRE_RE =
  /\b(active fire|flames|burning|explosion|gas leak|thick smoke|trapped in fire|electrical fire)\b|起火|着火|大火|浓烟|爆炸|煤气泄漏/i;

const RED_FLAG_POLICE_RE =
  /\b(assault|weapon|knife|robbery|violent|fight|intruder|threat)\b|持刀|袭击|抢劫|暴力/i;

async function callServerAiProxy<T>(task: string, payload: Record<string, unknown>): Promise<T | null> {
  // Vercel 纯前端 Demo 构建下不发无效 POST，直接使用本地确定性安全引擎
  if (import.meta.env.VITE_DEMO_MODE === 'true' && import.meta.env.PROD) {
    return null;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task, payload }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { available?: boolean; result?: T };
    if (data?.available && data.result) {
      return data.result;
    }
    return null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function buildLocalCitizenAnalysis(rawText: string): CitizenAiAnalysis {
  const text = rawText.trim();
  const isMedicalRedFlag = RED_FLAG_MEDICAL_RE.test(text);
  const isFireRedFlag = RED_FLAG_FIRE_RE.test(text);
  const isPoliceRedFlag = RED_FLAG_POLICE_RE.test(text);

  if (isMedicalRedFlag) {
    return {
      engine: 'local_rules',
      suggestedCategory: 'medical_alert',
      suggestedSeverity: 'critical',
      suggestedTitle: 'Urgent Medical / Cardiac Emergency Reported',
      redFlagEmergency: true,
      emergencyNumber: '995',
      emergencyHeadline: 'Life-threatening medical emergency detected — Call 995 (SCDF) immediately.',
      firstAidSteps: [
        'Call 995 (SCDF Emergency Ambulance) immediately and turn on speakerphone.',
        'Check scene safety and tap the casualty firmly: shout "Are you OK?" and check for normal breathing.',
        'If unresponsive and not breathing normally, start hands-only CPR: push hard and fast (100–120/min, 5 cm deep) at the centre of the chest.',
        'Send a bystander to fetch the nearest 24h AED on the SG Safety AED Map, switch it on, and follow its voice prompts.',
      ],
      summary:
        'Critical life-safety indicators matched. Emergency call 995 takes priority over online reporting; form fields have been pre-filled for responder visibility.',
    };
  }

  if (isFireRedFlag) {
    return {
      engine: 'local_rules',
      suggestedCategory: 'fire_hazard',
      suggestedSeverity: 'critical',
      suggestedTitle: 'Active Fire / Smoke Hazard Reported',
      redFlagEmergency: true,
      emergencyNumber: '995',
      emergencyHeadline: 'Active fire or gas hazard detected — Evacuate and call 995 (SCDF) immediately.',
      firstAidSteps: [
        'Evacuate the immediate area via staircases — never use lifts during a fire.',
        'Call 995 (SCDF) once at a safe assembly point and report exact block, floor, and unit number.',
        'Stay low beneath smoke layers and cover nose/mouth with a damp cloth if escaping.',
        'Do not re-enter the premises until SCDF officers declare the scene safe.',
      ],
      summary:
        'Active fire or hazardous smoke keywords detected. Escalated to Critical severity with immediate 995 evacuation protocol.',
    };
  }

  if (isPoliceRedFlag) {
    return {
      engine: 'local_rules',
      suggestedCategory: 'road_obstruction',
      suggestedSeverity: 'critical',
      suggestedTitle: 'Urgent Public Security Incident Reported',
      redFlagEmergency: true,
      emergencyNumber: '999',
      emergencyHeadline: 'Immediate personal safety threat detected — Move to safety and call 999 (SPF).',
      firstAidSteps: [
        'Move immediately to a bright, populated, or secured indoor area away from danger.',
        'Call 999 (Singapore Police Force) or SMS 71999 if unsafe to speak aloud.',
        'Provide exact landmark, postal code, and description of the hazard only once safe.',
      ],
      summary:
        'Personal security red-flag detected. Call 999 immediately before submitting community notices.',
    };
  }

  let category: IncidentCategory = 'road_obstruction';
  let severity: IncidentSeverity = 'medium';
  let suggestedTitle = 'Community Safety Hazard Reported';
  let firstAidSteps = [
    'Keep a safe perimeter around the hazard and warn nearby pedestrians or cyclists.',
    'Note the nearest 6-digit Singapore postal code or landmark to speed up responder routing.',
    'If anyone sustains an injury on scene, escalate immediately to 995 (SCDF).',
  ];

  if (/\b(aed|defibrillator|cabinet|pad|battery|beeping|chirp|missing aed)\b|除颤/i.test(text)) {
    category = 'aed_issue';
    severity = /missing|broken|dead|out of service|damaged/i.test(text) ? 'high' : 'medium';
    suggestedTitle = 'AED Unit / Cabinet Maintenance Needed';
    firstAidSteps = [
      'Record the AED building name, floor level, and whether the cabinet status LED is flashing amber or red.',
      'Do not attempt to force open or disassemble the lithium battery pack.',
      'Identify the next nearest operational AED on the map in case of an interim emergency.',
    ];
  } else if (/\b(tree|branch|fallen|uprooted|park connector)\b|倒树|树枝/i.test(text)) {
    category = 'fallen_tree';
    severity = /road|lane|car|trapped|blocking|power|wire/i.test(text) ? 'high' : 'medium';
    suggestedTitle = 'Fallen Tree / Branch Blocking Pathway';
    firstAidSteps = [
      'Stay clear of overhead hanging branches and any downed lamp posts or exposed cables.',
      'Guide pedestrians and cyclists safely around the obstruction without stepping onto live traffic.',
      'Submit exact pin location so NParks / Town Council & community responders can cordon off.',
    ];
  } else if (/\b(flood|water|drain|canal|ponding|overflow|ankle|knee)\b|积水|水浸|淹水/i.test(text)) {
    category = 'flooding';
    severity = /knee|waist|rising|fast|car|underpass/i.test(text) ? 'high' : 'medium';
    suggestedTitle = 'Flash Flooding / Ponding Advisory';
    firstAidSteps = [
      'Avoid walking or driving through moving floodwater or submerged underpasses.',
      'Stay away from open drains, canals, and electrical distribution boxes.',
      'Move to higher ground and alert neighbouring ground-floor units if water rises.',
    ];
  } else if (/\b(smoke|spark|smell|burnt|wire|short circuit|fire extinguisher)\b|冒烟|异味|电线/i.test(text)) {
    category = 'fire_hazard';
    severity = 'high';
    suggestedTitle = 'Potential Electrical / Fire Risk Spotted';
    firstAidSteps = [
      'Keep bystanders clear and do not touch smoking electrical panels or wet cables.',
      'Locate the nearest building Fire Command Centre or dry-powder extinguisher if trained.',
      'Call 995 immediately if flames appear or smoke intensifies.',
    ];
  } else if (/\b(faint|dizzy|heatstroke|cut|sprain|bleed|fall|elderly|injured)\b|摔倒|受伤|中暑|头晕/i.test(text)) {
    category = 'medical_alert';
    severity = 'high';
    suggestedTitle = 'Non-Critical Medical Assistance Requested';
    firstAidSteps = [
      'Move the casualty to shade or a ventilated space if safe and they are conscious.',
      'Loosen tight clothing and monitor alertness and breathing continuously.',
      'Escalate immediately to 995 if symptoms worsen, or 1777 for non-emergency ambulance transport.',
    ];
  }

  return {
    engine: 'local_rules',
    suggestedCategory: category,
    suggestedSeverity: severity,
    suggestedTitle,
    redFlagEmergency: false,
    emergencyNumber: 'none',
    firstAidSteps,
    summary: `Classified as ${category.replace('_', ' ')} (${severity} priority) via local Singapore safety triage rules. Review pre-filled fields before submitting.`,
  };
}

export async function analyzeCitizenReport(description: string): Promise<CitizenAiAnalysis> {
  const fallback = buildLocalCitizenAnalysis(description);
  if (!description.trim()) return fallback;

  // 硬规则红牌永不被远程 AI 降级
  const remote = await callServerAiProxy<Partial<CitizenAiAnalysis>>('citizen_triage', {
    description,
    schema:
      '{ suggestedCategory, suggestedSeverity, suggestedTitle, redFlagEmergency, emergencyNumber, emergencyHeadline, firstAidSteps, summary }',
  });

  if (!remote) return fallback;

  return {
    engine: 'gemini',
    suggestedCategory: remote.suggestedCategory ?? fallback.suggestedCategory,
    suggestedSeverity: fallback.redFlagEmergency ? 'critical' : remote.suggestedSeverity ?? fallback.suggestedSeverity,
    suggestedTitle: remote.suggestedTitle || fallback.suggestedTitle,
    redFlagEmergency: fallback.redFlagEmergency || Boolean(remote.redFlagEmergency),
    emergencyNumber: fallback.redFlagEmergency ? fallback.emergencyNumber : remote.emergencyNumber ?? fallback.emergencyNumber,
    emergencyHeadline: fallback.emergencyHeadline ?? remote.emergencyHeadline,
    firstAidSteps:
      Array.isArray(remote.firstAidSteps) && remote.firstAidSteps.length > 0
        ? remote.firstAidSteps
        : fallback.firstAidSteps,
    summary: remote.summary || fallback.summary,
  };
}

function buildLocalResponderBrief(incident: SafetyIncident): ResponderAiBrief {
  const unitByCategory: Record<IncidentCategory, string> = {
    aed_issue: 'AED-Maint-Central-02',
    fallen_tree: 'NParks-RapidClear-05',
    road_obstruction: 'LTA-TrafficMarshal-03',
    flooding: 'PUB-DrainageOps-01',
    fire_hazard: 'SCDF-CFR-Alpha-07',
    medical_alert: 'SCDF-MyResponder-09',
  };

  const checklistByCategory: Record<IncidentCategory, string[]> = {
    aed_issue: [
      'Bring spare lithium battery pack and sealed adult/paediatric electrode pads.',
      'Verify cabinet door alarm contact and self-test green readiness indicator.',
      'Update AED Maintenance tab expiry dates and restore status to Operational.',
    ],
    fallen_tree: [
      'Deploy reflective cones and hazard tape 15m upstream of obstruction.',
      'Inspect for tangled overhead cabling before clearing branches.',
      'Confirm pedestrian and vehicular clearance before closing incident.',
    ],
    road_obstruction: [
      'Coordinate traffic diversion and activate high-visibility beacons.',
      'Photograph obstruction and log clearance timestamp in dispatch timeline.',
      'Verify road surface debris is swept before marking Resolved.',
    ],
    flooding: [
      'Check adjacent storm-drain grates for leaf blockage and measure water depth.',
      'Place flood warning barriers at low-lying walkways and basement ramps.',
      'Broadcast community advisory for motorists to detour around affected stretch.',
    ],
    fire_hazard: [
      'Confirm SCDF 995 notification status and verify building Fire Command Centre alert.',
      'Maintain minimum 25m safety cordon and keep fire engine accessway clear.',
      'Stand down only after SCDF officer-in-charge completes thermal sweep.',
    ],
    medical_alert: [
      'Verify SCDF 995 ambulance ETA and send nearest responder with AED kit.',
      'Confirm casualty responsiveness, airway, and bleeding control on arrival.',
      'Hand over timeline and interventions to SCDF paramedics upon arrival.',
    ],
  };

  const alertSeverity: AlertSeverity =
    incident.severity === 'critical'
      ? 'urgent'
      : incident.severity === 'high'
        ? 'warning'
        : 'advisory';

  const recommendedUnit = incident.assignedUnit || unitByCategory[incident.category];

  return {
    engine: 'local_rules',
    dispatchSummary: `[${incident.severity.toUpperCase()}] ${incident.title} at ${incident.locationLabel} (S${incident.postalCode}). Verified by ${incident.confirmations.length} community member(s). Recommend immediate routing to ${recommendedUnit}.`,
    recommendedUnit,
    checklist: checklistByCategory[incident.category],
    alertDraft: {
      title: `${incident.severity === 'critical' ? 'Urgent' : 'Safety'} Advisory: ${incident.locationLabel}`,
      severity: alertSeverity,
      area: `${incident.locationLabel} (S${incident.postalCode})`,
      message: `Responders (${recommendedUnit}) are addressing a reported ${incident.category.replace(
        '_',
        ' '
      )} near ${incident.locationLabel}. Please keep access lanes clear and follow on-site guidance. Call 995 for life-threatening emergencies.`,
    },
  };
}

export async function generateResponderBrief(incident: SafetyIncident): Promise<ResponderAiBrief> {
  const fallback = buildLocalResponderBrief(incident);
  const remote = await callServerAiProxy<Partial<ResponderAiBrief>>('responder_brief', {
    incident: {
      title: incident.title,
      category: incident.category,
      severity: incident.severity,
      locationLabel: incident.locationLabel,
      postalCode: incident.postalCode,
      description: incident.description,
      confirmationsCount: incident.confirmations.length,
    },
    schema: '{ dispatchSummary, recommendedUnit, checklist, alertDraft: { title, severity, area, message } }',
  });

  if (!remote) return fallback;

  return {
    engine: 'gemini',
    dispatchSummary: remote.dispatchSummary || fallback.dispatchSummary,
    recommendedUnit: remote.recommendedUnit || fallback.recommendedUnit,
    checklist:
      Array.isArray(remote.checklist) && remote.checklist.length > 0
        ? remote.checklist
        : fallback.checklist,
    alertDraft: remote.alertDraft?.message ? remote.alertDraft : fallback.alertDraft,
  };
}
