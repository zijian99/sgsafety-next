import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let emulatorsConnected = false;

export function getFirebaseServices(): { app: FirebaseApp; auth: Auth; db: Firestore } {
  if (cachedApp && cachedAuth && cachedDb) {
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  }

  const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || (useEmulator ? 'demo-sgsafety-key' : ''),
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'demo-sgsafety-next.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-sgsafety-next',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'demo-sgsafety-next.appspot.com',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '000000000000',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:000000000000:web:sgsafety',
  };

  cachedApp = getApps()[0] ?? initializeApp(config);
  cachedAuth = getAuth(cachedApp);
  cachedDb = getFirestore(cachedApp);

  if (useEmulator && !emulatorsConnected) {
    connectAuthEmulator(cachedAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(cachedDb, '127.0.0.1', 8080);
    emulatorsConnected = true;
  }

  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}
