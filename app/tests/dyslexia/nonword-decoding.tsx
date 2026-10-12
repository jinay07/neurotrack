import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Platform, 
  View,
  Text,
  StyleSheet,
  Alert,
  Dimensions,
  TouchableOpacity,
  ScrollView,
 } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import * as ScreenOrientation from 'expo-screen-orientation';
import { LinearGradient } from 'expo-linear-gradient';
import { useAudioPlayer } from 'expo-audio';

import {
  getNonwordFormConfig,
  NonwordFormConfig,
} from '../../../constants/dyslexia/nonword';
import { useAppStore } from '../../../store/useAppStore';
import { saveDyslexiaTaskResult } from '../../../services/firebase/dyslexiaAssessment';
import { Colors } from '../../../constants/colors';

// ─────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────
type ScreenState = 'intro' | 'practice' | 'task' | 'completed';
type WordResult = 'correct' | 'incorrect';

interface NonwordResponse {
  itemId: string;
  nonword: string;
  row: number;
  column: number;
  sequenceIndex: number;
  result: WordResult;
  selfCorrected: boolean;
  responseTimeMs: number;
  autoAdvanced: boolean;
  reason: 'hesitation_timeout' | null;
}

// ─────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────
export default function NonwordDecodingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();

  const age = profile?.age ?? 0;
  const gradeStr = profile?.grade || null;
  const gradeMatch = gradeStr ? gradeStr.match(/\d+/) : null;
  const gradeNum = gradeMatch ? parseInt(gradeMatch[0], 10) : (gradeStr && /kindergarten|kg/i.test(gradeStr) ? 1 : null);
  const grade = gradeNum !== null && !isNaN(gradeNum) ? gradeNum : null;

  // Retrieve correct form configuration
  const formConfig = useMemo(() => getNonwordFormConfig(age, grade), [age, grade]);

  // ── Screen state ────────────────────────────────
  const [screen, setScreen] = useState<ScreenState>('intro');
  const [showResearch, setShowResearch] = useState(false);
  const [showControls, setShowControls] = useState(false);

  // ── Practice state ──────────────────────────────
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practiceResult, setPracticeResult] = useState<'correct' | 'incorrect' | null>(null);
  const player0 = useAudioPlayer(formConfig?.practiceItems[0]?.audioRef || require('../../../assets/audio/dyslexia/nonword decoding/ut.mp3'));
  const player1 = useAudioPlayer(formConfig?.practiceItems[1]?.audioRef || require('../../../assets/audio/dyslexia/nonword decoding/dif.mp3'));
  const player2 = useAudioPlayer(formConfig?.practiceItems[2]?.audioRef || require('../../../assets/audio/dyslexia/nonword decoding/mab.mp3'));

  // ── Task state ──────────────────────────────────
  const [itemIndex, setItemIndex] = useState(0);
  const [responses, setResponses] = useState<NonwordResponse[]>([]);
  const [timeRemaining, setTimeRemaining] = useState(formConfig?.timeLimitSeconds ?? 0);
  const [isSaving, setIsSaving] = useState(false);

  // ── Refs ─────────────────────────────────────────
  const globalTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hesitationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemStartTimeRef = useRef<number>(0);
  const responsesRef = useRef<NonwordResponse[]>([]);
  const itemIndexRef = useRef<number>(0);
  const scrollRef = useRef<any>(null);
  const timeRemainingRef = useRef<number>(formConfig?.timeLimitSeconds ?? 0);

  // Keep refs in sync
  useEffect(() => { responsesRef.current = responses; }, [responses]);
  useEffect(() => { itemIndexRef.current = itemIndex; }, [itemIndex]);
  useEffect(() => { timeRemainingRef.current = timeRemaining; }, [timeRemaining]);

  // ── Cleanup on unmount ──────────────────────────
  useEffect(() => {
    return () => {
      clearAllTimers();
      restoreOrientation();
    };
  }, []);

  // ── Orientation helpers ─────────────────────────
  const lockLandscape = async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT);
    } catch (_) {}
  };

  const restoreOrientation = async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    } catch (_) {}
  };

  // ── Audio Helpers ───────────────────────────────
  const playPracticeAudio = () => {
    try {
      player0.pause();
      player1.pause();
      player2.pause();
      if (practiceIdx === 0) { player0.seekTo(0); player0.play(); }
      if (practiceIdx === 1) { player1.seekTo(0); player1.play(); }
      if (practiceIdx === 2) { player2.seekTo(0); player2.play(); }
    } catch (err) {
      console.log('Error playing audio', err);
    }
  };

  // ── Timer helpers ───────────────────────────────
  const clearHesitationTimer = () => {
    if (hesitationTimerRef.current) {
      clearTimeout(hesitationTimerRef.current);
      hesitationTimerRef.current = null;
    }
  };

  const clearAllTimers = () => {
    if (globalTimerRef.current) clearInterval(globalTimerRef.current);
    clearHesitationTimer();
  };

  const startHesitationTimer = (idxForThisItem: number) => {
    if (!formConfig?.hesitationTimeoutSeconds) return;

    clearHesitationTimer();
    hesitationTimerRef.current = setTimeout(() => {
      if (itemIndexRef.current !== idxForThisItem) return;
      recordResponse('incorrect', true, 'hesitation_timeout', idxForThisItem);
    }, formConfig.hesitationTimeoutSeconds * 1000);
  };

  const startGlobalTimer = () => {
    if (formConfig?.timingMode !== 'timed_60s' || !formConfig.timeLimitSeconds) return;

    timeRemainingRef.current = formConfig.timeLimitSeconds;
    setTimeRemaining(formConfig.timeLimitSeconds);
    globalTimerRef.current = setInterval(() => {
      const next = timeRemainingRef.current - 1;
      timeRemainingRef.current = next;
      setTimeRemaining(next);
      if (next <= 0) {
        clearAllTimers();
        finishTask(responsesRef.current, false, null, true);
      }
    }, 1000);
  };

  // ── Core response recorder ──────────────────────
  const recordResponse = (
    result: WordResult,
    autoAdvanced: boolean,
    reason: 'hesitation_timeout' | null,
    forIndex: number,
    selfCorrected = false,
  ) => {
    if (!formConfig) return;
    clearHesitationTimer();

    const currentItem = formConfig.productionItems[forIndex];
    if (!currentItem) return;

    const responseTimeMs = Date.now() - itemStartTimeRef.current;
    const record: NonwordResponse = {
      itemId: currentItem.id,
      nonword: currentItem.word,
      row: currentItem.row,
      column: currentItem.column,
      sequenceIndex: forIndex,
      result,
      selfCorrected,
      responseTimeMs,
      autoAdvanced,
      reason,
    };

    const newResponses = [...responsesRef.current, record];
    setResponses(newResponses);
    responsesRef.current = newResponses;

    // Early stop: 0 correct in first row (for EGRA)
    if (
      formConfig.stopIfNoCorrectInFirstRow &&
      formConfig.firstRowItemCount &&
      forIndex === formConfig.firstRowItemCount - 1
    ) {
      const anyCorrect = newResponses.some(r => r.result === 'correct');
      if (!anyCorrect) {
        clearAllTimers();
        finishTask(newResponses, true, 'no_correct_first_row', false);
        return;
      }
    }

    const nextIndex = forIndex + 1;
    if (nextIndex < formConfig.productionItems.length) {
      setItemIndex(nextIndex);
      itemIndexRef.current = nextIndex;
      itemStartTimeRef.current = Date.now();
      startHesitationTimer(nextIndex);
    } else {
      clearAllTimers();
      finishTask(newResponses, false, null, false);
    }
  };

  // ── Assessor taps ───────────────────────────────
  const handleResponse = (result: WordResult) => {
    recordResponse(result, false, null, itemIndexRef.current);
  };

  // ── Self-Correct: marks CURRENT item as correct, then advances ──
  const handleSelfCorrect = () => {
    recordResponse('correct', false, null, itemIndexRef.current, true);
  };

  // ── Undo ────────────────────────────────────────
  const handleUndo = () => {
    if (responsesRef.current.length === 0) return;
    clearHesitationTimer();
    const prev = [...responsesRef.current];
    prev.pop();
    setResponses(prev);
    responsesRef.current = prev;
    const prevIdx = prev.length;
    setItemIndex(prevIdx);
    itemIndexRef.current = prevIdx;
    itemStartTimeRef.current = Date.now();
    startHesitationTimer(prevIdx);
  };

  // ── Begin test from practice ────────────────────
  const beginTest = () => {
    setScreen('task');
    setItemIndex(0);
    itemIndexRef.current = 0;
    setResponses([]);
    responsesRef.current = [];
    lockLandscape();
    itemStartTimeRef.current = Date.now();
    startGlobalTimer();
    startHesitationTimer(0);
  };

  // ── Finish Task ─────────────────────────────────
  const finishTask = async (
    finalResponses: NonwordResponse[],
    discontinued: boolean,
    discontinuationReason: string | null,
    timeExpired: boolean,
  ) => {
    if (!formConfig) return;
    setIsSaving(true);
    await restoreOrientation();

    const correctCount = finalResponses.filter(r => r.result === 'correct').length;
    const incorrectCount = finalResponses.filter(r => r.result === 'incorrect').length;
    const selfCorrectionCount = finalResponses.filter(r => r.selfCorrected).length;
    
    // Hesitation timeouts are logged as incorrect, but track the distinct reason separately if supported
    const hesitationTimeoutCount = finalResponses.filter(r => r.reason === 'hesitation_timeout').length;
    
    // For older forms (untimed), we just calculate raw accuracy & total elapsed duration
    let secondsUsed = 0;
    if (formConfig.timingMode === 'timed_60s' && formConfig.timeLimitSeconds) {
      secondsUsed = timeExpired
        ? formConfig.timeLimitSeconds
        : formConfig.timeLimitSeconds - timeRemainingRef.current;
    } else {
      // Actually calculate the time difference if untimed
      const elapsedTotalMs = finalResponses.reduce((sum, r) => sum + r.responseTimeMs, 0);
      secondsUsed = Math.round(elapsedTotalMs / 1000);
    }

    const taskResult: any = {
      taskType: 'nonword_decoding',
      formId: formConfig.formId,
      formVersion: formConfig.sourceMetadata.version || 1,
      sourceMetadata: formConfig.sourceMetadata,
      ageAtAssessment: age,
      gradeAtAssessment: grade,
      scoringMethod: 'caregiver_observed',
      automaticSpeechScoring: false,
      totalItems: formConfig.productionItems.length,
      responses: finalResponses,
      attemptedCount: finalResponses.length,
      correctCount,
      incorrectCount,
      selfCorrections: selfCorrectionCount,
      hesitationTimeoutCount, // specific EGRA raw stat
      elapsedSeconds: secondsUsed,
      discontinued,
      discontinuationReason,
      assessmentLanguage: 'English',
      timestamp: new Date().toISOString(),
    };

    // Calculate specific stats based on scoring mode
    if (formConfig.scoringMode === 'egra_cnwpm') {
      const minutesUsed = (secondsUsed || 1) / 60;
      taskResult.correctNonwordsPerMinute = Number((correctCount / minutesUsed).toFixed(2));
    } else {
      taskResult.accuracyPercent = Number(((correctCount / formConfig.productionItems.length) * 100).toFixed(2));
      // NoResponse is counted if there was a hesitation timeout in some designs, 
      // but here we just map `incorrectCount` which includes it, 
      // or we can calculate explicit no response if we add that button. 
      // For older forms, user instructions say "Correct, Incorrect, No Response", 
      // but the exact EGRA grid only has Correct/Incorrect/Self-Correct. 
      // The instructions say "Support: Correct, Incorrect, No Response, Self-Corrected. Do not add extra response states."
      // Since the EGRA grid only has Correct, Incorrect, and Self-Correct, any 'No Response' logic maps typically to Incorrect (hesitation) or we would need to add a button.
      // Instructions also said "Grade 4-5 and Grade 6-8 MUST use the SAME production grid component/style as Age 6-8 EGRA. ... same buttons ... Do NOT redesign it."
      // So we will stick strictly to the exact EGRA buttons. 'incorrect' includes no responses.
    }

    try {
      if (user?.uid) {
        await saveDyslexiaTaskResult(user.uid, null, 'nonwordDecoding', taskResult);
      }
      setScreen('completed');
    } catch {
      Alert.alert('Error', 'Could not save results. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // ─────────────────────────────────────────────────
  // MISSING / UNSUPPORTED FORM SCREEN
  // ─────────────────────────────────────────────────
  if (!formConfig) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Nonword Decoding</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Ionicons name="alert-circle-outline" size={48} color="#9CA3AF" style={{ marginBottom: 16 }} />
          <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 12, textAlign: 'center' }}>
            Screening Not Available
          </Text>
          <Text style={{ fontSize: 16, color: '#4B5563', textAlign: 'center', lineHeight: 24, marginBottom: 32 }}>
            This nonword decoding task requires the child's age and grade level to select the appropriate items.{'\n\n'}
            Please ensure grade information is added to the profile for children 9-13.
          </Text>
          <TouchableOpacity 
            style={[styles.ctaButton, { width: '100%' }]}
            activeOpacity={0.87} 
            onPress={() => router.replace('/tests/dyslexia/results' as any)}
          >
            <Text style={styles.ctaButtonText}>View Results</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // INTRO SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'intro') {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Nonword Decoding</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 72 }}
          showsVerticalScrollIndicator={true}
          style={{ flex: 1 }}
        >
          <Animated.View entering={FadeInDown.duration(300)}>
            <View style={{ marginTop: 12, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>{formConfig.title}</Text>
              <Text style={styles.sectionSubtitle}>Read made-up words aloud</Text>
            </View>

            <View style={styles.infoBanner}>
              <MaterialCommunityIcons name="comment-question-outline" size={22} color={Colors.primary} />
              <Text style={styles.infoBannerText}>
                You'll see some made-up words. Read each made-up word aloud just like you would read a real word.
              </Text>
            </View>

            <View style={styles.exampleContainer}>
              <Text style={styles.exampleWord}>{formConfig.practiceItems[0]?.word || 'vob'}</Text>
              <Ionicons name="arrow-forward" size={28} color="#9CA3AF" />
              <Text style={styles.examplePhonetic}>child reads the whole word</Text>
            </View>

            <View style={styles.plainNote}>
              <Ionicons name="hand-left-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                Don't spell the letters. Read the whole word.
                {formConfig.timingMode === 'timed_60s' && " You'll have up to 60 seconds to read as many as you can."}
              </Text>
            </View>

            <View style={styles.plainNote}>
              <Ionicons name="person-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                An adult should record each response using the on-screen controls.
              </Text>
            </View>

            {formConfig.stopIfNoCorrectInFirstRow && formConfig.firstRowItemCount && (
              <View style={styles.plainNote}>
                <Ionicons name="stop-circle-outline" size={20} color="#6B7280" />
                <Text style={styles.plainNoteText}>
                  If the child does not read any of the first {formConfig.firstRowItemCount} words correctly, the task will automatically end early.
                </Text>
              </View>
            )}

            <TouchableOpacity style={[styles.researchToggle, { width: '100%', marginTop: 24, marginBottom: 8 }]} onPress={() => setShowControls(v => !v)} activeOpacity={0.7}>
              <Text style={styles.researchToggleText}>Assessor Controls</Text>
              <Ionicons name={showControls ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
            </TouchableOpacity>

            {showControls && (
              <Animated.View entering={FadeInDown.duration(250)}>
                <View style={styles.instructionNote}>
                  <Ionicons name="checkmark" size={20} color={Colors.primary} />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Correct:</Text> Tap if the child reads the word correctly.
                  </Text>
                </View>

                <View style={styles.instructionNote}>
                  <Ionicons name="close" size={20} color="#DC2626" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Incorrect:</Text> Tap if the child reads it incorrectly, skips it, or says "I don't know".
                  </Text>
                </View>

                <View style={styles.instructionNote}>
                  <Ionicons name="refresh" size={20} color="#D97706" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Self-Correct:</Text> Tap if the child corrects a mistake on the current word.
                  </Text>
                </View>

                <View style={styles.instructionNote}>
                  <Ionicons name="arrow-undo" size={20} color="#4B5563" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Undo:</Text> Tap to go back one word if you made a scoring mistake.
                  </Text>
                </View>
              </Animated.View>
            )}

            {/* Research Basis */}
            <TouchableOpacity
              style={[styles.researchToggle, !formConfig.stopIfNoCorrectInFirstRow && { marginTop: 32 }]}
              onPress={() => {
                setShowResearch(v => {
                  const next = !v;
                  if (next) {
                    setTimeout(() => {
                      scrollRef.current?.scrollToEnd({ animated: true });
                    }, 150);
                  }
                  return next;
                });
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.researchToggleText}>Research basis</Text>
              <Ionicons name={showResearch ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
            </TouchableOpacity>

            {showResearch && (
              <Animated.View entering={FadeInDown.duration(250)} style={styles.researchBox}>
                <Text style={styles.researchText}>
                  This screening activity is based on standard early grade reading assessments used globally to evaluate foundational literacy.
                </Text>
                <View style={styles.researchDivider} />
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Assessment</Text><Text style={styles.researchValue}>{formConfig.sourceMetadata.frameworkFullName || formConfig.sourceMetadata.framework}</Text></View>
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Task</Text><Text style={styles.researchValue}>{formConfig.sourceMetadata.taskName}</Text></View>
                {formConfig.sourceMetadata.methodologyReference && (
                  <View style={styles.researchRow}><Text style={styles.researchLabel}>Reference</Text><Text style={styles.researchValue}>{formConfig.sourceMetadata.methodologyReference}</Text></View>
                )}
                {formConfig.sourceMetadata.stimulusSource && (
                  <View style={styles.researchRow}><Text style={styles.researchLabel}>Source</Text><Text style={styles.researchValue}>{formConfig.sourceMetadata.stimulusSource}</Text></View>
                )}
                <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                  NeuroTrack is not affiliated with the original authors. This task does not diagnose dyslexia.
                </Text>
              </Animated.View>
            )}

            <View style={[styles.ctaShadow, { marginTop: 32 }]}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.87} onPress={() => { setPracticeIdx(0); setPracticeResult(null); setScreen('practice'); }}>
                <Text style={styles.ctaButtonText}>Start Practice</Text>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // ─────────────────────────────────────────────────
  // PRACTICE SCREEN (matches letter-sound style)
  // ─────────────────────────────────────────────────
  if (screen === 'practice') {
    const practiceItems = formConfig.practiceItems;
    const item = practiceItems[practiceIdx];
    const isLast = practiceIdx === practiceItems.length - 1;
    const isDemo = item.type === 'demo';

    return (
      <LinearGradient colors={['#F4F7FB', '#E0E7FF']} style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: 'transparent' }}>
          <View style={styles.navBar}>
            <TouchableOpacity onPress={() => setScreen('intro')} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[styles.navTitle, { includeFontPadding: false, marginBottom: 2 }]}>Practice</Text>
              <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '800', includeFontPadding: false }}>
                {practiceIdx + 1} of {practiceItems.length}
              </Text>
            </View>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <Animated.View key={practiceIdx} entering={FadeIn.duration(280)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
          {isDemo ? (
            <Text style={styles.practicePrompt}>This is a made-up word. Read it aloud as a whole word.</Text>
          ) : (
            !practiceResult && (
              <Text style={styles.practicePrompt}>Ask the child to read this made-up word aloud.</Text>
            )
          )}

          {practiceResult === 'correct' && !isDemo && (
            <Text style={[styles.practicePrompt, { color: '#22C55E' }]}>That's correct!</Text>
          )}
          {practiceResult === 'incorrect' && !isDemo && (
            <Text style={[styles.practicePrompt, { color: '#E11D48' }]}>Not quite — read the whole word.</Text>
          )}

          {/* Word display */}
          <Text style={styles.practiceLetterBig}>{item.word}</Text>

          {isDemo || practiceResult ? (
            <Animated.View entering={FadeInUp.duration(280)} style={{ alignItems: 'center', width: '100%' }}>
              {!isDemo && (
                <Text style={styles.practiceSoundText}>
                  The correct reading is <Text style={{ color: Colors.primary, fontWeight: '800' }}>"{item.word}"</Text>
                </Text>
              )}

              {/* Audio Play Button */}
              {item.audioRef && (
                <TouchableOpacity 
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E0E7FF', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, marginBottom: 16 }}
                  onPress={() => playPracticeAudio()}
                >
                  <Ionicons name="volume-medium" size={20} color={Colors.primary} />
                  <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 14 }}>Hear Pronunciation</Text>
                </TouchableOpacity>
              )}

              {isDemo && (
                <Text style={styles.practiceEncourage}>Demonstrate reading it. Don't spell — read the whole word.</Text>
              )}

              <Text style={[styles.practiceEncourage, { marginTop: 16 }]}>
                {isLast ? "Great! Let's begin the real assessment." : "Let's try the next one!"}
              </Text>

              <View style={[styles.ctaShadow, { width: '85%', marginTop: 28 }]}>
                <TouchableOpacity
                  style={[styles.ctaButton, { backgroundColor: '#5C6AC4' }]}
                  activeOpacity={0.87}
                  onPress={() => {
                    if (isLast) {
                      beginTest();
                    } else {
                      setPracticeIdx(i => i + 1);
                      setPracticeResult(null);
                    }
                  }}
                >
                  <Text style={styles.ctaButtonText}>{isLast ? 'Begin Assessment' : 'Next'}</Text>
                  <Ionicons name={isLast ? 'timer-outline' : 'arrow-forward'} size={18} color="#FFF" />
                </TouchableOpacity>
              </View>
            </Animated.View>
          ) : (
            <View style={styles.practiceControls}>
              <Text style={styles.practiceControlsLabel}>Assessor — record the child's response</Text>
              
              {item.audioRef && (
                <TouchableOpacity 
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 16 }}
                  onPress={() => playPracticeAudio()}
                >
                  <Ionicons name="volume-medium" size={20} color={Colors.primary} />
                  <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 14 }}>Hear Pronunciation</Text>
                </TouchableOpacity>
              )}

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity style={[styles.practiceBtn, { backgroundColor: '#22C55E' }]} onPress={() => setPracticeResult('correct')}>
                  <Text style={[styles.practiceBtnText, { color: '#FFFFFF' }]}>Correct</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.practiceBtn, { backgroundColor: '#E11D48' }]} onPress={() => setPracticeResult('incorrect')}>
                  <Text style={[styles.practiceBtnText, { color: '#FFFFFF' }]}>Incorrect</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </Animated.View>
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────
  // TASK SCREEN (LANDSCAPE — mirrors letter-sound grid)
  // ─────────────────────────────────────────────────
  if (screen === 'task') {
    const { width: sw, height: sh } = Dimensions.get('window');
    // In landscape, longer dimension is width
    const lsWidth = Math.max(sw, sh);
    const lsHeight = Math.min(sw, sh);

    const COLS = 5;
    // Calculate total rows based on the item bank size (so the 13-item grid renders properly)
    const ROWS = Math.ceil(formConfig.productionItems.length / COLS);
    const CTRL_HEIGHT = 68;
    const TIMER_HEIGHT = formConfig.timingMode === 'timed_60s' ? 40 : 10;
    const PADDING = 12;

    const availH = lsHeight - TIMER_HEIGHT - CTRL_HEIGHT - PADDING * 2 - insets.top - insets.bottom;
    const availW = lsWidth - PADDING * 2 - insets.left - insets.right;

    const cellW = availW / COLS;
    const cellH = availH / ROWS;
    const wordFontSize = Math.max(Math.floor(Math.min(cellW, cellH) * 0.45), 14);

    let progressPct = 0;
    let isWarning = false;
    
    if (formConfig.timingMode === 'timed_60s' && formConfig.timeLimitSeconds) {
      progressPct = ((formConfig.timeLimitSeconds - timeRemaining) / formConfig.timeLimitSeconds) * 100;
      isWarning = timeRemaining <= 10;
    }

    return (
      <LinearGradient colors={['#F4F7FB', '#E0E7FF']} style={{ flex: 1 }}>
        <StatusBar hidden />

        {/* ── Timer bar ── */}
        <View style={[
          taskStyles.timerBar,
          { paddingTop: insets.top + 4, paddingLeft: insets.left + 12, paddingRight: insets.right + 12, height: TIMER_HEIGHT + insets.top }
        ]}>
          {formConfig.timingMode === 'timed_60s' && (
            <>
              <View style={taskStyles.timerLeft}>
                <Ionicons name="timer-outline" size={16} color={isWarning ? '#DC2626' : '#475569'} />
                <Text style={[taskStyles.timerText, isWarning && { color: '#DC2626' }]}>{timeRemaining}s</Text>
              </View>
              <View style={taskStyles.timerTrack}>
                <View style={[taskStyles.timerFill, { width: `${100 - progressPct}%` as any, backgroundColor: isWarning ? '#DC2626' : Colors.primary }]} />
              </View>
            </>
          )}
          <Text style={[taskStyles.itemCounter, formConfig.timingMode !== 'timed_60s' && { flex: 1, textAlign: 'center' }]}>
            {itemIndex + 1} / {formConfig.productionItems.length}
          </Text>
        </View>

        {/* ── Dynamic Grid ── */}
        <View style={[taskStyles.gridWrapper, { paddingHorizontal: PADDING + insets.left, paddingRight: PADDING + insets.right }]}>
          <View style={taskStyles.gridInner}>
            {formConfig.productionItems.map((item, idx) => {
              const isCurrent = idx === itemIndex;
              const isDone = idx < itemIndex;
              return (
                <View
                  key={item.id}
                  style={[taskStyles.cell, isDone && taskStyles.cellDone, { width: `${100 / COLS}%`, height: `${100 / ROWS}%` }]}
                >
                  <View style={isCurrent ? taskStyles.cellCurrentInner : undefined}>
                    <Text style={[
                      taskStyles.cellText,
                      { fontSize: wordFontSize },
                      isCurrent && taskStyles.cellTextCurrent,
                      isDone && taskStyles.cellTextDone,
                    ]}>
                      {item.word}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* ── Assessor Controls ── */}
        <View style={{
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: 'rgba(226, 232, 240, 0.8)',
          height: CTRL_HEIGHT,
          paddingTop: 8,
          paddingBottom: insets.bottom + 4,
          paddingHorizontal: Math.max(insets.left, 8),
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <View style={{ flexDirection: 'row', gap: 6, width: '100%', maxWidth: 560 }}>
            {/* Undo */}
            <TouchableOpacity style={taskStyles.ctrlBtn} onPress={handleUndo} disabled={responses.length === 0}>
              <Ionicons name="arrow-undo" size={14} color={responses.length === 0 ? '#CBD5E1' : '#374151'} />
              <Text style={[taskStyles.ctrlBtnText, { color: responses.length === 0 ? '#CBD5E1' : '#374151' }]} numberOfLines={1}>Undo</Text>
            </TouchableOpacity>

            {/* Self-Correct */}
            <TouchableOpacity style={taskStyles.ctrlBtn} onPress={handleSelfCorrect}>
              <Ionicons name="refresh" size={14} color="#D97706" />
              <Text style={[taskStyles.ctrlBtnText, { color: '#D97706' }]} numberOfLines={1}>Self-Correct</Text>
            </TouchableOpacity>

            {/* Incorrect */}
            <TouchableOpacity style={[taskStyles.ctrlBtn, { backgroundColor: '#E11D48', borderColor: '#E11D48' }]} onPress={() => handleResponse('incorrect')}>
              <Ionicons name="close" size={14} color="#FFFFFF" />
              <Text style={[taskStyles.ctrlBtnText, { color: '#FFFFFF' }]} numberOfLines={1}>Incorrect</Text>
            </TouchableOpacity>

            {/* Correct */}
            <TouchableOpacity style={[taskStyles.ctrlBtn, { backgroundColor: '#22C55E', borderColor: '#22C55E' }]} onPress={() => handleResponse('correct')}>
              <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              <Text style={[taskStyles.ctrlBtnText, { color: '#FFFFFF' }]} numberOfLines={1}>Correct</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isSaving && (
          <View style={taskStyles.savingOverlay}>
            <Text style={taskStyles.savingText}>Saving…</Text>
          </View>
        )}
      </LinearGradient>
    );
  }

  // ─────────────────────────────────────────────────
  // COMPLETED SCREEN
  // ─────────────────────────────────────────────────
  if (screen === 'completed') {
    const finalResponses = responsesRef.current;
    const correctCount = finalResponses.filter(r => r.result === 'correct').length;
    
    let secondsUsed = 0;
    if (formConfig.timingMode === 'timed_60s' && formConfig.timeLimitSeconds) {
      secondsUsed = formConfig.timeLimitSeconds - timeRemainingRef.current;
    } else {
      const elapsedTotalMs = finalResponses.reduce((sum, r) => sum + r.responseTimeMs, 0);
      secondsUsed = Math.round(elapsedTotalMs / 1000);
    }
    
    const discontinued = formConfig.stopIfNoCorrectInFirstRow && formConfig.firstRowItemCount && finalResponses.length === formConfig.firstRowItemCount &&
      finalResponses.filter(r => r.result === 'correct').length === 0;

    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <View style={styles.navSpacer} />
            <Text style={styles.navTitle}>All Done</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 24 }}>
          <Animated.View entering={FadeInDown.duration(300)} style={{ width: '100%', alignItems: 'center' }}>
            <View style={styles.successIconCircle}>
              <Ionicons name="checkmark-sharp" size={52} color={Colors.primary} />
            </View>

            <Text style={styles.sectionTitle}>Nonword Decoding Complete</Text>
            <Text style={[styles.sectionSubtitle, { textAlign: 'center', marginBottom: 28 }]}>
              {discontinued ? 'Activity discontinued per assessment rules.' : 'Well done completing this activity.'}
            </Text>

            <View style={[styles.infoBanner, { width: '100%' }]}>
              <Ionicons name="analytics-outline" size={20} color={Colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoBannerText}>
                  <Text style={{ fontWeight: '800' }}>{correctCount}</Text> correct nonwords · <Text style={{ fontWeight: '800' }}>{secondsUsed}s</Text> used
                </Text>
                {formConfig.scoringMode === 'egra_cnwpm' && (
                  <Text style={[styles.infoBannerText, { marginTop: 4 }]}>
                    <Text style={{ fontWeight: '800' }}>{Number((correctCount / ((secondsUsed || 1) / 60)).toFixed(2))}</Text> CNWPM
                  </Text>
                )}
                {formConfig.scoringMode === 'caregiver_observed_raw' && (
                  <Text style={[styles.infoBannerText, { marginTop: 4 }]}>
                    <Text style={{ fontWeight: '800' }}>{Number(((correctCount / formConfig.productionItems.length) * 100).toFixed(2))}%</Text> Accuracy
                  </Text>
                )}
              </View>
            </View>

            {/* Research basis */}
            <TouchableOpacity style={[styles.researchToggle, { width: '100%', marginTop: 16 }]} onPress={() => setShowResearch(v => !v)} activeOpacity={0.7}>
              <Text style={styles.researchToggleText}>Research basis</Text>
              <Ionicons name={showResearch ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
            </TouchableOpacity>

            {showResearch && (
              <Animated.View entering={FadeInDown.duration(250)} style={[styles.researchBox, { width: '100%' }]}>
                <Text style={styles.researchText}>
                  This screening activity is based on standard early grade reading assessments used globally to evaluate foundational literacy.
                </Text>
                <View style={styles.researchDivider} />
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Assessment</Text><Text style={styles.researchValue}>{formConfig.sourceMetadata.frameworkFullName || formConfig.sourceMetadata.framework}</Text></View>
                <View style={styles.researchRow}><Text style={styles.researchLabel}>Task</Text><Text style={styles.researchValue}>{formConfig.sourceMetadata.taskName}</Text></View>
                {formConfig.sourceMetadata.methodologyReference && (
                  <View style={styles.researchRow}><Text style={styles.researchLabel}>Reference</Text><Text style={styles.researchValue}>{formConfig.sourceMetadata.methodologyReference}</Text></View>
                )}
              </Animated.View>
            )}

            <View style={[styles.ctaShadow, { width: '100%', marginTop: 32 }]}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.87} onPress={() => router.replace('/tests/dyslexia/oral-reading-fluency')}>
                <Text style={styles.ctaButtonText}>Continue to Oral Reading Fluency</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  return null;
}

// ─────────────────────────────────────────────────────
// Shared styles (matches letter-sound.tsx)
// ─────────────────────────────────────────────────────
const styles = StyleSheet.create({
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5, marginBottom: 6 },
  sectionSubtitle: { fontSize: 14, color: '#666', fontWeight: '500' },

  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 16, marginBottom: 16, gap: 12 },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#196450', lineHeight: 20 },

  exampleContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 12, marginBottom: 24 },
  exampleWord: { fontSize: 40, fontWeight: '900', color: '#111827' },
  examplePhonetic: { fontSize: 16, fontWeight: '600', color: '#6B7280', maxWidth: 140, textAlign: 'center' },

  plainNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12, paddingHorizontal: 8 },
  plainNoteText: { flex: 1, fontSize: 14, color: '#4B5563', lineHeight: 20 },

  instructionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 12, marginBottom: 12 },
  instructionNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: '#F8F9FF', borderRadius: 10, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E0E7FF' },
  instructionNoteText: { flex: 1, fontSize: 14, color: '#4B5563', lineHeight: 20 },

  researchToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12 },
  researchToggleText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  researchBox: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, marginTop: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  researchText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  researchDivider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 12 },
  researchRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  researchLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', width: 70 },
  researchValue: { fontSize: 12, color: '#374151', flex: 1, flexWrap: 'wrap' },

  ctaShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaButton: { backgroundColor: Colors.primary, borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  successIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },

  // Practice (matches letter-sound)
  practicePrompt: { fontSize: 20, fontWeight: '700', color: '#1A1A1A', marginBottom: 32, textAlign: 'center' },
  practiceLetterBig: { fontSize: 96, fontWeight: '900', color: '#1A1A1A', marginBottom: 36 },
  practiceSoundText: { fontSize: 22, fontWeight: '600', color: '#374151', marginBottom: 8, textAlign: 'center' },
  practiceEncourage: { fontSize: 15, color: '#6B7280', textAlign: 'center' },
  practiceControls: { width: '100%', backgroundColor: 'transparent', paddingHorizontal: 16, marginTop: 12 },
  practiceControlsLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', textAlign: 'center', marginBottom: 12, letterSpacing: 0.5 },
  practiceBtn: { flex: 1, paddingVertical: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  practiceBtnText: { fontSize: 16, fontWeight: '700' },
});

// ─────────────────────────────────────────────────────
// Task-screen styles (mirrors letter-sound taskStyles)
// ─────────────────────────────────────────────────────
const taskStyles = StyleSheet.create({
  timerBar: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: 'transparent', zIndex: 10 },
  timerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 56 },
  timerText: { fontSize: 16, fontWeight: '900', color: '#475569' },
  timerTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(203, 213, 225, 0.5)', overflow: 'hidden' },
  timerFill: { height: '100%', borderRadius: 4 },
  itemCounter: { fontSize: 14, fontWeight: '800', color: '#64748B', minWidth: 52, textAlign: 'right' },

  gridWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  gridInner: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', width: '100%', height: '100%' },

  cell: {
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  cellCurrentInner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#3B82F6',
    paddingHorizontal: 10,
    paddingVertical: 3,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  cellDone: { opacity: 0.2 },

  cellText: { fontWeight: '800', color: '#1E293B' },
  cellTextCurrent: { color: '#2563EB', fontWeight: '900' },
  cellTextDone: { color: '#94A3B8' },

  controlRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1, borderTopColor: 'rgba(226, 232, 240, 0.8)',
    paddingTop: 8, gap: 8,
  },
  ctrlBtn: {
    flex: 1,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 2, paddingVertical: 10, paddingHorizontal: 2,
    borderRadius: 24, borderWidth: 1.5, borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    minWidth: 0,
  },
  ctrlBtnText: { fontSize: 10, fontWeight: '700', color: '#374151', flexShrink: 1, textAlign: 'center' },

  savingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center', justifyContent: 'center',
  },
  savingText: { fontSize: 16, fontWeight: '600', color: '#374151' },
});
