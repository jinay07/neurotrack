// @ts-ignore
import { doc, setDoc, getDoc, collection, addDoc, query, orderBy, getDocs, updateDoc, serverTimestamp, limit } from 'firebase/firestore';
// @ts-ignore
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { db, storage } from './init';
import { TestResult, UserProfile, ExerciseLog } from '../../types';

// --- Profile ---
export const saveProfile = async (uid: string, profile: Partial<UserProfile>): Promise<void> => {
  // Use setDoc with merge:true so it works for both create AND update
  await setDoc(doc(db, 'users', uid), { ...profile }, { merge: true });
};

export const getProfile = async (uid: string): Promise<UserProfile | null> => {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
};

// --- Storage ---
export const uploadHandwritingImage = async (uid: string, base64Str: string): Promise<string> => {
  const fileRef = ref(storage, `users/${uid}/handwriting/${Date.now()}.jpg`);
  await uploadString(fileRef, base64Str, 'base64', { contentType: 'image/jpeg' });
  return await getDownloadURL(fileRef);
};

// --- Test Results ---
export const saveTestResult = async (uid: string, result: TestResult): Promise<string> => {
  const colRef = collection(db, 'users', uid, 'tests');
  const ref = await addDoc(colRef, {
    ...result,
    createdAt: serverTimestamp(),
  });
  return ref.id;
};

export const getTestHistory = async (uid: string): Promise<TestResult[]> => {
  const q = query(
    collection(db, 'users', uid, 'tests'),
    orderBy('date', 'desc'),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d: any) => d.data() as TestResult);
};

export const getRecentTests = async (uid: string, count = 5): Promise<TestResult[]> => {
  const q = query(
    collection(db, 'users', uid, 'tests'),
    orderBy('date', 'desc'),
    limit(count)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d: any) => d.data() as TestResult);
};

export const getTestsByDisorder = async (uid: string, disorder: string): Promise<TestResult[]> => {
  const all = await getTestHistory(uid);
  return all.filter((t) => t.disorder === disorder);
};

// --- Exercise Logs ---
export const saveExerciseCompletion = async (
  uid: string,
  exerciseId: string,
  disorder: string,
  childId?: string
): Promise<void> => {
  const colRef = collection(db, 'users', uid, 'exercises');
  await addDoc(colRef, {
    exerciseId,
    disorder,
    childId: childId || null,
    completedAt: new Date().toISOString(),
  });
};

export const getExerciseLogs = async (uid: string): Promise<ExerciseLog[]> => {
  const q = query(
    collection(db, 'users', uid, 'exercises'),
    orderBy('completedAt', 'desc'),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d: any) => d.data() as ExerciseLog);
};

// --- Dashboard Summary ---
export const getDashboardData = async (uid: string) => {
  const [profile, recentTests, exerciseLogs] = await Promise.all([
    getProfile(uid),
    getRecentTests(uid, 10),
    getExerciseLogs(uid),
  ]);

  const today = new Date().toDateString();
  const todayLogs = exerciseLogs.filter(
    (l: ExerciseLog) => new Date(l.completedAt).toDateString() === today
  );

  return { profile, recentTests, exerciseLogs, todayLogs };
};
