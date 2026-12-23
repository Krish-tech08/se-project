// Entry point for Firebase Cloud Functions.
import { onRequest } from 'firebase-functions/v2/https';
import app from './app.js';

export const api = onRequest({ region: 'asia-south1', maxInstances: 5 }, app);
