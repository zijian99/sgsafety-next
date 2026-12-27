/**
 * Seed local Firebase Auth & Firestore Emulators for SG Safety Next.
 * Usage:
 *   1. pnpm emulators
 *   2. pnpm seed:emulator
 */

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'demo-sgsafety-next';
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';

async function createAuthUser(email, password, displayName) {
  const res = await fetch(
    `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName, returnSecureToken: true }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Auth seed failed for ${email}: ${JSON.stringify(data)}`);
  }
  return data.localId;
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined || val === null) continue;
    if (typeof val === 'string') fields[key] = { stringValue: val };
    else if (typeof val === 'boolean') fields[key] = { booleanValue: val };
    else if (typeof val === 'number') {
      fields[key] = Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    } else if (Array.isArray(val)) {
      fields[key] = {
        arrayValue: {
          values: val.map((item) =>
            typeof item === 'string'
              ? { stringValue: item }
              : { mapValue: { fields: toFirestoreFields(item) } }
          ),
        },
      };
    }
  }
  return fields;
}

async function setDoc(collection, id, data) {
  const url = `http://${FIRESTORE_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents/${collection}/${id}`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: toFirestoreFields(data) }),
  });
  if (!res.ok) {
    throw new Error(`Firestore seed failed for ${collection}/${id}: ${await res.text()}`);
  }
}

async function main() {
  const now = Date.now();
  const citizenUid = await createAuthUser('citizen@sgsafety.sg', 'SafetyDemo2026!', 'Wei Ming Tan');
  const responderUid = await createAuthUser(
    'responder@sgsafety.sg',
    'ResponderDemo2026!',
    'Officer Rachel Lim'
  );

  await setDoc('users', citizenUid, {
    uid: citizenUid,
    email: 'citizen@sgsafety.sg',
    displayName: 'Wei Ming Tan',
    role: 'citizen',
    district: 'Bishan / Toa Payoh',
    createdAt: now - 86400000 * 30,
  });

  await setDoc('users', responderUid, {
    uid: responderUid,
    email: 'responder@sgsafety.sg',
    displayName: 'Officer Rachel Lim',
    role: 'responder',
    district: 'Central Division (SCDF Community First Responder)',
    certificationLevel: 'BCLS + AED Instructor',
    createdAt: now - 86400000 * 120,
  });

  await setDoc('incidents', 'inc-seed-001', {
    id: 'inc-seed-001',
    title: 'AED Cabinet Alarm Beeping at Junction 8 Entrance',
    category: 'aed_issue',
    severity: 'high',
    status: 'dispatched',
    description:
      'Status LED on the Level 1 Fire Command Centre AED cabinet is flashing amber with periodic chirp. Battery replacement check requested.',
    locationLabel: 'Junction 8 Shopping Centre, Bishan',
    postalCode: '579837',
    lat: 1.3506,
    lng: 103.8485,
    reporterUid: citizenUid,
    reporterName: 'Wei Ming Tan',
    confirmations: [citizenUid],
    assignedUnit: 'CFR-Central-04',
    dispatchNotes: [
      {
        id: 'note-1',
        authorName: 'Officer Rachel Lim',
        message: 'Assigned AED maintenance kit & spare lithium pack; ETA 12 mins.',
        timestamp: now - 1000 * 60 * 18,
      },
    ],
    createdAt: now - 1000 * 60 * 42,
    updatedAt: now - 1000 * 60 * 18,
  });

  await setDoc('alerts', 'alert-seed-001', {
    id: 'alert-seed-001',
    title: 'Heavy Rain & Flash Flood Advisory — Bukit Timah Canal',
    severity: 'warning',
    area: 'Bukit Timah / Dunearn Rd',
    message:
      'Water levels at Bukit Timah Canal are elevated following intense afternoon showers. Avoid low-lying underpasses and watch for fallen branches.',
    publishedBy: 'Officer Rachel Lim',
    publishedAt: now - 1000 * 60 * 25,
    active: true,
  });

  console.log('Seeded SG Safety Next emulators successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
