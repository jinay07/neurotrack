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

export const getAdhdAssessment = async (uid: string, assessmentId: string) => {
  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  const snap = await getDoc(assessmentRef);
  return snap.exists() ? snap.data() : null;
};

export const createAdhdAssessment = async (
  uid: string,
  age: number,
  grade: string,
  informantType: 'parent' | 'teacher' | 'parent+teacher',
  questionnaireType: 'swan',
  childId?: string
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
    informantType,
    ...(childId ? { childId } : {}),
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

// ── Attention Task ───────────────────────────────────────────────────────────

export const startAttentionTask = async (
  uid: string,
  assessmentId: string,
  config: Record<string, any>
) => {
  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  await updateDoc(assessmentRef, {
    'games.attention.status': 'in_progress',
    'games.attention.startedAt': serverTimestamp(),
    'games.attention.configVersion': config.configVersion,
    'games.attention.ageBand': config.ageBand,
    'games.attention.config': config,
    status: 'games_in_progress',
    updatedAt: serverTimestamp(),
  });
};

export const completeAttentionTask = async (
  uid: string,
  assessmentId: string,
  config: Record<string, any>,
  metrics: Record<string, any>,
  trials: Record<string, any>[]
) => {
  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  await updateDoc(assessmentRef, {
    'games.attention.status': 'completed',
    'games.attention.version': 'attention-v1',
    'games.attention.completedAt': serverTimestamp(),
    'games.attention.config': config,
    'games.attention.metrics': metrics,
    'games.attention.trials': trials,
    updatedAt: serverTimestamp(),
  });
};

// ── Working Memory Task ──────────────────────────────────────────────────────

export const startWorkingMemoryTask = async (
  uid: string,
  assessmentId: string,
  config: Record<string, any>
) => {
  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  await updateDoc(assessmentRef, {
    'games.workingMemory.status': 'in_progress',
    'games.workingMemory.startedAt': serverTimestamp(),
    'games.workingMemory.configVersion': config.configVersion,
    'games.workingMemory.ageBand': config.ageBand,
    'games.workingMemory.config': config,
    updatedAt: serverTimestamp(),
  });
};

export const completeWorkingMemoryTask = async (
  uid: string,
  assessmentId: string,
  config: Record<string, any>,
  metrics: Record<string, any>,
  rounds: Record<string, any>[]
) => {
  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  await updateDoc(assessmentRef, {
    'games.workingMemory.status': 'completed',
    'games.workingMemory.version': 'visual-sequence-v1',
    'games.workingMemory.taskType': 'visual_sequence_recall',
    'games.workingMemory.completedAt': serverTimestamp(),
    'games.workingMemory.config': config,
    'games.workingMemory.metrics': metrics,
    'games.workingMemory.rounds': rounds,
    updatedAt: serverTimestamp(),
  });
};

// ── ASD (IASQ) Task ───────────────────────────────────────────────────────────

export const createAsdAssessment = async (
  uid: string,
  childAge: number,
  informantType: 'parent' | 'caregiver',
  childId?: string
) => {
  const colRef = collection(db, 'users', uid, 'assessments');
  
  const baseAssessment = {
    testType: 'ASD_SCREENING',
    assessmentVersion: 'ASD_IASQ_V1',
    status: 'started',
    instrument: 'IASQ',
    childAge,
    informantType,
    ...(childId ? { childId } : {}),
    startedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const initialQuestionnaire = {
    status: 'not_started',
    responses: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const ref = await addDoc(colRef, baseAssessment);
  const assessmentId = ref.id;

  await setDoc(doc(db, 'users', uid, 'assessments', assessmentId, 'informants', informantType), {
    informantType: informantType,
    status: 'started',
    questionnaire: initialQuestionnaire,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return assessmentId;
};

export const updateAsdDevelopmentalHistory = async (
  uid: string,
  assessmentId: string,
  informantType: 'parent' | 'caregiver',
  historyData: any
) => {
  const informantRef = doc(db, 'users', uid, 'assessments', assessmentId, 'informants', informantType);
  await updateDoc(informantRef, {
    developmentalHistory: historyData,
    updatedAt: serverTimestamp(),
  });
};

export const updateAsdFunctioningContext = async (
  uid: string,
  assessmentId: string,
  informantType: 'parent' | 'caregiver',
  functioningData: any
) => {
  const informantRef = doc(db, 'users', uid, 'assessments', assessmentId, 'informants', informantType);
  await updateDoc(informantRef, {
    functioningContext: functioningData,
    updatedAt: serverTimestamp(),
  });
};

export const updateAsdQuestionnaireProgress = async (
  uid: string,
  assessmentId: string,
  informantType: 'parent' | 'caregiver',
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

export const completeAsdQuestionnaire = async (
  uid: string,
  assessmentId: string,
  informantType: 'parent' | 'caregiver',
  responses: Record<number, number>,
  scoring: { rawScore: number; maxScore: number; cutoff: number; screenPositive: boolean }
) => {
  const informantRef = doc(db, 'users', uid, 'assessments', assessmentId, 'informants', informantType);
  await updateDoc(informantRef, {
    'questionnaire.responses': responses,
    'questionnaire.status': 'completed',
    'questionnaire.scoring': scoring,
    updatedAt: serverTimestamp(),
  });

  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);
  await updateDoc(assessmentRef, {
    status: 'completed',
    interpretation: {
      classification: scoring.screenPositive ? 'FURTHER_EVALUATION_RECOMMENDED' : 'SCREENING_THRESHOLD_NOT_MET',
      diagnostic: false
    },
    updatedAt: serverTimestamp(),
  });
};
