import React, { useState, useEffect, useRef } from 'react';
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
  EGRA_ENGLISH_LETTER_SOUND_ITEMS,
  LETTER_SOUND_TASK_ENABLED,
  LETTER_SOUND_CONFIG,
} from '../../../constants/dyslexia/egra';
import { useAppStore } from '../../../store/useAppStore';
import { saveDyslexiaTaskResult } from '../../../services/firebase/dyslexiaAssessment';
import { Colors } from '../../../constants/colors';

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────
type ScreenState = 'intro' | 'practice' | 'test' | 'completed';
type ItemResult = 'correct' | 'incorrect' | 'no_response';

interface ResponseRecord {
  itemId: string;
  row: number;
  column: number;
  grapheme: string;
  result: ItemResult;
  selfCorrected: boolean;
  responseTimeMs: number;
  autoAdvanced: boolean;
  reason: string | null;
  sequenceIndex: number;
}

const PRACTICE_ITEMS = [
  { char: 'T', sound: '/t/' },
  { char: 'm', sound: '/m/' },
  { char: 'S', sound: '/s/' },
];

// ──────────────────────────────────────────────
// Main Component
// ──────────────────────────────────────────────
export default function LetterSoundScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();

  const [screen, setScreen] = useState<ScreenState>('intro');
  const [showResearch, setShowResearch] = useState(false);
  const [showControls, setShowControls] = useState(false);

  // Practice
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practiceResult, setPracticeResult] = useState<'correct' | 'incorrect' | null>(null);

  // Audio Players for Practice
  const playerT = useAudioPlayer(require('../../../assets/audio/dyslexia/letter-sound/t_sound.mp3'));
  const playerM = useAudioPlayer(require('../../../assets/audio/dyslexia/letter-sound/m_sound.mp3'));
  const playerS = useAudioPlayer(require('../../../assets/audio/dyslexia/letter-sound/s_sound.mp3'));

  const playPracticeSound = (char: string) => {
    try {
      playerT.pause();
      playerM.pause();
      playerS.pause();
      if (char === 'T') { playerT.seekTo(0); playerT.play(); }
      if (char === 'm') { playerM.seekTo(0); playerM.play(); }
      if (char === 'S') { playerS.seekTo(0); playerS.play(); }
    } catch (e) {
      console.warn('Audio playback failed', e);
    }
  };

  // Removed autoplay effect per strict EGRA rules

  // Production task
  const [itemIndex, setItemIndex] = useState(0);
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(LETTER_SOUND_CONFIG.timeLimitSeconds);
  const [letterNameReminderUsed, setLetterNameReminderUsed] = useState(false);

  // Refs (timers must not trigger stale-closure issues)
  const globalTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hesitationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemStartTimeRef = useRef<number>(0);
  const responsesRef = useRef<ResponseRecord[]>([]);
  const itemIndexRef = useRef<number>(0);
  const timeRemainingRef = useRef<number>(LETTER_SOUND_CONFIG.timeLimitSeconds);
  const scrollRef = useRef<any>(null);

  // Paused state (Letter Name reminder)
  const [timerPaused, setTimerPaused] = useState(false);
  const timerPausedRef = useRef(false);

  // Keep refs in sync with state
  useEffect(() => { responsesRef.current = responses; }, [responses]);
  useEffect(() => { itemIndexRef.current = itemIndex; }, [itemIndex]);
  useEffect(() => { timeRemainingRef.current = timeRemaining; }, [timeRemaining]);
  useEffect(() => { timerPausedRef.current = timerPaused; }, [timerPaused]);

  // ── Age protection ──────────────────────────
  useEffect(() => {
    const age = profile?.age ?? 0;
    if (age < 6 || age > 8) {
      router.replace('/tests/dyslexia');
    }
  }, [profile?.age]);

  // ── Cleanup all timers on unmount ───────────
  useEffect(() => {
    return () => {
      clearAllTimers();
      restoreOrientation();
    };
  }, []);

  // ── Orientation helpers ─────────────────────
  const lockLandscape = async () => {
    try {
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT,
      );
    } catch (_) {/* silently ignore on simulators */}
  };

  const restoreOrientation = async () => {
    try {
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP,
      );
    } catch (_) {}
  };

  // ── Timer helpers ───────────────────────────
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

  // ── Start 3-sec hesitation for current item ─
  const startHesitationTimer = (idxForThisItem: number) => {
    clearHesitationTimer();
    hesitationTimerRef.current = setTimeout(() => {
      // Guard: only fire if still on same item
      if (itemIndexRef.current !== idxForThisItem) return;
      recordResponse('incorrect', 'hesitation_timeout', true, idxForThisItem);
    }, 3000);
  };

  // ── Global 60-sec timer ─────────────────────
  const startGlobalTimer = () => {
    timeRemainingRef.current = LETTER_SOUND_CONFIG.timeLimitSeconds;
    setTimeRemaining(LETTER_SOUND_CONFIG.timeLimitSeconds);
    globalTimerRef.current = setInterval(() => {
      if (timerPausedRef.current) return; // skip tick while paused
      const next = timeRemainingRef.current - 1;
      timeRemainingRef.current = next;
      setTimeRemaining(next);
      if (next <= 0) {
        clearAllTimers();
        finishTest(responsesRef.current, false, null, true);
      }
    }, 1000);
  };

  // ── Core response recorder ──────────────────
  const recordResponse = (
    result: ItemResult,
    reason: string | null,
    autoAdvanced: boolean,
    forIndex: number,
    selfCorrected = false,
  ) => {
    clearHesitationTimer();
    // resume timers if they were paused by Letter Name
    timerPausedRef.current = false;
    setTimerPaused(false);

    const currentItem = EGRA_ENGLISH_LETTER_SOUND_ITEMS[forIndex];
    if (!currentItem) return;

    const elapsedMs = Date.now() - itemStartTimeRef.current;
    const record: ResponseRecord = {
      itemId: currentItem.id,
      row: Math.floor(forIndex / 10) + 1,
      column: (forIndex % 10) + 1,
      grapheme: currentItem.grapheme,
      result,
      selfCorrected,
      responseTimeMs: elapsedMs,
      autoAdvanced,
      reason,
      sequenceIndex: forIndex,
    };

    const newResponses = [...responsesRef.current, record];
    setResponses(newResponses);
    responsesRef.current = newResponses;

    // Early stop: no correct in first 10
    if (
      LETTER_SOUND_CONFIG.stopIfNoCorrectInFirstRow &&
      forIndex === LETTER_SOUND_CONFIG.firstRowItemCount - 1
    ) {
      const anyCorrect = newResponses.some(r => r.result === 'correct' || r.selfCorrected);
      if (!anyCorrect) {
        clearAllTimers();
        finishTest(newResponses, true, 'no_correct_first_10', false);
        return;
      }
    }

    const nextIndex = forIndex + 1;
    if (nextIndex < EGRA_ENGLISH_LETTER_SOUND_ITEMS.length) {
      setItemIndex(nextIndex);
      itemIndexRef.current = nextIndex;
      itemStartTimeRef.current = Date.now();
      startHesitationTimer(nextIndex);
    } else {
      clearAllTimers();
      finishTest(newResponses, false, null, false);
    }
  };

  // ── Assessor taps ───────────────────────────
  const handleResponse = (result: ItemResult) => {
    recordResponse(result, null, false, itemIndexRef.current);
  };

  // ── Undo last response ───────────────────────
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

  // ── Self-correct CURRENT item: mark correct and advance ──
  const handleSelfCorrect = () => {
    recordResponse('correct', null, false, itemIndexRef.current, true);
  };

  // ── Save & finish ───────────────────────────
  const finishTest = async (
    finalResponses: ResponseRecord[],
    discontinued: boolean,
    reason: string | null,
    timeExpired: boolean,
  ) => {
    setIsSaving(true);
    await restoreOrientation();

    const secondsUsed = timeExpired
      ? LETTER_SOUND_CONFIG.timeLimitSeconds
      : LETTER_SOUND_CONFIG.timeLimitSeconds - timeRemainingRef.current;

    const correctCount = finalResponses.filter(r => r.result === 'correct' || r.selfCorrected).length;
    const incorrectCount = finalResponses.filter(r => r.result === 'incorrect' && !r.selfCorrected).length;
    const noResponseCount = finalResponses.filter(r => r.result === 'no_response').length;
    const selfCorrectionCount = finalResponses.filter(r => r.selfCorrected).length;
    const minutesUsed = (secondsUsed || 1) / 60;
    const correctLetterSoundsPerMinute = correctCount / minutesUsed;

    const taskResult = {
      taskVersion: 'egra-letter-sound-en-v1',
      status: 'completed',
      source: 'EGRA Toolkit Second Edition',
      metadata: {
        framework: 'EGRA',
        frameworkFullName: 'Early Grade Reading Assessment',
        taskName: 'Letter Sound Identification',
        toolkitEdition: 'Second Edition',
        toolkitPublisher: 'RTI International',
        toolkitSupport: 'USAID',
        toolkitSection: '6.2.2',
        language: 'English',
        stimulusSource: 'Tanzania EGRA English Student Stimuli Booklet',
        taskVersion: 'egra-letter-sound-en-v1',
      },
      eligibleAgeBand: { minAge: 6, maxAge: 8 },
      attemptedCount: finalResponses.length,
      correctCount,
      incorrectCount,
      noResponseCount,
      selfCorrectionCount,
      secondsUsed,
      correctLetterSoundsPerMinute,
      responses: finalResponses,
      discontinued,
      discontinuationReason: reason,
    };

    try {
      if (user?.uid) {
        await saveDyslexiaTaskResult(user.uid, null, 'letterSoundIdentification', taskResult);
      }
      setScreen('completed');
    } catch (_) {
      Alert.alert('Error', 'Could not save results. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // ──────────────────────────────────────────────
  // INTRO SCREEN (portrait, NeuroTrack style)
  // ──────────────────────────────────────────────
  if (screen === 'intro') {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
        <StatusBar style="dark" />

        {/* Nav */}
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={styles.navBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
            <Text style={styles.navTitle}>Letter-Sound Skills</Text>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 72 }}
          showsVerticalScrollIndicator={true}
          style={{ flex: 1 }}
        >
          <Animated.View entering={FadeInDown.duration(350)}>
            {/* Title */}
            <View style={{ marginTop: 12, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Letter-Sound Skills</Text>
              <Text style={styles.sectionSubtitle}>Ages 6 – 8 · Sound Sprint activity</Text>
            </View>

            {/* What to do */}
            <View style={styles.infoBanner}>
              <MaterialCommunityIcons name="information-outline" size={22} color={Colors.primary} />
              <Text style={styles.infoBannerText}>
                You'll see letters on the screen. Say the <Text style={{ fontWeight: '800' }}>SOUND</Text> each letter makes — not the letter name.
              </Text>
            </View>

            {/* Example */}
            <View style={styles.exampleContainer}>
              <Text style={styles.exampleCharClean}>T</Text>
              <Ionicons name="arrow-forward" size={28} color="#9CA3AF" style={{ marginTop: 4 }} />
              <Text style={styles.exampleSoundClean}>/t/</Text>
            </View>

            {/* Practice note */}
            <View style={styles.plainNote}>
              <Ionicons name="play-circle-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                We'll do a quick practice round first, and then the actual timed grid begins.
              </Text>
            </View>

            {/* Timer note */}
            <View style={styles.plainNote}>
              <Ionicons name="timer-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                You'll have 60 seconds. Go as quickly and carefully as you can.
              </Text>
            </View>

            {/* Assessor note */}
            <View style={styles.plainNote}>
              <Ionicons name="person-outline" size={20} color="#6B7280" />
              <Text style={styles.plainNoteText}>
                An adult should record each response using the controls on screen.
              </Text>
            </View>

            <TouchableOpacity style={[styles.researchToggle, { width: '100%', marginTop: 24, marginBottom: 8 }]} onPress={() => setShowControls(v => !v)} activeOpacity={0.7}>
              <Text style={styles.researchToggleText}>Assessor Controls</Text>
              <Ionicons name={showControls ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
            </TouchableOpacity>
            
            {showControls && (
              <Animated.View entering={FadeInDown.duration(250)}>
                <View style={styles.instructionNote}>
                  <Ionicons name="checkmark" size={20} color={Colors.primary} />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Correct:</Text> Tap if the child says the correct sound.
                  </Text>
                </View>

                <View style={styles.instructionNote}>
                  <Ionicons name="close" size={20} color="#DC2626" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Incorrect:</Text> Tap if the child says the wrong sound or says a different letter.
                  </Text>
                </View>

                <View style={styles.instructionNote}>
                  <Ionicons name="remove" size={20} color="#475569" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>No Response:</Text> Tap if the child stays silent for 3 seconds (or says "I don't know").
                  </Text>
                </View>

                <View style={styles.instructionNote}>
                  <Ionicons name="volume-medium-outline" size={20} color="#4F46E5" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Letter Name:</Text> Tap this if the child says the letter's name instead of its sound. It pauses the timer and gives you a script to remind them to say the sound.
                  </Text>
                </View>

                <View style={styles.instructionNote}>
                  <Ionicons name="refresh" size={20} color="#D97706" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Self-Correct:</Text> Tap if the child corrects a mistake on the current letter.
                  </Text>
                </View>

                <View style={[styles.instructionNote, { marginBottom: 32 }]}>
                  <Ionicons name="arrow-undo" size={20} color="#374151" />
                  <Text style={styles.instructionNoteText}>
                    <Text style={{fontWeight: '700'}}>Undo:</Text> Tap to go back one letter if you made a scoring mistake.
                  </Text>
                </View>
              </Animated.View>
            )}

            {/* Research basis toggle */}
            <TouchableOpacity
              style={styles.researchToggle}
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
              <Ionicons
                name={showResearch ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={Colors.primary}
              />
            </TouchableOpacity>

            {showResearch && (
              <Animated.View entering={FadeInDown.duration(250)} style={styles.researchBox}>
                <Text style={styles.researchText}>
                  Based on the <Text style={{ fontWeight: '700' }}>Early Grade Reading Assessment (EGRA)</Text>, developed by RTI International with support from USAID.
                </Text>
                <View style={styles.researchDivider} />
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Task</Text>
                  <Text style={styles.researchValue}>Letter Sound Identification</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Toolkit</Text>
                  <Text style={styles.researchValue}>EGRA Second Edition</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Publisher</Text>
                  <Text style={styles.researchValue}>RTI International / USAID</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Section</Text>
                  <Text style={styles.researchValue}>6.2.2 — Letter Identification</Text>
                </View>
                <View style={styles.researchRow}>
                  <Text style={styles.researchLabel}>Stimulus</Text>
                  <Text style={styles.researchValue}>Tanzania EGRA English Student Stimuli Booklet</Text>
                </View>
                <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                  NeuroTrack is not endorsed by or affiliated with RTI International or USAID. This activity does not diagnose dyslexia.
                </Text>
              </Animated.View>
            )}

            {/* CTA */}
            <View style={[styles.ctaShadow, { marginTop: 32 }]}>
              <TouchableOpacity
                style={styles.ctaButton}
                activeOpacity={0.87}
                onPress={() => {
                  setScreen('practice');
                  setPracticeIdx(0);
                  setPracticeResult(null);
                }}
              >
                <Text style={styles.ctaButtonText}>Start Practice</Text>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </View>
    );
  }

  // ──────────────────────────────────────────────
  // PRACTICE SCREEN (portrait, playful accent)
  // ──────────────────────────────────────────────
  if (screen === 'practice') {
    const item = PRACTICE_ITEMS[practiceIdx];
    const isLast = practiceIdx === PRACTICE_ITEMS.length - 1;
    const isDemo = practiceIdx === 0; // T is demo

    return (
      <LinearGradient colors={['#F4F7FB', '#E0E7FF']} style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: 'transparent' }}>
          <View style={styles.navBar}>
            <TouchableOpacity
              onPress={() => setScreen('intro')}
              style={styles.navBackBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[styles.navTitle, { includeFontPadding: false, marginBottom: 2 }]}>Practice</Text>
              <Text style={{ fontSize: 13, color: Colors.primary, fontWeight: '800', includeFontPadding: false }}>
                {practiceIdx + 1} of {PRACTICE_ITEMS.length}
              </Text>
            </View>
            <View style={styles.navSpacer} />
          </View>
        </View>

        <Animated.View key={practiceIdx} entering={FadeIn.duration(280)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
          {isDemo ? (
            <Text style={styles.practicePrompt}>The sound of this letter is {item.sound}</Text>
          ) : (
            !practiceResult && (
              <Text style={styles.practicePrompt}>What sound does this letter make?</Text>
            )
          )}
          
          {practiceResult === 'correct' && !isDemo && (
            <Text style={[styles.practicePrompt, { color: '#22C55E' }]}>That's correct!</Text>
          )}
          {practiceResult === 'incorrect' && !isDemo && (
            <Text style={[styles.practicePrompt, { color: '#E11D48' }]}>Not quite.</Text>
          )}

          {/* Letter display — no background, clean */}
          <Text style={styles.practiceLetterBig}>{item.char}</Text>

          {isDemo || practiceResult ? (
            <Animated.View entering={FadeInUp.duration(280)} style={{ alignItems: 'center', width: '100%' }}>
              {!isDemo && <Text style={styles.practiceSoundText}>The sound is <Text style={{ color: Colors.primary, fontWeight: '800' }}>{item.sound}</Text></Text>}
              
              <TouchableOpacity
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#E0E7FF', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 24, marginTop: 12 }}
                onPress={() => playPracticeSound(item.char)}
              >
                <Ionicons name="volume-medium" size={24} color={Colors.primary} />
                <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.primary }}>Hear {item.sound} sound</Text>
              </TouchableOpacity>

              <Text style={[styles.practiceEncourage, { marginTop: 24 }]}>Let's try the next one!</Text>
              <View style={[styles.ctaShadow, { width: '85%', marginTop: 28 }]}>
                <TouchableOpacity
                  style={[styles.ctaButton, { backgroundColor: '#5C6AC4' }]}
                  activeOpacity={0.87}
                  onPress={() => {
                    playerT.pause(); playerM.pause(); playerS.pause();
                    if (isLast) {
                      setScreen('test');
                      lockLandscape();
                      itemStartTimeRef.current = Date.now();
                      startGlobalTimer();
                      startHesitationTimer(0);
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

  // ──────────────────────────────────────────────
  // PRODUCTION TASK — LANDSCAPE 10×10 GRID
  // ──────────────────────────────────────────────
  if (screen === 'test') {
    const { width: sw, height: sh } = Dimensions.get('window');
    // In landscape, the longer dimension is width
    const lsWidth = Math.max(sw, sh);
    const lsHeight = Math.min(sw, sh);

    const COLS = 10;
    const ROWS = 10;
    const CTRL_HEIGHT = 72;
    const TIMER_HEIGHT = 40;
    const PADDING = 12;

    const availH = lsHeight - TIMER_HEIGHT - CTRL_HEIGHT - PADDING * 2 - insets.top - insets.bottom;
    const availW = lsWidth - PADDING * 2 - insets.left - insets.right;

    // We use exactly 10% for width and height in the styles so flex wrap perfectly fits 10x10.
    // Calculate a good font size based on the available space.
    const cellW = availW / COLS;
    const cellH = availH / ROWS;
    const letterFontSize = Math.max(Math.floor(Math.min(cellW, cellH) * 0.55), 16);

    const progressPct = ((LETTER_SOUND_CONFIG.timeLimitSeconds - timeRemaining) / LETTER_SOUND_CONFIG.timeLimitSeconds) * 100;
    const isWarning = timeRemaining <= 10;

    return (
      <LinearGradient colors={['#F4F7FB', '#E0E7FF']} style={{ flex: 1 }}>
        <StatusBar style="dark" hidden />

        {/* ── Timer bar ── */}
        <View style={[
          taskStyles.timerBar,
          { paddingTop: insets.top + 4, paddingLeft: insets.left + 12, paddingRight: insets.right + 12, height: TIMER_HEIGHT + insets.top }
        ]}>
          <View style={taskStyles.timerLeft}>
            <Ionicons name="timer-outline" size={16} color={isWarning ? '#DC2626' : '#475569'} />
            <Text style={[taskStyles.timerText, isWarning && { color: '#DC2626' }]}>
              {timeRemaining}s
            </Text>
          </View>
          {/* Progress track */}
          <View style={taskStyles.timerTrack}>
            <View style={[
              taskStyles.timerFill,
              { width: `${100 - progressPct}%` as any, backgroundColor: isWarning ? '#DC2626' : Colors.primary }
            ]} />
          </View>
          <Text style={taskStyles.itemCounter}>{itemIndex + 1} / 100</Text>
        </View>

        {/* ── 10×10 Grid ── */}
        <View style={[taskStyles.gridWrapper, { paddingHorizontal: PADDING + insets.left, paddingRight: PADDING + insets.right }]}>
          <View style={taskStyles.gridInner}>
            {EGRA_ENGLISH_LETTER_SOUND_ITEMS.map((item, idx) => {
              const isCurrent = idx === itemIndex;
              const isDone = idx < itemIndex;
              return (
                <View
                  key={item.id}
                  style={[
                    taskStyles.cell,
                    isCurrent && taskStyles.cellCurrent,
                    isDone && taskStyles.cellDone,
                  ]}
                >
                  <Text style={[
                    taskStyles.cellText,
                    { fontSize: letterFontSize },
                    isCurrent && taskStyles.cellTextCurrent,
                    isDone && taskStyles.cellTextDone,
                  ]}>
                    {item.grapheme}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* ── Assessor Controls ── */}
        <View style={[
          taskStyles.controlRow,
          { height: CTRL_HEIGHT, paddingBottom: insets.bottom + 4, paddingLeft: Math.max(insets.left, 8), paddingRight: Math.max(insets.right, 8) }
        ]}>
          {/* Undo */}
          <TouchableOpacity style={taskStyles.ctrlBtn} onPress={handleUndo}>
            <Ionicons name="arrow-undo" size={14} color="#374151" />
            <Text style={taskStyles.ctrlBtnText} numberOfLines={1}>Undo</Text>
          </TouchableOpacity>

          {/* Self-Correct */}
          <TouchableOpacity style={taskStyles.ctrlBtn} onPress={handleSelfCorrect}>
            <Ionicons name="refresh" size={14} color="#D97706" />
            <Text style={[taskStyles.ctrlBtnText, { color: '#D97706' }]} numberOfLines={1}>Self-Correct</Text>
          </TouchableOpacity>

          {/* Letter Name — disappears after first use, space kept */}
          <TouchableOpacity
            style={[taskStyles.ctrlBtn, { opacity: letterNameReminderUsed ? 0.35 : 1 }]}
            onPress={() => {
              if (!letterNameReminderUsed) {
                setLetterNameReminderUsed(true);
                // Pause both timers while assessor gives reminder
                timerPausedRef.current = true;
                setTimerPaused(true);
                clearHesitationTimer();
                Alert.alert(
                  'Letter Name Reminder',
                  'Please tell me the SOUND of the letter.\n\nTimers are paused. They will resume when you record the response.',
                  [{ text: 'Got it' }]
                );
              }
            }}
            disabled={letterNameReminderUsed}
          >
            <Ionicons name="volume-medium-outline" size={14} color="#4F46E5" />
            <Text style={[taskStyles.ctrlBtnText, { color: '#4F46E5' }]} numberOfLines={1}>Letter Name</Text>
          </TouchableOpacity>

          {/* No Response */}
          <TouchableOpacity style={[taskStyles.ctrlBtn, { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' }]} onPress={() => handleResponse('no_response')}>
            <Ionicons name="remove" size={15} color="#475569" />
            <Text style={[taskStyles.ctrlBtnText, { color: '#475569' }]} numberOfLines={1}>No Response</Text>
          </TouchableOpacity>

          {/* Incorrect */}
          <TouchableOpacity style={[taskStyles.ctrlBtn, { backgroundColor: '#E11D48', borderColor: '#E11D48' }]} onPress={() => handleResponse('incorrect')}>
            <Ionicons name="close" size={15} color="#FFFFFF" />
            <Text style={[taskStyles.ctrlBtnText, { color: '#FFFFFF' }]} numberOfLines={1}>Incorrect</Text>
          </TouchableOpacity>

          {/* Correct */}
          <TouchableOpacity style={[taskStyles.ctrlBtn, { backgroundColor: '#22C55E', borderColor: '#22C55E' }]} onPress={() => handleResponse('correct')}>
            <Ionicons name="checkmark" size={15} color="#FFFFFF" />
            <Text style={[taskStyles.ctrlBtnText, { color: '#FFFFFF' }]} numberOfLines={1}>Correct</Text>
          </TouchableOpacity>
        </View>

        {isSaving && (
          <View style={taskStyles.savingOverlay}>
            <Text style={taskStyles.savingText}>Saving…</Text>
          </View>
        )}
      </LinearGradient>
    );
  }

  // ──────────────────────────────────────────────
  // COMPLETED SCREEN (portrait, NeuroTrack style)
  // ──────────────────────────────────────────────
  if (screen === 'completed') {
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
            <Text style={styles.sectionTitle}>Letter-Sound Skills Complete</Text>
            <Text style={[styles.sectionSubtitle, { textAlign: 'center', marginBottom: 28 }]}>
              Well done! The next activity is Basic Word Reading.
            </Text>

            {/* About card */}
            <View style={[styles.infoBanner, { width: '100%' }]}>
              <MaterialCommunityIcons name="book-open-variant" size={20} color={Colors.primary} />
              <Text style={styles.infoBannerText}>
                This activity is based on the Letter Sound Identification task used in the Early Grade Reading Assessment (EGRA).
              </Text>
            </View>

            {/* Primary CTA: go to word reading */}
            <View style={[styles.ctaShadow, { width: '100%', marginTop: 24 }]}>
              <TouchableOpacity
                style={styles.ctaButton}
                activeOpacity={0.87}
                onPress={() => router.replace('/tests/dyslexia/word-reading')}
              >
                <Text style={styles.ctaButtonText}>Next: Basic Word Reading</Text>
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

// ──────────────────────────────────────────────
// Shared intro/practice/completion styles
// (mirrors adhd.tsx design language)
// ──────────────────────────────────────────────
const styles = StyleSheet.create({
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 24, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5, marginBottom: 6 },
  sectionSubtitle: { fontSize: 14, color: '#666', fontWeight: '500' },

  infoBanner: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9',
    borderRadius: 14, padding: 16, marginBottom: 16, gap: 12,
  },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: '#196450', lineHeight: 20 },

  exampleContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, paddingVertical: 12, marginBottom: 24 },
  exampleCharClean: { fontSize: 48, fontWeight: '900', color: '#111827' },
  exampleSoundClean: { fontSize: 42, fontWeight: '800', color: Colors.primary },

  plainNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 12, paddingHorizontal: 8 },
  plainNoteText: { flex: 1, fontSize: 14, color: '#4B5563', lineHeight: 20 },

  instructionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginTop: 12, marginBottom: 12 },
  instructionNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, backgroundColor: '#F8F9FF', borderRadius: 10, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E0E7FF' },
  instructionNoteText: { flex: 1, fontSize: 14, color: '#4B5563', lineHeight: 20 },

  researchToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 16,
    borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12,
  },
  researchToggleText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  researchBox: {
    backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16,
    marginTop: 8, borderWidth: 1, borderColor: '#E5E7EB',
  },
  researchText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  researchDivider: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 12 },
  researchRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  researchLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', width: 70 },
  researchValue: { fontSize: 12, color: '#374151', flex: 1, flexWrap: 'wrap' },

  ctaShadow: {
    backgroundColor: '#FFFFFF', borderRadius: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18, shadowRadius: 20, elevation: 12,
  },
  ctaButton: {
    backgroundColor: Colors.primary, borderRadius: 20,
    width: '100%', paddingVertical: 18,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 8,
  },
  ctaButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  successIconCircle: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: '#E8F5E9',
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },

  // Practice
  practicePrompt: { fontSize: 20, fontWeight: '700', color: '#1A1A1A', marginBottom: 32, textAlign: 'center' },
  practiceLetterBig: { fontSize: 96, fontWeight: '900', color: '#1A1A1A', marginBottom: 36 },
  practiceSoundText: { fontSize: 22, fontWeight: '600', color: '#374151', marginBottom: 8, textAlign: 'center' },
  practiceEncourage: { fontSize: 15, color: '#6B7280', textAlign: 'center' },
  practiceControls: {
    width: '100%', backgroundColor: 'transparent', paddingHorizontal: 16, marginTop: 12,
  },
  practiceControlsLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', textTransform: 'uppercase', textAlign: 'center', marginBottom: 12, letterSpacing: 0.5 },
  practiceBtn: {
    flex: 1, paddingVertical: 18, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
  },
  practiceBtnText: { fontSize: 16, fontWeight: '700' },
});

// ──────────────────────────────────────────────
// Production task-specific styles
// ──────────────────────────────────────────────
const taskStyles = StyleSheet.create({
  timerBar: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  timerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 56 },
  timerText: { fontSize: 16, fontWeight: '900', color: '#475569' },
  timerTrack: {
    flex: 1, height: 8, borderRadius: 4,
    backgroundColor: 'rgba(203, 213, 225, 0.5)', overflow: 'hidden',
  },
  timerFill: { height: '100%', borderRadius: 4 },
  itemCounter: { fontSize: 14, fontWeight: '800', color: '#64748B', minWidth: 52, textAlign: 'right' },

  gridWrapper: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  gridInner: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', width: '100%', height: '100%' },

  cell: {
    width: '10%', height: '10%',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  cellCurrent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#3B82F6',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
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
    paddingTop: 8, gap: 6,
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

  // kept for reference but no longer used in control bar
  controlBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minWidth: '100%', paddingTop: 12 },
  ctrlSecondary: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  ctrlPrimary: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 24, borderWidth: 1.5, borderColor: '#F1F5F9', backgroundColor: '#FFFFFF' },
  secondaryBtnText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  mainBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 24 },
  mainBtnText: { fontSize: 15, fontWeight: '800' },
  mainBtnCorrect: { backgroundColor: '#22C55E' },

  savingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center', justifyContent: 'center',
  },
  savingText: { fontSize: 16, fontWeight: '600', color: '#374151' },
});
