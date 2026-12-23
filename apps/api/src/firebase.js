import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Locally the emulator variables are set by the Firebase CLI, and on Cloud
// Functions the credentials are automatic. Any other host (Render, Railway...)
// passes the service account JSON in FIREBASE_SERVICE_ACCOUNT.
if (!getApps().length) {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  initializeApp(json ? { credential: cert(JSON.parse(json)) } : undefined);
}

export const auth = getAuth();
export const db = getFirestore();

export const users = db.collection('users');
export const doctors = db.collection('doctors');
export const appointments = db.collection('appointments');
export const payments = db.collection('payments');
export const slotsOf = (doctorId) => doctors.doc(doctorId).collection('slots');
