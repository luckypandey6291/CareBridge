import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD6YLm8CpsFZZr9Y771MH_N3Ql-50dYw6I',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'carebridge-ai-2be75.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'carebridge-ai-2be75',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'carebridge-ai-2be75.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '657189963843',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:657189963843:web:b1e98bd07d04d6e61cecf6',
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export default app;
