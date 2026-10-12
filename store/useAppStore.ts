import { create } from 'zustand';
import { User } from 'firebase/auth';
import { UserProfile, TestResult, ExerciseLog } from '../types';

export const HEXAGON_DAYS = new Set([2, 5, 7, 10, 12, 14, 17, 19, 21, 24, 26, 28]);

export function calculateStreakAndPoints(logs: ExerciseLog[]) {
  if (!logs || logs.length === 0) return { streak: 0, points: 0, maxStreak: 0 };

  const uniqueDates = Array.from(new Set(logs.map(l => new Date(l.completedAt).toDateString())))
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());

  let streak = 0;
  let points = 0;
  let maxStreak = 0;

  let lastDate: Date | null = null;

  for (const dateStr of uniqueDates) {
    const currentDate = new Date(dateStr);
    currentDate.setHours(0, 0, 0, 0);

    if (!lastDate) {
      streak = 1;
    } else {
      const diffTime = currentDate.getTime() - lastDate.getTime();
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        streak++;
      } else if (diffDays > 1) {
        streak = 1;
      }
    }

    if (HEXAGON_DAYS.has(streak)) {
      points += streak;
    }
    if (streak > maxStreak) {
      maxStreak = streak;
    }

    lastDate = currentDate;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let currentActiveStreak = 0;
  
  if (lastDate) {
    const diffTime = today.getTime() - lastDate.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 1) {
      currentActiveStreak = streak;
    }
  }

  return { streak: currentActiveStreak, points, maxStreak };
}

export function formatGradeDisplay(grade?: string, age?: number): string {
  if (typeof age === 'number' && age > 0 && age <= 5) {
    return 'Kindergarten / Grade 1';
  }
  if (!grade) {
    return 'Grade unknown';
  }
  const lower = grade.toLowerCase();
  if (lower.includes('kindergarten') || lower === 'kg' || lower.includes('pre-k')) {
    return 'Kindergarten / Grade 1';
  }
  if (/^\d+$/.test(grade)) {
    if (grade === '1' && typeof age === 'number' && age <= 5) {
      return 'Kindergarten / Grade 1';
    }
    return `Grade ${grade}`;
  }
  return grade;
}

interface AppState {
  // Auth
  user: User | null;
  setUser: (user: User | null) => void;

  // Profile
  profile: UserProfile | null;
  setProfile: (profile: UserProfile | null) => void;

  // Active child context
  currentChildId: string | null;
  setCurrentChildId: (id: string | null) => void;

  // Signup date
  signupDate: Date | null;
  setSignupDate: (date: Date | null) => void;

  // Shared analytics date
  selectedInsightsDate: Date | null;
  setSelectedInsightsDate: (date: Date) => void;

  // Tests
  recentTests: TestResult[];
  setRecentTests: (tests: TestResult[]) => void;
  addTestResult: (test: TestResult) => void;

  // Latest result (for result screen)
  latestResult: TestResult | null;
  setLatestResult: (result: TestResult | null) => void;

  // Exercises
  exerciseLogs: ExerciseLog[];
  setExerciseLogs: (logs: ExerciseLog[]) => void;
  addExerciseLog: (log: ExerciseLog) => void;

  // Dashboard
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;

  // Reset on logout
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),

  profile: null,
  setProfile: (profile) => set({ profile }),

  currentChildId: null,
  setCurrentChildId: (id) => set({ currentChildId: id }),

  signupDate: null,
  setSignupDate: (date) => set({ signupDate: date }),

  selectedInsightsDate: null,
  setSelectedInsightsDate: (date) => set({ selectedInsightsDate: date }),

  recentTests: [],
  setRecentTests: (tests) => set({ recentTests: tests }),
  addTestResult: (test) =>
    set((state) => ({ recentTests: [test, ...state.recentTests] })),

  latestResult: null,
  setLatestResult: (result) => set({ latestResult: result }),

  exerciseLogs: [],
  setExerciseLogs: (logs) => set({ exerciseLogs: logs }),
  addExerciseLog: (log) =>
    set((state) => ({ exerciseLogs: [log, ...state.exerciseLogs] })),

  isLoading: true,
  setIsLoading: (loading) => set({ isLoading: loading }),

  reset: () =>
    set({
      user: null,
      profile: null,
      currentChildId: null,
      signupDate: null,
      selectedInsightsDate: null,
      recentTests: [],
      latestResult: null,
      exerciseLogs: [],
      isLoading: false,
    }),
}));
