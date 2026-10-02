import { initializeApp, getApps, getApp } from 'firebase/app';
// @ts-ignore - TS doesn't resolve firebase/auth react-native exports properly in basic configs
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
// @ts-ignore
import { getFirestore } from 'firebase/firestore';
// @ts-ignore
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import firebaseConfig from '../../firebase.config';

let app;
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

export { auth };
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
