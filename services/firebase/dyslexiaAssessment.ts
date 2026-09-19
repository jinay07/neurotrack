import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, addDoc, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from './init';

export const getLatestDyslexiaSession = async (uid: string) => {
  const colRef = collection(db, 'users', uid, 'assessments');
  const q = query(
    colRef,
    where('assessmentType', '==', 'DYSLEXIA')
  );
  
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;

  // Sort in memory to avoid requiring a Firebase composite index for (assessmentType + createdAt)
  const sortedDocs = snapshot.docs.sort((a, b) => {
    const timeA = a.data().createdAt?.toMillis?.() || 0;
    const timeB = b.data().createdAt?.toMillis?.() || 0;
    return timeB - timeA; // descending
  });

  // Take the most recent 10 to merge
  const recentDocs = sortedDocs.slice(0, 10);

  const mergedTasks: Record<string, any> = {};
  const docsToMerge = recentDocs.reverse(); // merge oldest to newest so newest wins
  for (const doc of docsToMerge) {
    const data = doc.data();
    if (data.tasks) {
      Object.assign(mergedTasks, data.tasks);
    }
  }

  return {
    tasks: mergedTasks,
    lastUpdatedAt: snapshot.docs[0].data().updatedAt
  };
};

export const saveDyslexiaTaskResult = async (
  uid: string,
  assessmentId: string | null,
  taskName: string,
  taskResult: any
): Promise<string> => {
  let activeAssessmentId = assessmentId;
  const colRef = collection(db, 'users', uid, 'assessments');

  if (!activeAssessmentId) {
    // Create new assessment document if it doesn't exist
    const ref = await addDoc(colRef, {
      assessmentType: 'DYSLEXIA',
      assessmentVersion: 'dyslexia-v1',
      status: 'in_progress',
      tasks: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    activeAssessmentId = ref.id;
  }

  // Update the specific task
  const assessmentRef = doc(db, 'users', uid, 'assessments', activeAssessmentId);
  await updateDoc(assessmentRef, {
    [`tasks.${taskName}`]: {
      ...taskResult,
      completedAt: serverTimestamp(),
    },
    updatedAt: serverTimestamp(),
  });

  return activeAssessmentId;
};
