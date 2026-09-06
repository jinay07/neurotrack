import { collection, addDoc, serverTimestamp, setDoc, doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from './init';

export interface AssessmentMetadata {
  assessmentType: 'ADHD';
  assessmentVersion: 'adhd-v1';
  childAge: number;
  childGrade: string;
  informantType: 'parent' | 'teacher' | 'parent+teacher';
  status: 'started' | 'questionnaire_in_progress' | 'questionnaire_completed' | 'games_in_progress' | 'completed' | 'abandoned';
  games: {
    attention: { status: 'not_started' | 'in_progress' | 'completed' };
    workingMemory: { status: 'not_started' | 'in_progress' | 'completed' };
  };
  result: { status: 'not_available' | 'available' };
  createdAt: any;
  updatedAt: any;
}

export const createAdhdAssessment = async (
  uid: string,
  age: number,
  grade: string,
  informantType: 'parent' | 'teacher' | 'parent+teacher',
  questionnaireType: 'swan'
): Promise<string> => {
  const colRef = collection(db, 'users', uid, 'assessments');
  
  const baseAssessment: Omit<AssessmentMetadata, 'informantType'> = {
    assessmentType: 'ADHD',
    assessmentVersion: 'adhd-v1',
    childAge: age,
    childGrade: grade,
    status: 'started',
    games: {
      attention: { status: 'not_started' },
      workingMemory: { status: 'not_started' },
    },
    result: { status: 'not_available' },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const initialQuestionnaire = {
    type: questionnaireType,
    version: 'sickkids-parent-teacher-2024-10-01',
    status: 'not_started',
    responses: {},
    scoring: null
  };

  // Create the main assessment doc
  const ref = await addDoc(colRef, {
    ...baseAssessment,
    informantType
  });
  const assessmentId = ref.id;

  // Create subcollections for informants
  if (informantType === 'parent' || informantType === 'parent+teacher') {
    await setDoc(doc(db, 'users', uid, 'assessments', assessmentId, 'informants', 'parent'), {
      informantType: 'parent',
      status: 'started',
      questionnaire: initialQuestionnaire,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }

  if (informantType === 'teacher' || informantType === 'parent+teacher') {
    await setDoc(doc(db, 'users', uid, 'assessments', assessmentId, 'informants', 'teacher'), {
      informantType: 'teacher',
      status: 'started',
      questionnaire: initialQuestionnaire,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }

  return assessmentId;
};

export const updateQuestionnaireProgress = async (
  uid: string,
  assessmentId: string,
  informantType: 'parent' | 'teacher',
  responses: Record<number, number>
) => {
  const informantRef = doc(db, 'users', uid, 'assessments', assessmentId, 'informants', informantType);
  await updateDoc(informantRef, {
    'questionnaire.responses': responses,
    'questionnaire.status': 'in_progress',
    updatedAt: serverTimestamp(),
  });

  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  const snap = await getDoc(assessmentRef);
  if (snap.exists()) {
    const data = snap.data();
    if (data.status === 'started') {
      await updateDoc(assessmentRef, {
        status: 'questionnaire_in_progress',
        updatedAt: serverTimestamp(),
      });
    }
  }
};

export const completeQuestionnaire = async (
  uid: string,
  assessmentId: string,
  informantType: 'parent' | 'teacher',
  responses: Record<number, number>,
  scoring: { inattentionAverage: number; hyperactivityImpulsivityAverage: number; combinedAverage: number }
) => {
  const informantRef = doc(db, 'users', uid, 'assessments', assessmentId, 'informants', informantType);
  await updateDoc(informantRef, {
    'questionnaire.responses': responses,
    'questionnaire.status': 'completed',
    'questionnaire.scoring': scoring,
    updatedAt: serverTimestamp(),
  });
};

export const checkAndUpdateMainAssessmentStatus = async (
  uid: string,
  assessmentId: string
) => {
  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  const snap = await getDoc(assessmentRef);
  if (!snap.exists()) return;
  const data = snap.data();

  if (data.informantType === 'parent+teacher') {
    const parentRef = doc(db, 'users', uid, 'assessments', assessmentId, 'informants', 'parent');
    const teacherRef = doc(db, 'users', uid, 'assessments', assessmentId, 'informants', 'teacher');
    const parentSnap = await getDoc(parentRef);
    const teacherSnap = await getDoc(teacherRef);
    
    if (
      parentSnap.exists() && parentSnap.data().questionnaire?.status === 'completed' &&
      teacherSnap.exists() && teacherSnap.data().questionnaire?.status === 'completed'
    ) {
      await updateDoc(assessmentRef, {
        status: 'questionnaire_completed',
        updatedAt: serverTimestamp(),
      });
    }
  } else {
    await updateDoc(assessmentRef, {
      status: 'questionnaire_completed',
      updatedAt: serverTimestamp(),
    });
  }
};
