import { create } from 'zustand';
import { User } from 'firebase/auth';
import { UserProfile, TestResult, ExerciseLog } from '../types';

interface AppState {
  // Auth
  user: User | null;
  setUser: (user: User | null) => void;

  // Profile
  profile: UserProfile | null;
  setProfile: (profile: UserProfile | null) => void;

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
      signupDate: null,
      selectedInsightsDate: null,
      recentTests: [],
      latestResult: null,
      exerciseLogs: [],
      isLoading: false,
    }),
}));
