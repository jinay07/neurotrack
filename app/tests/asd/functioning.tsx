import { useEffect, useRef, useState } from 'react';
import { Platform, 
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Animated,
 } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../services/firebase/init';
import { updateAsdFunctioningContext } from '../../../services/firebase/assessment';

const TOTAL = 6;
const GREEN = '#196450';

const QUESTIONS = [
  {
    id: 'q1',
    key: 'everydayActivitiesSupport',
    text: 'How much support does your child need with everyday activities appropriate for their age, such as getting ready, eating, organising belongings, or personal care?',
    options: ['None', 'A little', 'Moderate support', 'A lot of support', 'Not sure']
  },
  {
    id: 'q2',
    key: 'schoolLearningImpact',
    text: 'How much do your child’s current difficulties affect learning, schoolwork, or participation in class?',
    options: ['Not at all', 'A little', 'Moderately', 'A lot', 'Not applicable', 'Not sure']
  },
  {
    id: 'q3',
    key: 'familyCommunityImpact',
    text: 'How much do your child’s current difficulties affect participation in family activities, outings, or community activities?',
    options: ['Not at all', 'A little', 'Moderately', 'A lot', 'Not sure']
  },
  {
    id: 'q4',
    key: 'regulationSupportNeeded',
    text: 'When your child becomes upset, overwhelmed, or frustrated, how much support do they usually need to return to their usual activities?',
    options: ['None', 'A little', 'Moderate support', 'A lot of support', 'Not sure']
  },
  {
    id: 'q5',
    key: 'supervisionSupportNeeded',
    text: 'Compared with other children of a similar age, how much additional supervision or support does your child need to manage everyday activities safely?',
    options: ['None', 'A little', 'Moderate support', 'A lot of support', 'Not sure']
  },
  {
    id: 'q6',
    key: 'overallFunctionalImpact',
    text: 'Overall, how much do your child’s current difficulties affect their independence and everyday functioning?',
    options: ['Not at all', 'A little', 'Moderately', 'A lot', 'Not sure']
  }
];

function useOptionScaleAnims() {
  return useRef(Array(6).fill(0).map(() => new Animated.Value(1))).current;
}

export default function FunctioningScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const { assessmentId, informant } = useLocalSearchParams<{
    assessmentId: string;
    informant: 'parent' | 'caregiver';
  }>();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1 / TOTAL)).current;
  const cardScaleAnim = useRef(new Animated.Value(1)).current;

  const optionAnims = useRef(Array(6).fill(0).map(() => new Animated.Value(0))).current;
  const optionScales = useOptionScaleAnims();

  const animateIn = (fromRight = true) => {
    const dir = fromRight ? 48 : -48;
    slideAnim.setValue(dir);
    fadeAnim.setValue(0);
    cardScaleAnim.setValue(0.94);
    optionAnims.forEach((a) => a.setValue(dir * 0.5));

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 160, friction: 12, useNativeDriver: true }),
      Animated.spring(cardScaleAnim, { toValue: 1, tension: 100, friction: 8, useNativeDriver: true }),
      Animated.stagger(
        25,
        optionAnims.map((a) =>
          Animated.spring(a, { toValue: 0, tension: 130, friction: 10, useNativeDriver: true })
        )
      ),
    ]).start();
  };

  const animateProgress = (idx: number) => {
    Animated.spring(progressAnim, {
      toValue: (idx + 1) / TOTAL,
      tension: 80,
      friction: 10,
      useNativeDriver: false,
    }).start();
  };

  const bounceTap = (scaleAnim: Animated.Value) => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.94, tension: 300, friction: 10, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    if (!user || !assessmentId || !informant) return;
    (async () => {
      try {
        const iSnap = await getDoc(
          doc(db, 'users', user.uid, 'assessments', assessmentId, 'informants', informant)
        );
        if (iSnap.exists() && iSnap.data().functioningContext) {
          const saved = iSnap.data().functioningContext;
          // Re-map keys back to current items
          const mapped: Record<string, string> = {};
          QUESTIONS.forEach(q => {
            if (saved[q.key]) mapped[q.id] = saved[q.key];
          });
          setResponses(mapped);
          
          let first = 0;
          for (let i = 0; i < QUESTIONS.length; i++) {
            if (!mapped[QUESTIONS[i].id]) { first = i; break; }
            first = QUESTIONS.length - 1;
          }
          setCurrentIndex(first);
          animateProgress(first);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
        animateIn(true);
      }
    })();
  }, []);

  const navigateTo = async (newIdx: number) => {
    const forward = newIdx > currentIndex;
    await new Promise<void>((resolve) => {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: forward ? -32 : 32, duration: 120, useNativeDriver: true }),
      ]).start(() => resolve());
    });
    setCurrentIndex(newIdx);
    animateProgress(newIdx);
    animateIn(forward);
  };

  const currentItem = QUESTIONS[currentIndex];

  const handleSelect = (val: string, scaleAnim: Animated.Value) => {
    bounceTap(scaleAnim);
    setResponses((p) => ({ ...p, [currentItem.id]: val }));
  };

  const isCurrentAnswered = () => {
    const val = responses[currentItem.id];
    return val !== undefined && val !== null && val !== '';
  };

  const handleBack = () => {
    if (currentIndex > 0) navigateTo(currentIndex - 1);
    else router.back();
  };

  const handleNext = async () => {
    if (!isCurrentAnswered()) return;
    if (currentIndex < TOTAL - 1) {
      await navigateTo(currentIndex + 1);
    } else {
      await handleFinish();
    }
  };

  const handleFinish = async () => {
    if (!user || !assessmentId || !informant) return;
    setIsSaving(true);
    try {
      const functioningData: Record<string, string> = {};
      QUESTIONS.forEach(q => {
        functioningData[q.key] = responses[q.id];
      });

      await updateAsdFunctioningContext(user.uid, assessmentId, informant, functioningData);
      router.push({ pathname: '/tests/asd/completion', params: { assessmentId, informant } } as any);
      setIsSaving(false);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save.');
      setIsSaving(false);
    }
  };

  if (isLoading || !currentItem) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={handleBack} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>Daily Functioning</Text>
          <View style={styles.navSpacer} />
        </View>

        {/* Animated progress bar */}
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>

        {/* Counter row */}
        <View style={styles.counterRow}>
          <Text style={styles.counterSub}>Question {currentIndex + 1} of {TOTAL}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }} showsVerticalScrollIndicator={true}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateX: slideAnim }, { scale: cardScaleAnim }] }}>
          <View style={styles.questionCard}>
            <Text style={styles.questionSentence}>{currentItem.text}</Text>
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim }}>
          {currentItem.options.map((option, idx) => {
            const isSelected = responses[currentItem.id] === option;
            const scaleAnim = optionScales[idx];

            return (
              <Animated.View key={option} style={{ marginBottom: 10, transform: [{ translateX: optionAnims[idx] }, { scale: scaleAnim }] }}>
                <TouchableOpacity
                  style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                  onPress={() => handleSelect(option, scaleAnim)}
                  activeOpacity={0.85}
                >
                  <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                  <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{option}</Text>
                </TouchableOpacity>
              </Animated.View>
            );
          })}
        </Animated.View>
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || 24 }]}>
        {!isCurrentAnswered() && (
          <Text style={styles.footerHint}>Select an option to continue</Text>
        )}
        <View style={styles.cardShadow}>
          <TouchableOpacity
            style={[styles.ctaButton, (!isCurrentAnswered() || isSaving) && styles.ctaButtonDisabled]}
            disabled={!isCurrentAnswered() || isSaving}
            onPress={handleNext}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Text style={styles.ctaButtonText}>
                  {currentIndex === TOTAL - 1 ? 'Finish' : 'Next Question'}
                </Text>
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  progressTrack: { height: 4, backgroundColor: '#E5E7EB', width: '100%' },
  progressFill: { height: '100%', backgroundColor: GREEN },

  counterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, paddingHorizontal: 20 },
  counterSub: { fontSize: 13, color: '#6B7280', fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },

  questionCard: { backgroundColor: '#F0F9F6', padding: 24, borderRadius: 20, marginBottom: 32, borderWidth: 1, borderColor: '#E8F5E9' },
  questionSentence: { fontSize: 20, color: '#196450', fontWeight: '700', lineHeight: 28, letterSpacing: -0.3 },

  optionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#E5E7EB', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  optionCardSelected: { borderColor: GREEN, backgroundColor: '#F9FCFB', shadowOpacity: 0.08 },
  radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#D1D5DB', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  radioCircleSelected: { borderColor: GREEN },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: GREEN },
  optionText: { flex: 1, fontSize: 16, color: '#374151', fontWeight: '500' },
  optionTextSelected: { color: GREEN, fontWeight: '600' },

  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  footerHint: { textAlign: 'center', fontSize: 13, color: '#6B7280', marginBottom: 12, fontWeight: '500' },
  cardShadow: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 12, borderRadius: 20 },
  ctaButton: { backgroundColor: GREEN, borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonDisabled: { backgroundColor: '#9CA3AF', shadowOpacity: 0 },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
