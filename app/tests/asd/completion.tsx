import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../../store/useAppStore';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../services/firebase/init';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { StatusBar } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { AsdIasqResult } from '../../../types';
import { saveTestResult } from '../../../services/firebase/firestore';

export default function ASDCompletionScreen() {
  const router = useRouter();
  const { user, currentChildId, setLatestResult, addTestResult } = useAppStore();
  const { assessmentId, informant } = useLocalSearchParams<{ assessmentId: string, informant: string }>();

  useEffect(() => {
    if (!user || !assessmentId) return;

    let isMounted = true;
    const finalize = async () => {
      try {
        const assessmentRef = doc(db, 'users', user.uid, 'assessments', assessmentId);
        const assessmentSnap = await getDoc(assessmentRef);

        const informantRef = doc(db, 'users', user.uid, 'assessments', assessmentId, 'informants', informant);
        const informantSnap = await getDoc(informantRef);

        if (!assessmentSnap.exists() || !informantSnap.exists()) return;

        const aData = assessmentSnap.data();
        const iData = informantSnap.data();

        const scoring = iData.questionnaire?.scoring;
        if (!scoring) return;

        const interpretation = aData.interpretation;
        const assignedChildId = aData.childId || currentChildId || undefined;

        // Build the AsdIasqResult matching types/index.ts
        const finalResult: AsdIasqResult = {
          disorder: 'asd',
          testType: 'ASD_SCREENING',
          instrument: aData.instrument,
          score: scoring.rawScore,
          maxScore: scoring.maxScore,
          cutoff: scoring.cutoff,
          screenPositive: scoring.screenPositive,
          classification: interpretation.classification,
          answers: iData.questionnaire?.responses || {},
          informant: informant,
          developmentalHistory: iData.developmentalHistory,
          functioningContext: iData.functioningContext,
          date: new Date().toISOString(),
          childId: assignedChildId,
        };

        if (user?.uid) {
          const resultToSave = Object.fromEntries(
            Object.entries(finalResult as any).filter(([, v]) => v !== undefined)
          ) as any;
          await saveTestResult(user.uid, resultToSave);
          addTestResult(finalResult);
        }

        if (isMounted) {
          setLatestResult(finalResult);
          setTimeout(() => {
            if (isMounted) {
              router.replace('/results/asd' as any);
            }
          }, 2000);
        }
      } catch (error) {
        console.error('Failed to finalize ASD screening:', error);
      }
    };

    finalize();
    return () => { isMounted = false; };
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <Animated.View entering={FadeInDown.duration(600).springify()} style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="checkmark-done" size={64} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>Screening Completed</Text>
        <Text style={styles.subtitle}>
          Your responses have been successfully saved. Generating your report...
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#196450',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '500',
  },
});
