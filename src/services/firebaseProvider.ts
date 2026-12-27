import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getFirebaseServices } from '@/lib/firebase';
import type { DataProvider } from '@/services/mockProvider';
import type {
  AedUnit,
  SafetyAlert,
  SafetyIncident,
  UserProfile,
} from '@/types/models';

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 10)}`;
}

async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const { db } = getFirebaseServices();
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export const firebaseProvider: DataProvider = {
  mode: 'firebase',

  async getCurrentUser() {
    const { auth } = getFirebaseServices();
    const fbUser: User | null =
      auth.currentUser ??
      (await new Promise<User | null>((resolve) => {
        const unsub = onAuthStateChanged(auth, (u) => {
          unsub();
          resolve(u);
        });
      }));
    if (!fbUser) return null;
    return fetchUserProfile(fbUser.uid);
  },

  async signIn(email, password) {
    const { auth } = getFirebaseServices();
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await fetchUserProfile(cred.user.uid);
    if (!profile) {
      throw new Error('User profile missing in Firestore.');
    }
    return profile;
  },

  async register({ email, password, displayName, role, district }) {
    const { auth, db } = getFirebaseServices();
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: displayName.trim() });

    const profile: UserProfile = {
      uid: cred.user.uid,
      email: email.trim().toLowerCase(),
      displayName: displayName.trim(),
      role,
      district: district.trim() || 'Central Singapore',
      certificationLevel: role === 'responder' ? 'Community First Responder' : undefined,
      createdAt: Date.now(),
    };

    await setDoc(doc(db, 'users', profile.uid), profile);
    return profile;
  },

  async signOut() {
    const { auth } = getFirebaseServices();
    await firebaseSignOut(auth);
  },

  async listIncidents() {
    const { db } = getFirebaseServices();
    const q = query(collection(db, 'incidents'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as SafetyIncident), id: d.id }));
  },

  async createIncident(input) {
    const { db } = getFirebaseServices();
    const now = Date.now();
    const id = newId('inc');
    const created: SafetyIncident = {
      id,
      ...input,
      status: 'open',
      confirmations: [input.reporterUid],
      dispatchNotes: [],
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, 'incidents', id), created);
    return created;
  },

  async confirmIncident(incidentId, uid) {
    const { db } = getFirebaseServices();
    const ref = doc(db, 'incidents', incidentId);
    await updateDoc(ref, {
      confirmations: arrayUnion(uid),
      updatedAt: Date.now(),
    });
    const updated = await getDoc(ref);
    if (!updated.exists()) throw new Error('Incident not found.');
    return updated.data() as SafetyIncident;
  },

  async updateIncidentDispatch(incidentId, input) {
    const { db } = getFirebaseServices();
    const ref = doc(db, 'incidents', incidentId);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Incident not found.');

    const existing = snap.data() as SafetyIncident;
    const now = Date.now();
    const nextNotes = input.noteMessage.trim()
      ? [
          ...(existing.dispatchNotes ?? []),
          {
            id: newId('dn'),
            authorName: input.authorName,
            message: input.noteMessage.trim(),
            timestamp: now,
          },
        ]
      : existing.dispatchNotes ?? [];

    const patch: Partial<SafetyIncident> = {
      status: input.status,
      dispatchNotes: nextNotes,
      updatedAt: now,
    };
    if (input.assignedUnit?.trim()) {
      patch.assignedUnit = input.assignedUnit.trim();
    }

    await updateDoc(ref, patch);
    return { ...existing, ...patch };
  },

  async listAedOverrides() {
    const { db } = getFirebaseServices();
    const snap = await getDocs(collection(db, 'aed_units'));
    return snap.docs.map((d) => ({ ...(d.data() as AedUnit), id: d.id }));
  },

  async updateAedInspection(aedUnit, input) {
    const { db } = getFirebaseServices();
    const updated: AedUnit = {
      ...aedUnit,
      status: input.status,
      batteryExpiry: input.batteryExpiry,
      padExpiry: input.padExpiry,
      notes: input.notes?.trim() || undefined,
      lastInspectedAt: Date.now(),
      lastInspectedBy: input.inspectorName,
    };
    await setDoc(doc(db, 'aed_units', aedUnit.id), updated);
    return updated;
  },

  async listAlerts() {
    const { db } = getFirebaseServices();
    const q = query(collection(db, 'alerts'), orderBy('publishedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as SafetyAlert), id: d.id }));
  },

  async createAlert(input) {
    const { db } = getFirebaseServices();
    const id = newId('alert');
    const created: SafetyAlert = {
      id,
      ...input,
      publishedAt: Date.now(),
      active: true,
    };
    await setDoc(doc(db, 'alerts', id), created);
    return created;
  },

  async toggleAlertActive(alertId, active) {
    const { db } = getFirebaseServices();
    const ref = doc(db, 'alerts', alertId);
    await updateDoc(ref, { active });
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Safety alert not found.');
    return snap.data() as SafetyAlert;
  },
};
