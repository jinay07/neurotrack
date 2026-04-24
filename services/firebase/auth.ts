import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  PhoneAuthProvider,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ApplicationVerifier,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './init';
import { UserProfile } from '../../types';

// ─── Create blank profile doc in Firestore ───────────────────────────────────
const createBlankProfile = async (
  uid: string,
  email: string,
  parentName: string,
  phone?: string
): Promise<void> => {
  await setDoc(doc(db, 'users', uid), {
    uid,
    email: email || '',
    phone: phone || '',
    parentName: parentName || '',
    parentRole: 'parent',
    childName: '',
    childGender: 'prefer_not_to_say',
    age: 0,
    grade: '',
    primaryConcerns: [],
    city: '',
    preferredLanguage: 'English',
    onboardingComplete: false,
    createdAt: new Date().toISOString(),
  });
};

// ─── Email / Password ─────────────────────────────────────────────────────────
export const signUp = async (
  email: string,
  password: string,
  parentName: string
): Promise<User> => {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await createBlankProfile(user.uid, email, parentName);
  return user;
};

export const signIn = async (email: string, password: string): Promise<User> => {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return user;
};

// ─── Google Sign-In (Web / Expo Go with popup) ───────────────────────────────
export const signInWithGoogle = async (): Promise<User> => {
  const provider = new GoogleAuthProvider();
  provider.addScope('profile');
  provider.addScope('email');
  const result = await signInWithPopup(auth, provider);
  const user = result.user;

  // Create profile if first time
  const snap = await getDoc(doc(db, 'users', user.uid));
  if (!snap.exists()) {
    await createBlankProfile(
      user.uid,
      user.email || '',
      user.displayName || ''
    );
  }
  return user;
};

// ─── Phone OTP ────────────────────────────────────────────────────────────────
export const sendOTP = async (
  phoneNumber: string,
  recaptchaVerifier: ApplicationVerifier
) => {
  return signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
};

// ─── Shared helpers ───────────────────────────────────────────────────────────
export const signOut = async (): Promise<void> => {
  await firebaseSignOut(auth);
};

export const setupAuthListener = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const snap = await getDoc(doc(db, 'users', uid));
  if (snap.exists()) return snap.data() as UserProfile;
  return null;
};
