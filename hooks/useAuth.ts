import { useEffect, useState, useRef } from 'react';
import { setupAuthListener, getUserProfile } from '../services/firebase/auth';
import { useAppStore } from '../store/useAppStore';
import { useRouter, useSegments } from 'expo-router';

export const useAuth = () => {
  const { user, setUser, setProfile, setIsLoading, reset } = useAppStore();
  const [isInitializing, setIsInitializing] = useState(true);
  const router = useRouter();
  const segments = useSegments();
  const segmentsRef = useRef(segments);

  useEffect(() => {
    segmentsRef.current = segments;
  }, [segments]);

  useEffect(() => {
    const unsubscribe = setupAuthListener(async (firebaseUser) => {
      try {
        if (firebaseUser) {
          setUser(firebaseUser);
          const profile = await getUserProfile(firebaseUser.uid);
          
          const inAuthGroup = segmentsRef.current[0] === '(auth)';
          const isIndex = (segmentsRef.current as string[]).length === 0;

          if (profile) {
            setProfile(profile);
            // Route based on onboarding completion state
            if (!profile.onboardingComplete) {
              if (inAuthGroup && !isIndex) router.replace('/(auth)/onboarding' as any);
            } else {
              if (inAuthGroup && !isIndex) router.replace('/(tabs)/dashboard');
            }
          } else {
            // Brand new user — go to onboarding
            if (inAuthGroup && !isIndex) router.replace('/(auth)/onboarding' as any);
          }
        } else {
          reset();
          const isIndex = (segmentsRef.current as string[]).length === 0;
          if (segmentsRef.current[0] !== '(auth)' && !isIndex) {
            if (router.canDismiss()) {
              router.dismissAll();
            }
            router.replace('/(auth)/login');
          }
        }
      } catch (error) {
        console.error('Auth state change error:', error);
        const isIndex = (segmentsRef.current as string[]).length === 0;
        if (!isIndex) {
          router.replace('/(auth)/login');
        }
      } finally {
        setIsInitializing(false);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  return { user, isInitializing };
};
