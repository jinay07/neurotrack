import { initializeApp, getApps, getApp } from 'firebase/app';
// @ts-ignore - TS doesn't resolve firebase/auth react-native exports properly in basic configs
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
// @ts-ignore
import { getFirestore, initializeFirestore } from 'firebase/firestore';
// @ts-ignore
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebaseConfig from '../../firebase.config';

let app: any;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

let auth: any;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} catch (error: any) {
  if (error.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    throw error;
  }
}

let db: any;
try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
  });
} catch (error: any) {
  db = getFirestore(app);
}

export { auth, db };
export const storage = getStorage(app);
export default app;
