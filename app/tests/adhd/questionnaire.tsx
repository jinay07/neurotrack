import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../services/firebase/init';
import { updateQuestionnaireProgress, completeQuestionnaire, checkAndUpdateMainAssessmentStatus } from '../../../services/firebase/assessment';
import { SWAN_ITEMS, SWAN_RESPONSE_OPTIONS } from '../../../constants/swanData';

export default function SWANQuestionnaireScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const { assessmentId, informant } = useLocalSearchParams<{ assessmentId: string, informant: 'parent' | 'teacher' }>();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<number, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [mainInformantType, setMainInformantType] = useState<string>('');

  useEffect(() => {
    if (!user || !assessmentId || !informant) return;
    const loadData = async () => {
      try {
        const assessmentRef = doc(db, 'users', user.uid, 'assessments', assessmentId);
        const assessmentSnap = await getDoc(assessmentRef);
        if (assessmentSnap.exists()) {
          setMainInformantType(assessmentSnap.data().informantType);
        }

        const informantRef = doc(db, 'users', user.uid, 'assessments', assessmentId, 'informants', informant);
        const informantSnap = await getDoc(informantRef);
        if (informantSnap.exists()) {
          const data = informantSnap.data();
          if (data.questionnaire?.responses) {
            setResponses(data.questionnaire.responses);
            // Find first unanswered question
            let firstUnanswered = 0;
            for (let i = 0; i < SWAN_ITEMS.length; i++) {
              if (data.questionnaire.responses[SWAN_ITEMS[i].id] === undefined) {
                firstUnanswered = i;
                break;
              }
            }
            if (firstUnanswered < SWAN_ITEMS.length) {
              setCurrentIndex(firstUnanswered);
            } else if (Object.keys(data.questionnaire.responses).length === SWAN_ITEMS.length) {
              setCurrentIndex(SWAN_ITEMS.length - 1);
            }
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [user, assessmentId, informant]);

  const currentItem = SWAN_ITEMS[currentIndex];
  const hasResponse = responses[currentItem?.id] !== undefined;

  const handleSelect = async (value: number) => {
    const newResponses = { ...responses, [currentItem.id]: value };
    setResponses(newResponses);
    
    // Auto-advance if not the last question, else just save progress
    if (currentIndex < SWAN_ITEMS.length - 1) {
      setTimeout(() => {
        setCurrentIndex(currentIndex + 1);
        saveProgress(newResponses);
      }, 300);
    } else {
      saveProgress(newResponses);
    }
  };

  const saveProgress = async (currentResponses: Record<number, number>) => {
    if (!user || !assessmentId || !informant) return;
    try {
      await updateQuestionnaireProgress(user.uid, assessmentId, informant, currentResponses);
    } catch (e) {
      console.error('Failed to save progress', e);
    }
  };

  const handleNext = () => {
    if (currentIndex < SWAN_ITEMS.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else {
      router.back();
    }
  };

  const handleFinish = async () => {
    if (!user || !assessmentId || !informant) return;
    
    const answeredCount = Object.keys(responses).length;
    if (answeredCount < 18) {
      Alert.alert('Incomplete', 'Please answer all 18 questions before finishing.');
      return;
    }

    setIsSaving(true);
    try {
      let inattentionSum = 0;
      let hyperSum = 0;

      for (let i = 1; i <= 9; i++) {
        inattentionSum += responses[i] || 0;
      }
      for (let i = 10; i <= 18; i++) {
        hyperSum += responses[i] || 0;
      }

      const scoring = {
        inattentionAverage: inattentionSum / 9,
        hyperactivityImpulsivityAverage: hyperSum / 9,
        combinedAverage: (inattentionSum + hyperSum) / 18,
      };

      await completeQuestionnaire(user.uid, assessmentId, informant, responses, scoring);
      await checkAndUpdateMainAssessmentStatus(user.uid, assessmentId);

      if (mainInformantType === 'parent+teacher' && informant === 'parent') {
        router.replace({ pathname: '/tests/adhd/intermediate', params: { assessmentId } } as any);
      } else {
        router.replace('/tests/adhd/completion' as any);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to complete questionnaire.');
      setIsSaving(false);
    }
  };

  if (isLoading || !currentItem) {
    return (
      <View style={[styles.centerContent, { flex: 1, backgroundColor: '#FFFFFF' }]}>
        <ActivityIndicator size="large" color="#196450" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FAF8F4' }}>
      <StatusBar style="dark" />

      {/* Nav header */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', paddingBottom: 12 }}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={handleBack} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="chevron-back" size={26} color="#111" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={styles.navTitle}>SWAN Questionnaire</Text>
            <Text style={styles.navSubtitle}>{informant === 'parent' ? 'Parent Version' : 'Teacher Version'}</Text>
          </View>
          <View style={styles.navSpacer} />
        </View>
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>Question {currentIndex + 1} of 18</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${((currentIndex + 1) / 18) * 100}%` }]} />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 100 }}>
        
        <View style={styles.instructionsBanner}>
          <Ionicons name="information-circle-outline" size={24} color="#196450" style={{ marginTop: 2 }} />
          <Text style={styles.instructionsText}>
            Compare the child with other children of the same age based on observations over the past month.
          </Text>
        </View>

        <View style={styles.questionCard}>
          <Text style={styles.questionDomain}>
            {currentItem.domain === 'inattention' ? 'Inattention' : 'Hyperactivity / Impulsivity'}
          </Text>
          <Text style={styles.questionText}>{currentItem.text}</Text>
        </View>

        <View style={styles.optionsContainer}>
          {SWAN_RESPONSE_OPTIONS.map((option) => {
            const isSelected = responses[currentItem.id] === option.value;
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                onPress={() => handleSelect(option.value)}
                activeOpacity={0.7}
              >
                <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                  {isSelected && <View style={styles.radioInner} />}
                </View>
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || 24 }]}>
        <Text style={styles.attributionText}>
          SWAN — Strengths and Weaknesses of ADHD Symptoms and Normal Behavior Scale. Source: SickKids. Derived from SWAN Rating Scale by James M. Swanson, Ph.D.
        </Text>
        <TouchableOpacity
          style={[styles.ctaButton, (!hasResponse || isSaving) && styles.ctaButtonDisabled]}
          disabled={!hasResponse || isSaving}
          onPress={handleNext}
        >
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.ctaButtonText}>{currentIndex === SWAN_ITEMS.length - 1 ? 'Finish' : 'Next Question'}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { fontSize: 17, fontWeight: '700', color: '#111', letterSpacing: -0.2 },
  navSubtitle: { fontSize: 13, color: '#666', fontWeight: '500', marginTop: 2, textTransform: 'capitalize' },
  navSpacer: { width: 44 },

  progressContainer: { paddingHorizontal: 20, marginTop: 16 },
  progressText: { fontSize: 14, fontWeight: '600', color: '#196450', marginBottom: 8 },
  progressBar: { height: 6, backgroundColor: '#E0E0E0', borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#196450', borderRadius: 3 },

  instructionsBanner: { flexDirection: 'row', backgroundColor: '#F0F9F6', borderRadius: 12, padding: 16, marginBottom: 24, gap: 12 },
  instructionsText: { flex: 1, fontSize: 14, color: '#196450', fontWeight: '500', lineHeight: 20 },

  questionCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  questionDomain: { fontSize: 13, fontWeight: '700', color: '#666', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  questionText: { fontSize: 20, fontWeight: '700', color: '#111', lineHeight: 28 },

  optionsContainer: { gap: 12 },
  optionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, borderWidth: 2, borderColor: '#F0F0F0' },
  optionCardSelected: { borderColor: '#196450', backgroundColor: '#F0F9F6' },
  radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#CCCCCC', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  radioCircleSelected: { borderColor: '#196450' },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#196450' },
  optionText: { fontSize: 16, fontWeight: '600', color: '#333' },
  optionTextSelected: { color: '#196450' },

  footer: { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  attributionText: { fontSize: 11, color: '#999', textAlign: 'center', marginBottom: 16, lineHeight: 16, paddingHorizontal: 12 },
  ctaButton: { backgroundColor: '#196450', borderRadius: 16, paddingVertical: 18, alignItems: 'center', justifyContent: 'center' },
  ctaButtonDisabled: { backgroundColor: '#A5D6A7' },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  centerContent: { alignItems: 'center', justifyContent: 'center' },
});
