import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Animated,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { updateAsdDevelopmentalHistory } from '../../../services/firebase/assessment';

const TOTAL = 8;
const GREEN = '#196450';



const SHARED_QUESTIONS = [
  {
    id: 'q1',
    text: 'Has your child ever lost skills they previously had, such as words, communication, play, or social interaction?',
    options: ['Yes', 'No', 'Not sure'],
    multiSelect: false,
  },
  {
    id: 'q2',
    text: 'Do you currently have concerns about your child’s speech or language development?',
    options: ['Yes', 'No', 'Not sure'],
    multiSelect: false,
  },
  {
    id: 'q3',
    text: 'When did you first notice developmental or behavioural concerns?',
    options: ['Before 2 years', '2–3 years', '4–5 years', '6 years or older', 'No concerns noticed', 'Not sure'],
    multiSelect: false,
  },
  {
    id: 'q4',
    text: 'Has your child previously been evaluated for autism or any developmental concern?',
    options: ['Yes', 'No', 'Not sure'],
    multiSelect: false,
  },
  {
    id: 'q5',
    text: 'Has your child already received any developmental or neurodevelopmental diagnosis?',
    options: ['Yes', 'No', 'Not sure'],
    multiSelect: false,
  },
  {
    id: 'q6',
    text: 'Is your child currently receiving any support or therapy? (Select all that apply)',
    options: ['Speech therapy', 'Occupational therapy', 'Behavioural therapy', 'Special education / learning support', 'Counselling / psychological support', 'Other', 'None'],
    multiSelect: true,
  },
  {
    id: 'q7',
    text: 'Is there a family history of autism or another developmental condition?',
    options: ['Yes', 'No', 'Not sure'],
    multiSelect: false,
  },
  {
    id: 'q8',
    text: 'What is your main concern about your child right now?',
    options: ['Communication', 'Social interaction', 'Repetitive behaviours / interests', 'Sensory sensitivities', 'Learning / school difficulties', 'Daily independence', 'Behaviour / emotional concerns', 'Not sure', 'Other'],
    multiSelect: false,
  },
];

const DIAGNOSIS_OPTIONS = [
  'Autism Spectrum Disorder', 'ADHD', 'Dyslexia', 'Dysgraphia', 'Intellectual/developmental disability', 'Speech/language disorder', 'Other'
];

function useOptionScaleAnims() {
  return useRef(Array(15).fill(0).map(() => new Animated.Value(1))).current;
}

export default function DevelopmentalHistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();
  const { assessmentId, informant } = useLocalSearchParams<{
    assessmentId: string;
    informant: 'parent' | 'caregiver';
  }>();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, any>>({});
  const [isSaving, setIsSaving] = useState(false);

  const currentQuestions = [...SHARED_QUESTIONS];

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1 / TOTAL)).current;
  const cardScaleAnim = useRef(new Animated.Value(1)).current;
  
  const optionAnims = useRef(Array(15).fill(0).map(() => new Animated.Value(0))).current;
  const optionScales = useOptionScaleAnims();
  const scrollRef = useRef<ScrollView>(null);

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

  const currentItem = currentQuestions[currentIndex];

  const handleSelect = (val: string, scaleAnim: Animated.Value) => {
    bounceTap(scaleAnim);
    if (currentItem.multiSelect) {
      const prev = responses[currentItem.id] || [];
      let next;
      if (val === 'None') {
        next = prev.includes('None') ? [] : ['None'];
      } else {
        const withoutNone = prev.filter((item: string) => item !== 'None');
        if (withoutNone.includes(val)) {
          next = withoutNone.filter((item: string) => item !== val);
        } else {
          next = [...withoutNone, val];
        }
      }
      const newResponses: Record<string, any> = { ...responses, [currentItem.id]: next };
      // Clear Other if deselected
      if (!next.includes('Other')) {
        delete newResponses[`${currentItem.id}_other`];
      }
      setResponses(newResponses);
    } else {
      const newResponses: Record<string, any> = { ...responses, [currentItem.id]: val };
      if (val !== 'Other') {
        delete newResponses[`${currentItem.id}_other`];
      }
      setResponses(newResponses);
    }
    if (val === 'Other') {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 150);
    } else if (currentItem.id === 'q5' && val === 'Yes') {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: 120, animated: true });
      }, 150);
    }
  };

  const handleTextChange = (field: string, text: string) => {
    setResponses((p) => ({ ...p, [field]: text }));
  };

  const handleSelectDiagnosis = (val: string, scaleAnim: Animated.Value) => {
    bounceTap(scaleAnim);
    const prev = responses['q5_diagnoses'] || [];
    let next;
    if (prev.includes(val)) {
      next = prev.filter((v: string) => v !== val);
    } else {
      next = [...prev, val];
    }
    const newResponses: Record<string, any> = { ...responses, ['q5_diagnoses']: next };
    if (!next.includes('Other')) {
      delete newResponses['q5_diagnoses_other'];
    }
    setResponses(newResponses);
    if (val === 'Other') {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const isCurrentAnswered = () => {
    const val = responses[currentItem.id];
    
    // MultiSelect logic
    if (currentItem.multiSelect) {
      if (!Array.isArray(val) || val.length === 0) return false;
      if (val.includes('Other')) {
        const otherText = responses[`${currentItem.id}_other`];
        if (!otherText || otherText.trim().length === 0) return false;
      }
      return true;
    }
    
    // Q5 Sub-question logic
    if (currentItem.id === 'q5' && val === 'Yes') {
      const diags = responses['q5_diagnoses'];
      if (!Array.isArray(diags) || diags.length === 0) return false;
      if (diags.includes('Other')) {
        const diagOther = responses['q5_diagnoses_other'];
        if (!diagOther || diagOther.trim().length === 0) return false;
      }
      return true;
    }

    // SingleSelect logic
    if (val === 'Other') {
      const otherText = responses[`${currentItem.id}_other`];
      if (!otherText || otherText.trim().length === 0) return false;
    }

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
      const historyData = {
        regressionReported: responses['q1'] === 'Yes',
        speechLanguageConcern: responses['q2'],
        firstConcernAgeBand: responses['q3'],
        previousDevelopmentalEvaluation: responses['q4'],
        existingDiagnosis: responses['q5'],
        diagnoses: responses['q5'] === 'Yes' ? (responses['q5_diagnoses'] || []) : [],
        diagnosisOther: responses['q5_diagnoses_other'] || '',
        currentSupports: responses['q6'] || [],
        supportOther: responses['q6_other'] || '',
        familyHistory: responses['q7'],
        primaryConcern: responses['q8'],
        primaryConcernOther: responses['q8_other'] || '',
      };

      await updateAsdDevelopmentalHistory(user.uid, assessmentId, informant, historyData);
      router.push({ pathname: '/tests/asd/iasq-intro', params: { assessmentId, informant } } as any);
      setIsSaving(false);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save.');
      setIsSaving(false);
    }
  };

  const isLast = currentIndex === TOTAL - 1;
  const answered = isCurrentAnswered();

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Nav */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <TouchableOpacity onPress={handleBack} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
          </TouchableOpacity>
          <Text style={styles.navTitle}>Developmental History</Text>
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

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView 
          ref={scrollRef}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }} 
          showsVerticalScrollIndicator={true}
        >
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateX: slideAnim }, { scale: cardScaleAnim }] }}>
            <View style={styles.questionCard}>
            <Text style={styles.questionSentence}>{currentItem.text}</Text>
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim }}>
          {currentItem.options.map((option, idx) => {
            let isSelected = false;
            if (currentItem.multiSelect) {
              isSelected = (responses[currentItem.id] || []).includes(option);
            } else {
              isSelected = responses[currentItem.id] === option;
            }
            
            const scaleAnim = optionScales[idx];

            return (
              <Animated.View key={option} style={{ marginBottom: 10, transform: [{ translateX: optionAnims[idx] }, { scale: scaleAnim }] }}>
                <TouchableOpacity
                  style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                  onPress={() => handleSelect(option, scaleAnim)}
                  activeOpacity={0.85}
                >
                  <View style={[currentItem.multiSelect ? styles.checkboxSquare : styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                    {isSelected && (
                      currentItem.multiSelect 
                      ? <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                      : <View style={styles.radioInner} />
                    )}
                  </View>
                  <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{option}</Text>
                </TouchableOpacity>

                {/* Sub-inputs */}
                {isSelected && option === 'Other' && (currentItem.id === 'q6' || currentItem.id === 'q8') && (
                  <TextInput
                    style={styles.textInput}
                    placeholder="Please specify..."
                    value={responses[`${currentItem.id}_other`] || ''}
                    onChangeText={(text) => handleTextChange(`${currentItem.id}_other`, text)}
                    placeholderTextColor="#AAA"
                  />
                )}
              </Animated.View>
            );
          })}

          {/* Sub-question for Q5 */}
          {currentItem.id === 'q5' && responses['q5'] === 'Yes' && (
            <View style={{ marginTop: 16 }}>
              <Text style={styles.subQuestionText}>Which diagnoses? (Select all that apply)</Text>
              {DIAGNOSIS_OPTIONS.map((diag, dIdx) => {
                const isSelected = (responses['q5_diagnoses'] || []).includes(diag);
                const scaleAnimDiag = optionScales[currentItem.options.length + dIdx];
                return (
                  <Animated.View key={diag} style={{ marginBottom: 10, transform: [{ scale: scaleAnimDiag }] }}>
                    <TouchableOpacity
                      style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                      onPress={() => handleSelectDiagnosis(diag, scaleAnimDiag)}
                      activeOpacity={0.85}
                    >
                      <View style={[styles.checkboxSquare, isSelected && styles.radioCircleSelected]}>
                        {isSelected && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
                      </View>
                      <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>{diag}</Text>
                    </TouchableOpacity>

                    {isSelected && diag === 'Other' && (
                      <TextInput
                        style={styles.textInput}
                        placeholder="Please specify..."
                        value={responses['q5_diagnoses_other'] || ''}
                        onChangeText={(text) => handleTextChange('q5_diagnoses_other', text)}
                        placeholderTextColor="#AAA"
                      />
                    )}
                  </Animated.View>
                );
              })}
            </View>
          )}

        </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || 24 }]}>
        {!answered && <Text style={styles.footerHint}>Provide an answer to continue</Text>}
        <View style={styles.cardShadow}>
          <TouchableOpacity
            style={[styles.ctaButton, (!answered || isSaving) && styles.ctaButtonDisabled]}
            disabled={!answered || isSaving}
            onPress={handleNext}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Text style={styles.ctaButtonText}>{isLast ? 'Continue to Questionnaire' : 'Next Question'}</Text>
                <Ionicons name={isLast ? 'checkmark-circle' : 'arrow-forward'} size={20} color="#FFFFFF" />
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

  progressTrack: { height: 4, backgroundColor: '#F0F0F0', marginHorizontal: 20, borderRadius: 2 },
  progressFill: { height: '100%', backgroundColor: GREEN, borderRadius: 2 },
  counterRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  counterSub: { fontSize: 13, fontWeight: '600', color: '#666' },

  questionCard: { backgroundColor: '#F8FFFE', borderRadius: 18, padding: 22, marginBottom: 24, borderWidth: 1, borderColor: '#C8E6C9' },
  questionSentence: { fontSize: 20, fontWeight: '600', color: '#1A1A1A', lineHeight: 30 },
  subQuestionText: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 12, marginLeft: 4 },

  optionCard: { flexDirection: 'row', alignItems: 'center', padding: 18, borderRadius: 16, borderWidth: 2, borderColor: '#F0F0F0', backgroundColor: '#FAFAFA' },
  optionCardSelected: { borderColor: GREEN, backgroundColor: '#F0F9F6' },
  
  radioCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#CCCCCC', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  checkboxSquare: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#CCCCCC', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  radioCircleSelected: { borderColor: GREEN, backgroundColor: GREEN },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#FFFFFF' },
  
  optionText: { flex: 1, fontSize: 16, fontWeight: '600', color: '#333' },
  optionTextSelected: { color: GREEN },

  textInput: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 12, padding: 16, fontSize: 16, color: '#333', marginTop: 8, marginBottom: 12 },

  footer: { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0', position: 'absolute', bottom: 0, width: '100%' },
  footerHint: { fontSize: 13, color: '#AAA', textAlign: 'center', marginBottom: 10, fontWeight: '500' },
  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaButton: { backgroundColor: GREEN, borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonDisabled: { backgroundColor: '#A5C9C3' },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
