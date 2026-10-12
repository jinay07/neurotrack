// TypeScript types and interfaces for NeuroTrack

export type Disorder = 'dysgraphia' | 'dyslexia' | 'asd' | 'adhd';
export type RiskLevel = 'Low' | 'Medium' | 'High';

export type ParentRole = 'parent' | 'teacher' | 'therapist' | 'caregiver' | 'other';
export type ChildGender = 'boy' | 'girl' | 'prefer_not_to_say';
export type PrimaryConcern = 'dyslexia' | 'dysgraphia' | 'autism' | 'adhd' | 'unsure';
export type AppLanguage = 'English' | 'Hindi' | 'Tamil' | 'Telugu' | 'Kannada' | 'Malayalam' | 'Gujarati' | 'Bengali' | 'Marathi' | 'Other';

export interface ChildProfile {
  id: string;
  name: string;
  gender?: ChildGender;
  age?: number;
  grade?: string;
  primaryConcerns?: PrimaryConcern[];
}

export interface UserProfile {
  uid: string;
  name?: string; // Replace parentName if we pivot the terminology or just use as generic name
  parentName?: string;
  parentRole?: ParentRole;
  email: string;
  phone?: string;
  // Children info
  children?: ChildProfile[];
  
  // Legacy fields (optional, for backwards compatibility)
  childName?: string;
  childGender?: ChildGender;
  age?: number;
  grade?: string;
  primaryConcerns?: PrimaryConcern[];
  
  // Onboarding extras
  city?: string;
  preferredLanguage?: AppLanguage;
  otherLanguageDesc?: string;
  otherRoleDesc?: string;
  // Meta
  onboardingComplete: boolean;
  createdAt: string;
}

export interface DysgraphiaResult {
  disorder: 'dysgraphia';
  riskLevel?: RiskLevel;
  score: number;
  screenPositive?: boolean;
  probability?: number;
  letterConsistency?: number;
  wordSpacing?: number;
  lineAlignment?: number;
  issues: string[];
  method: 'canvas' | 'upload';
  aiExplanation?: string;
  date: string;
  rawPrediction?: string;
  rawProbability?: string;
  imageUrl?: string;
  localImageBase64?: string;
  childId?: string;
}

export interface DyslexiaResult {
  disorder: 'dyslexia';
  riskLevel: RiskLevel;
  score: number;
  readingAccuracy: number;
  spellingScore: number;
  wordsSkipped: number;
  spellingMistakes: number;
  errorAnalysis: string[];
  aiExplanation?: string;
  transcription?: string;
  expectedText?: string;
  date: string;
  childId?: string;
}

export interface ASDResult {
  disorder: 'asd';
  riskLevel: RiskLevel;
  score: number;
  answers: number[];
  behavioralSummary: string[];
  aiExplanation?: string;
  date: string;
  childId?: string;
}

export interface AsdIasqResult {
  disorder: 'asd';
  testType: 'ASD_SCREENING';
  instrument: {
    id: 'IASQ';
    name: 'Indian Autism Screening Questionnaire';
    version: 'IASQ_2021';
    assessmentVersion: 'ASD_IASQ_V1';
    source: 'Chakraborty et al., 2021';
    license: 'CC0';
  };
  score: number; // rawScore
  maxScore: number;
  cutoff: number;
  screenPositive: boolean;
  classification: 'FURTHER_EVALUATION_RECOMMENDED' | 'SCREENING_THRESHOLD_NOT_MET';
  answers: Record<number, number>; // Storing responses (questionId -> 1 | 0)
  date: string; // completedAt
  riskLevel?: RiskLevel;
  informant?: string;
  developmentalHistory?: any;
  functioningContext?: any;
  aiExplanation?: string;
  childId?: string;
}

export interface ADHDResult {
  disorder: 'adhd';
  riskLevel: RiskLevel;
  score: number;
  avgReactionTime: number;
  missedTaps: number;
  memoryAccuracy: number;
  focusInsights: string[];
  aiExplanation?: string;
  date: string;
  childId?: string;
}

export type TestResult = (DysgraphiaResult | DyslexiaResult | ASDResult | AsdIasqResult | ADHDResult) & { childId?: string };

export interface Exercise {
  id: string;
  disorder: Disorder;
  title: string;
  description: string;
  duration: string;
  icon: string;
  steps: string[];
  tip: string;
}

export interface ExerciseLog {
  exerciseId: string;
  disorder: Disorder;
  completedAt: string;
  childId?: string;
}

export interface DashboardData {
  profile: UserProfile | null;
  recentTests: TestResult[];
  exerciseLogs: ExerciseLog[];
  streakDays: number;
  lastTestDate: string | null;
}
