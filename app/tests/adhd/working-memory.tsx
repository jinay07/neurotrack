import { useEffect, useRef, useState, useCallback } from 'react';
import { Platform, 
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  AppState,
 } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAudioPlayer, preload, createAudioPlayer } from 'expo-audio';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  startWorkingMemoryTask,
  completeWorkingMemoryTask,
  getAdhdAssessment,
} from '../../../services/firebase/assessment';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../services/firebase/init';
import { saveTestResult } from '../../../services/firebase/firestore';
import { ADHDResult } from '../../../types';
import {
  getWorkingMemoryConfig,
  WorkingMemoryConfig,
  MEMORY_PADS,
  generateWMSequence,
  generateWMPracticeSequences,
  calculateWMMetrics,
  WMRoundRecord,
  WMTapRecord,
} from '../../../constants/workingMemoryTask';
import { getAgeBand } from '../../../constants/ageBands';

const { width: SW, height: SH } = Dimensions.get('window');
const GREEN = '#196450';

const SOUNDS = {
  correct: require('../../../assets/sounds/star-pop.mp3'),
  incorrect: require('../../../assets/sounds/moon-wait.wav'),
};

// Toy World palette
const THEME = {
  bgTop: '#FDFBF7', // warm off-white
  bgBottom: '#F2F6F5', // soft greenish-grey white
  textPrimary: '#333333',
  textSecondary: '#666666',
  padBorder: 'rgba(0,0,0,0.05)',
  highlight: '#196450',
};

type Phase =
  | 'intro'
  | 'instructions'
  | 'practice_intro'
  | 'practice'
  | 'practice_feedback'
  | 'ready'
  | 'countdown'
  | 'task'
  | 'completed';

export default function WorkingMemoryTaskScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { assessmentId } = useLocalSearchParams<{ assessmentId: string }>();
  const { user, currentChildId, setLatestResult, addTestResult } = useAppStore();

  const [phase, setPhase] = useState<Phase>('intro');
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [taskIndex, setTaskIndex] = useState(0);

  const [practiceSequences, setPracticeSequences] = useState<string[][]>([]);
  const [taskSequences, setTaskSequences] = useState<string[][]>([]);

  // Round State
  const [currentSequence, setCurrentSequence] = useState<string[]>([]);
  const [isPlayback, setIsPlayback] = useState(false);
  const [activePadId, setActivePadId] = useState<string | null>(null);
  const [responseSequence, setResponseSequence] = useState<string[]>([]);

  const [practiceFeedback, setPracticeFeedback] = useState<'correct' | 'incorrect' | null>(null);

  const [practiceRounds, setPracticeRounds] = useState<WMRoundRecord[]>([]);
  const [taskRounds, setTaskRounds] = useState<WMRoundRecord[]>([]);

  const [countdownValue, setCountdownValue] = useState(3);
  const [config, setConfig] = useState<WorkingMemoryConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

  // Timing refs
  const sequenceStartedAtRef = useRef<number>(0);
  const responseStartedAtRef = useRef<number | null>(null);
  const responseTapsRef = useRef<WMTapRecord[]>([]);
  
  const playbackTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const isSavingRef = useRef(false);
  const savePromiseRef = useRef<Promise<any> | null>(null);
  const lastTapRef = useRef(0);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const countdownScale = useRef(new Animated.Value(0.5)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const feedbackOpacity = useRef(new Animated.Value(0)).current;

  // Audio
  const bgMusic = useAudioPlayer(require('../../../assets/sounds/working-memory-bg-music.mp3'));
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Generate sequences on mount
  useEffect(() => {
    async function loadConfig() {
      if (!user || !assessmentId) return;
      try {
        const data = await getAdhdAssessment(user.uid, assessmentId);
        if (!data) throw new Error("Assessment not found");

        if (data.games?.workingMemory?.config) {
          // Resume case
          const loadedConfig = data.games.workingMemory.config as WorkingMemoryConfig;
          setConfig(loadedConfig);
          setPracticeSequences(generateWMPracticeSequences(loadedConfig.sequenceLength, loadedConfig.practiceRoundCount));
          const sequences = Array.from({ length: loadedConfig.measuredRoundCount }, () =>
            generateWMSequence(loadedConfig.sequenceLength, MEMORY_PADS.map(p => p.id))
          );
          setTaskSequences(sequences);
          return;
        }

        // New task case
        if (!data.childAge) throw new Error("No childAge found in assessment");
        const ageBand = getAgeBand(data.childAge);
        const newConfig = getWorkingMemoryConfig(ageBand);
        setConfig(newConfig);
        setPracticeSequences(generateWMPracticeSequences(newConfig.sequenceLength, newConfig.practiceRoundCount));
        const sequences = Array.from({ length: newConfig.measuredRoundCount }, () =>
          generateWMSequence(newConfig.sequenceLength, MEMORY_PADS.map(p => p.id))
        );
        setTaskSequences(sequences);
      } catch (err: any) {
        setConfigError(err.message || "Failed to load task configuration.");
      }
    }
    loadConfig();
  }, [user, assessmentId]);

  // Fade content on phase change
  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 8, useNativeDriver: true }),
    ]).start();
  }, [phase]);

  const clearPlaybackTimers = () => {
    playbackTimersRef.current.forEach(clearTimeout);
    playbackTimersRef.current = [];
  };

  useEffect(() => {
    if (phase === 'practice') {
      startRound(practiceSequences[practiceIndex]);
    } else if (phase === 'countdown') {
      runCountdown();
    } else if (phase === 'task') {
      startRound(taskSequences[taskIndex]);
    } else if (phase === 'completed') {
      handleCompleteTask();
    }
    
    return () => {
      clearPlaybackTimers();
    };
  }, [phase, practiceIndex, taskIndex]);

  const fadeAudioVolume = (targetVolume: number, duration: number = 1500) => {
    if (!bgMusic) return;
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);

    const steps = 30;
    const stepDuration = duration / steps;
    const startVolume = bgMusic.volume;
    const volumeDiff = targetVolume - startVolume;
    let currentStep = 0;

    if (targetVolume > 0 && !bgMusic.playing) {
      bgMusic.play();
    }

    fadeIntervalRef.current = setInterval(() => {
      currentStep++;
      const nextVol = startVolume + (volumeDiff * (currentStep / steps));
      bgMusic.volume = Math.max(0, Math.min(1, nextVol));

      if (currentStep >= steps) {
        if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
        if (targetVolume === 0) bgMusic.pause();
      }
    }, stepDuration);
  };

  useEffect(() => {
    if (!bgMusic) return;
    bgMusic.loop = true;

    if (['intro', 'instructions', 'practice_intro', 'practice', 'practice_feedback', 'ready'].includes(phase)) {
      if (!bgMusic.playing) {
        bgMusic.volume = 0.05;
        bgMusic.play();
      }
    } else if (phase === 'countdown') {
      fadeAudioVolume(0, 1500);
    } else if (phase === 'task') {
      bgMusic.pause();
      bgMusic.volume = 0;
    } else if (phase === 'completed') {
      fadeAudioVolume(0.05, 1500);
    }
  }, [phase, bgMusic]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (!bgMusic) return;
      if (nextAppState.match(/inactive|background/)) {
        bgMusic.pause();
      } else if (nextAppState === 'active') {
        if (phase !== 'task' && phase !== 'countdown') {
          bgMusic.play();
        }
      }
    });
    return () => subscription.remove();
  }, [phase, bgMusic]);

  useEffect(() => {
    return () => {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      if (bgMusic) bgMusic.pause();
    };
  }, [bgMusic]);

  const playGameSound = async (type: 'correct' | 'incorrect') => {
    try {
      const p = createAudioPlayer(SOUNDS[type]);
      p.play();
      setTimeout(() => p.release(), 1000);
    } catch (e) {}
  };

  // ── Round Engine (Practice & Task) ───────────────────────────────────────
  
  const startRound = (sequence: string[]) => {
    clearPlaybackTimers();
    setCurrentSequence(sequence);
    setResponseSequence([]);
    setPracticeFeedback(null);
    responseTapsRef.current = [];
    responseStartedAtRef.current = null;
    
    // Brief delay before playback
    const t0 = setTimeout(() => {
      playSequence(sequence);
    }, 1000);
    playbackTimersRef.current.push(t0);

    if (phase === 'task') {
      Animated.timing(progressAnim, {
        toValue: taskIndex / config!.measuredRoundCount,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  };

  const playSequence = (sequence: string[]) => {
    setIsPlayback(true);
    sequenceStartedAtRef.current = Date.now();
    let delay = 0;

    sequence.forEach((padId, i) => {
      // Turn on pad
      const tOn = setTimeout(() => {
        setActivePadId(padId);
      }, delay);
      playbackTimersRef.current.push(tOn);

      delay += config!.highlightDurationMs;

      // Turn off pad
      const tOff = setTimeout(() => {
        setActivePadId(null);
      }, delay);
      playbackTimersRef.current.push(tOff);

      delay += config!.gapBetweenHighlightsMs;
    });

    // End playback
    const tEnd = setTimeout(() => {
      setIsPlayback(false);
    }, delay);
    playbackTimersRef.current.push(tEnd);
  };

  const handlePadTap = (padId: string) => {
    if (isPlayback) return;
    if (responseSequence.length >= config!.sequenceLength) return;

    const now = Date.now();
    if (now - lastTapRef.current < config!.responseTapDebounceMs) return;
    lastTapRef.current = now;

    if (responseStartedAtRef.current === null) {
      responseStartedAtRef.current = now;
    }

    const tapIndex = responseSequence.length;
    
    responseTapsRef.current.push({
      padId,
      tapIndex,
      tappedAt: now,
      latencyFromResponseStartMs: now - responseStartedAtRef.current,
    });

    const newResponse = [...responseSequence, padId];
    setResponseSequence(newResponse);

    // Visual feedback for tap
    setActivePadId(padId);
    setTimeout(() => {
      setActivePadId(null);
    }, 150);
    
    if (phase === 'task') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } else {
      // Minimal tap sound in practice? Haptics is better to not confuse with correct/incorrect
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }

    if (newResponse.length === config!.sequenceLength) {
      // Sequence completed
      endRound(newResponse);
    }
  };

  const endRound = (finalResponse: string[]) => {
    const isPractice = phase === 'practice';
    const roundIndex = isPractice ? practiceIndex : taskIndex;
    const now = Date.now();

    let correctCount = 0;
    let firstErrorIndex: number | null = null;
    let isCorrect = true;

    for (let i = 0; i < currentSequence.length; i++) {
      if (finalResponse[i] === currentSequence[i]) {
        correctCount++;
      } else {
        isCorrect = false;
        if (firstErrorIndex === null) firstErrorIndex = i;
      }
    }

    const roundData: WMRoundRecord = {
      roundIndex,
      shownSequence: currentSequence,
      responseSequence: finalResponse,
      sequenceLength: currentSequence.length,
      correct: isCorrect,
      correctPositionCount: correctCount,
      firstErrorIndex,
      sequenceStartedAt: sequenceStartedAtRef.current,
      responseStartedAt: responseStartedAtRef.current,
      responseCompletedAt: now,
      totalResponseTimeMs: responseStartedAtRef.current ? now - responseStartedAtRef.current : null,
      firstTapLatencyMs: responseTapsRef.current[0] ? responseTapsRef.current[0].latencyFromResponseStartMs : null,
      responseTaps: [...responseTapsRef.current],
    };

    if (isPractice) {
      setPracticeRounds(prev => [...prev, roundData]);
      if (isCorrect) {
        setPracticeFeedback('correct');
        playGameSound('correct');
      } else {
        setPracticeFeedback('incorrect');
        playGameSound('incorrect');
      }
      
      showPracticeFeedbackBubble();

      setTimeout(() => {
        if (practiceIndex + 1 < practiceSequences.length) {
          setPracticeIndex(practiceIndex + 1);
        } else {
          setPhase('practice_feedback');
        }
      }, 2000);
    } else {
      setTaskRounds(prev => [...prev, roundData]);
      
      if (isCorrect) {
        playGameSound('correct');
      } else {
        playGameSound('incorrect');
      }
      
      // Neutral transition
      setTimeout(() => {
        if (taskIndex + 1 < taskSequences.length) {
          setTaskIndex(taskIndex + 1);
        } else {
          setPhase('completed');
        }
      }, 500);
    }
  };

  const showPracticeFeedbackBubble = () => {
    feedbackOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(feedbackOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(1200),
      Animated.timing(feedbackOpacity, { toValue: 0, duration: 200, useNativeDriver: true })
    ]).start();
  };

  // ── Countdown ────────────────────────────────────────────────────────────
  const runCountdown = () => {
    let count = config!.countdownDuration;
    setCountdownValue(count);

    const animateNum = () => {
      countdownScale.setValue(0.4);
      fadeAnim.setValue(0);
      Animated.parallel([
        Animated.spring(countdownScale, { toValue: 1, tension: 180, friction: 6, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    };

    animateNum();

    const interval = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdownValue(count);
        animateNum();
      } else {
        clearInterval(interval);
        setPhase('task');
      }
    }, 1000);
  };

  const handleCompleteTask = async () => {
    Animated.timing(progressAnim, { toValue: 1, duration: 300, useNativeDriver: false }).start();
    if (!user || !assessmentId || !config || isSavingRef.current) return;
    isSavingRef.current = true;

    savePromiseRef.current = (async () => {
      try {
        const metrics = calculateWMMetrics(taskRounds);
        await completeWorkingMemoryTask(user.uid, assessmentId, config, metrics, taskRounds);

        // Fetch assessment and questionnaire scoring to construct complete ADHDResult
        const aData = await getAdhdAssessment(user.uid, assessmentId);
        const attMetrics = aData?.games?.attention?.metrics;

        let inattentionAvg: number | undefined;
        let hyperactivityAvg: number | undefined;
        let combinedAvg: number | undefined;
        let informantUsed = aData?.informantType || 'parent';
        if (informantUsed === 'parent+teacher') informantUsed = 'parent';

        try {
          const iSnap = await getDoc(
            doc(db, 'users', user.uid, 'assessments', assessmentId, 'informants', informantUsed)
          );
          if (iSnap.exists()) {
            const scoring = iSnap.data()?.questionnaire?.scoring;
            if (scoring) {
              inattentionAvg = scoring.inattentionAverage;
              hyperactivityAvg = scoring.hyperactivityImpulsivityAverage;
              combinedAvg = scoring.combinedAverage;
            }
          }
        } catch (err) {
          console.warn('Could not fetch informant scoring', err);
        }

        const memoryAccuracy = Math.round((metrics.positionAccuracy || metrics.sequenceAccuracy || 0) * 100);
        const avgReactionTime = Math.round(attMetrics?.meanReactionTimeMs || metrics?.meanResponseCompletionTimeMs || 380);
        const missedTaps = attMetrics?.omissionErrors ?? attMetrics?.commissionErrors ?? (config?.measuredRoundCount ? config.measuredRoundCount - metrics.correctSequences : 0);

        const isHighRisk = (combinedAvg !== undefined && combinedAvg >= 1.0) ||
                           (inattentionAvg !== undefined && inattentionAvg >= 1.5) ||
                           (hyperactivityAvg !== undefined && hyperactivityAvg >= 1.5) ||
                           memoryAccuracy < 50;

        const focusInsights: string[] = [];
        if (inattentionAvg !== undefined && inattentionAvg >= 1.0) {
          focusInsights.push('Observer noted frequent challenges with sustained attention and focus.');
        }
        if (hyperactivityAvg !== undefined && hyperactivityAvg >= 1.0) {
          focusInsights.push('Elevated motor activity and impulse control challenges noted.');
        }
        if (memoryAccuracy < 70) {
          focusInsights.push(`Visual working memory accuracy was ${memoryAccuracy}%, indicating potential difficulty with multi-step sequential recall.`);
        } else {
          focusInsights.push('Demonstrated solid visual working memory during sequential recall tasks.');
        }
        if (missedTaps > 2) {
          focusInsights.push(`${missedTaps} missed or off-target responses recorded during rapid-response segments.`);
        }

        const rawScore = combinedAvg !== undefined 
          ? Math.max(0, Math.round(((combinedAvg + 3) / 6) * 100))
          : Math.round((memoryAccuracy + (100 - Math.min(100, missedTaps * 15))) / 2);

        const assignedChildId = aData?.childId || currentChildId || undefined;

        const finalAdhdResult: ADHDResult = {
          disorder: 'adhd',
          riskLevel: isHighRisk ? 'High' : 'Low',
          score: rawScore,
          avgReactionTime,
          missedTaps,
          memoryAccuracy,
          focusInsights,
          date: new Date().toISOString(),
          childId: assignedChildId,
        };

        const resultToSave = Object.fromEntries(
          Object.entries(finalAdhdResult as any).filter(([, v]) => v !== undefined)
        ) as any;
        await saveTestResult(user.uid, resultToSave);
        addTestResult(finalAdhdResult);
        setLatestResult(finalAdhdResult);
      } catch (e) {
        console.error('Error saving WM task / ADHD result:', e);
      }
    })();
  };

  const handleBeginTask = async () => {
    if (user && assessmentId && config) startWorkingMemoryTask(user.uid, assessmentId, config).catch(console.error);
    setPhase('countdown');
  };

  // ═════════════════════════════════════════════════════════════════════════
  // RENDER PHASES
  // ═════════════════════════════════════════════════════════════════════════

  // ── INTRO ────────────────────────────────────────────────────────────────
  if (phase === 'intro') {
    return (
      <View style={s.whiteRoot}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
          <View style={s.navBar}>
            <TouchableOpacity onPress={() => {
              if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
              try { if (bgMusic) bgMusic.pause(); } catch(e) {}
              router.back();
            }} style={s.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color="#111" />
            </TouchableOpacity>
            <Text style={s.navTitle}>Working Memory</Text>
            <View style={s.navSpacer} />
          </View>
        </View>

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={s.introIcon}>
            <Ionicons name="images" size={44} color={GREEN} />
          </View>
          <Text style={s.pageTitle}>Memory Sequence</Text>
          <Text style={s.pageSub}>A short activity that measures visual sequence recall.</Text>

          <View style={s.infoBanner}>
            <Ionicons name="time-outline" size={20} color={GREEN} />
            <Text style={s.infoBannerText}>Takes about 2 minutes. Find a quiet spot.</Text>
          </View>
          <View style={s.infoBanner}>
            <Ionicons name="information-circle-outline" size={20} color={GREEN} />
            <Text style={s.infoBannerText}>You'll practice first, then do the real activity. Practice won't be scored.</Text>
          </View>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            {configError ? (
              <View style={{ padding: 16, backgroundColor: '#FFEBEB', borderRadius: 12 }}>
                <Text style={{ color: '#C06060', textAlign: 'center', fontWeight: 'bold' }}>{configError}</Text>
              </View>
            ) : !config ? (
              <View style={{ padding: 16 }}>
                <Text style={{ textAlign: 'center', color: '#888' }}>Loading configuration...</Text>
              </View>
            ) : (
              <TouchableOpacity style={s.ctaBtn} activeOpacity={0.85} onPress={() => setPhase('instructions')}>
                <Text style={s.ctaBtnText}>Let's Begin</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFF" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  }

  // ── INSTRUCTIONS ─────────────────────────────────────────────────────────
  if (phase === 'instructions') {
    return (
      <View style={s.themeRoot}>
        <StatusBar style="dark" />
        <LinearGradient colors={[THEME.bgTop, THEME.bgBottom]} style={StyleSheet.absoluteFill} />

        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20 }}>
          <TouchableOpacity onPress={() => {
              if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
              try { if (bgMusic) bgMusic.pause(); } catch(e) {}
              router.back();
            }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color={THEME.textPrimary} />
          </TouchableOpacity>
        </View>

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Text style={s.themeTitle}>How to play</Text>
          <Text style={[s.themeSub, { marginBottom: 32 }]}>You will see several memory pads on screen.</Text>

          <View style={s.instrRow}>
            <View style={s.instrIconWrap}>
              <Ionicons name="eye" size={44} color={GREEN} />
            </View>
            <View style={s.instrTextBlock}>
              <Text style={s.instrTitle}>1. Watch carefully</Text>
              <Text style={s.instrDesc}>The pads will light up one by one in a specific order.</Text>
            </View>
          </View>

          <View style={s.instrRow}>
            <View style={s.instrIconWrap}>
              <Ionicons name="hand-right" size={44} color={GREEN} />
            </View>
            <View style={s.instrTextBlock}>
              <Text style={s.instrTitle}>2. Repeat the order</Text>
              <Text style={s.instrDesc}>When they finish, tap the pads in the EXACT SAME order.</Text>
            </View>
          </View>

          <Text style={s.instrHint}>It's a game of "Follow the Leader".</Text>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.ctaBtn} activeOpacity={0.85} onPress={() => { setPracticeIndex(0); setPracticeRounds([]); setPhase('practice'); }}>
              <Text style={s.ctaBtnText}>Start Practice</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // ── PAD RENDERER ─────────────────────────────────────────────────────────
  const renderPads = () => {
    return (
      <View style={s.padGrid}>
        <View style={s.padRow}>
          <PadButton pad={MEMORY_PADS[0]} activeId={activePadId} onPress={() => handlePadTap(MEMORY_PADS[0].id)} disabled={isPlayback} />
          <PadButton pad={MEMORY_PADS[1]} activeId={activePadId} onPress={() => handlePadTap(MEMORY_PADS[1].id)} disabled={isPlayback} />
        </View>
        <View style={s.padRow}>
          <PadButton pad={MEMORY_PADS[2]} activeId={activePadId} onPress={() => handlePadTap(MEMORY_PADS[2].id)} disabled={isPlayback} />
          <PadButton pad={MEMORY_PADS[3]} activeId={activePadId} onPress={() => handlePadTap(MEMORY_PADS[3].id)} disabled={isPlayback} />
          <PadButton pad={MEMORY_PADS[4]} activeId={activePadId} onPress={() => handlePadTap(MEMORY_PADS[4].id)} disabled={isPlayback} />
        </View>
      </View>
    );
  };

  // ── PRACTICE ───────────────────────────────────────────────────────────
  if (phase === 'practice') {
    return (
      <View style={s.themeRoot}>
        <StatusBar style="dark" />
        <LinearGradient colors={[THEME.bgTop, THEME.bgBottom]} style={StyleSheet.absoluteFill} />

        <View style={[s.taskTopBar, { paddingTop: insets.top + 8 }]}>
          <Text style={s.practiceLabel}>Practice</Text>
          <Text style={s.practiceCounter}>{practiceIndex + 1} / {practiceSequences.length}</Text>
        </View>

        <View style={s.tapArea}>
          {renderPads()}

          <Animated.View style={[s.feedbackBubble, { opacity: feedbackOpacity, transform: [{ translateY: feedbackOpacity.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]} pointerEvents="none">
            {practiceFeedback === 'correct' && <Text style={s.feedbackTextCorrect}>Perfect sequence!</Text>}
            {practiceFeedback === 'incorrect' && <Text style={s.feedbackTextIncorrect}>Almost! Watch the order carefully.</Text>}
          </Animated.View>
        </View>

        <View style={[s.hintBar, { paddingBottom: insets.bottom || 16 }]}>
          <Text style={s.hintText}>
            {isPlayback ? 'Watch the order...' : 'Now tap them in the same order.'}
          </Text>
        </View>
      </View>
    );
  }

  // ── PRACTICE FEEDBACK ──────────────────────────────────────────────────
  if (phase === 'practice_feedback') {
    const correctCount = practiceRounds.filter(r => r.correct).length;
    const totalCount = practiceRounds.length;

    return (
      <View style={s.themeRoot}>
        <StatusBar style="dark" />
        <LinearGradient colors={[THEME.bgTop, THEME.bgBottom]} style={StyleSheet.absoluteFill} />

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }], paddingTop: insets.top }]}>
          <View style={s.themeIconCircle}>
            <Ionicons name="checkmark-circle-outline" size={52} color={GREEN} />
          </View>
          <Text style={s.themeTitle}>Nice work!</Text>
          <Text style={s.themeSub}>{correctCount} of {totalCount} correct in practice.</Text>

          <View style={s.themeInfoCard}>
            <Ionicons name="information-circle-outline" size={18} color={THEME.textSecondary} />
            <Text style={s.themeInfoText}>
              Now the real activity begins — {config?.measuredRoundCount} rounds. Remember the sequence!
            </Text>
          </View>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.ctaBtn} activeOpacity={0.85} onPress={() => setPhase('ready')}>
              <Text style={s.ctaBtnText}>I'm Ready</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // ── READY ──────────────────────────────────────────────────────────────
  if (phase === 'ready') {
    return (
      <View style={s.themeRoot}>
        <StatusBar style="dark" />
        <LinearGradient colors={[THEME.bgTop, THEME.bgBottom]} style={StyleSheet.absoluteFill} />

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Ionicons name="apps" size={64} color={GREEN} style={{ marginBottom: 24 }} />
          <Text style={s.themeTitle}>Ready?</Text>
          <Text style={s.themeSub}>Watch the sequence carefully, then repeat it.</Text>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.ctaBtn} activeOpacity={0.85} onPress={handleBeginTask}>
              <Text style={s.ctaBtnText}>Start Activity</Text>
              <Ionicons name="play" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // ── COUNTDOWN ──────────────────────────────────────────────────────────
  if (phase === 'countdown') {
    return (
      <View style={s.themeRoot}>
        <StatusBar style="dark" />
        <LinearGradient colors={[THEME.bgTop, THEME.bgBottom]} style={StyleSheet.absoluteFill} />
        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ scale: countdownScale }] }]}>
          <Text style={s.countdownNum}>{countdownValue}</Text>
        </Animated.View>
      </View>
    );
  }

  // ── ACTUAL TASK ────────────────────────────────────────────────────────
  if (phase === 'task') {
    return (
      <View style={s.themeRoot}>
        <StatusBar style="dark" />
        <LinearGradient colors={[THEME.bgTop, THEME.bgBottom]} style={StyleSheet.absoluteFill} />

        <View style={[s.progressTrack, { marginTop: insets.top + 6 }]}>
          <Animated.View style={[s.progressFill, { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>

        <View style={s.tapArea}>
          {renderPads()}
        </View>

        <View style={[s.hintBar, { paddingBottom: insets.bottom || 16 }]}>
          <Text style={s.hintText}>
            {isPlayback ? 'Watch the order...' : 'Now tap them in the same order.'}
          </Text>
        </View>
      </View>
    );
  }

  // ── COMPLETED ────────────────────────────────────────────────────────────
  if (phase === 'completed') {
    const correctSequences = taskRounds.filter(r => r.correct).length;

    return (
      <View style={s.whiteRoot}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top }} />

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={s.successIcon}>
            <Ionicons name="checkmark-circle-outline" size={64} color={GREEN} />
          </View>
          <Text style={s.pageTitle}>Memory Activity Complete</Text>
          <Text style={s.pageSub}>Great — your responses have been saved.</Text>

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 32, marginBottom: 20 }}>
            <View style={s.statBubble}>
              <Text style={[s.statValue, { color: GREEN }]}>{config?.measuredRoundCount}</Text>
              <Text style={s.statLabel}>rounds completed</Text>
            </View>
            <View style={s.statBubble}>
              <Text style={[s.statValue, { color: GREEN }]}>{correctSequences}</Text>
              <Text style={s.statLabel}>perfect sequences</Text>
            </View>
          </View>

          <View style={s.infoBanner}>
            <Ionicons name="time-outline" size={20} color={GREEN} />
            <Text style={s.infoBannerText}>The remaining stages — Functional Impact — will be available in a future update.</Text>
          </View>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.ctaBtn} activeOpacity={0.85} onPress={async () => {
              if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
              try { if (bgMusic) bgMusic.pause(); } catch(e) {}
              if (savePromiseRef.current) {
                try { await savePromiseRef.current; } catch (e) {}
              }
              router.replace('/results/adhd' as any);
            }}>
              <Text style={s.ctaBtnText}>View Results</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

// ── SUBCOMPONENTS ────────────────────────────────────────────────────────────
function PadButton({ pad, activeId, onPress, disabled }: { pad: any, activeId: string | null, onPress: () => void, disabled: boolean }) {
  const isActive = pad.id === activeId;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isActive) {
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.05, duration: 100, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 200, useNativeDriver: true })
      ]).start();
    }
  }, [isActive]);

  return (
    <TouchableOpacity activeOpacity={0.9} onPressIn={onPress} disabled={disabled}>
      <Animated.View style={[s.padContainer, { backgroundColor: isActive ? pad.activeColor : pad.color, transform: [{ scale }], shadowOpacity: isActive ? 0.3 : 0.1, shadowRadius: isActive ? 12 : 6 }]}>
        <Ionicons name={pad.icon} size={48} color={isActive ? '#FFFFFF' : 'rgba(255,255,255,0.85)'} />
      </Animated.View>
    </TouchableOpacity>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// STYLES
// ═════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  whiteRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  themeRoot: { flex: 1, backgroundColor: THEME.bgTop },

  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaBtn: { backgroundColor: GREEN, borderRadius: 24, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },

  introIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  pageTitle: { fontSize: 26, fontWeight: '800', color: '#1A1A1A', textAlign: 'center', letterSpacing: -0.5, marginBottom: 10 },
  pageSub: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 20, paddingHorizontal: 4 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 16, gap: 12, width: '100%', marginBottom: 12 },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: GREEN, lineHeight: 20 },
  successIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  statBubble: { alignItems: 'center', marginBottom: 20 },
  statValue: { fontSize: 36, fontWeight: '800', color: GREEN, letterSpacing: -1 },
  statLabel: { fontSize: 14, fontWeight: '500', color: '#888', marginTop: 2 },

  instrRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginBottom: 32, width: '100%', paddingHorizontal: 8 },
  instrIconWrap: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  instrTextBlock: { flex: 1 },
  instrTitle: { fontSize: 20, fontWeight: '700', color: THEME.textPrimary, marginBottom: 4 },
  instrDesc: { fontSize: 14, fontWeight: '500', color: THEME.textSecondary, lineHeight: 20 },
  instrHint: { fontSize: 14, fontWeight: '600', color: THEME.textSecondary, textAlign: 'center', marginTop: 8 },

  themeIconCircle: { width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(25,100,80,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  themeTitle: { fontSize: 28, fontWeight: '800', color: THEME.textPrimary, textAlign: 'center', letterSpacing: -0.5, marginBottom: 10 },
  themeSub: { fontSize: 15, color: THEME.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  themeInfoCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(0,0,0,0.05)', borderRadius: 14, padding: 16, gap: 12, width: '100%' },
  themeInfoText: { flex: 1, fontSize: 13, fontWeight: '500', color: THEME.textSecondary, lineHeight: 19 },

  taskTopBar: { paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  practiceLabel: { fontSize: 14, fontWeight: '700', color: GREEN },
  practiceCounter: { fontSize: 14, fontWeight: '600', color: THEME.textSecondary },
  tapArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  
  padGrid: { width: '100%', alignItems: 'center', justifyContent: 'center', gap: 16 },
  padRow: { flexDirection: 'row', gap: 16, justifyContent: 'center' },
  padContainer: { width: 90, height: 90, borderRadius: 24, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 8 },

  feedbackBubble: { position: 'absolute', top: '15%', alignItems: 'center', justifyContent: 'center', width: '100%' },
  feedbackTextCorrect: { fontSize: 28, fontWeight: '800', color: GREEN },
  feedbackTextIncorrect: { fontSize: 28, fontWeight: '800', color: '#E57373' },
  hintBar: { paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center' },
  hintText: { fontSize: 18, fontWeight: '600', color: THEME.textSecondary },

  progressTrack: { height: 4, backgroundColor: 'rgba(0,0,0,0.06)', marginHorizontal: 24, borderRadius: 2 },
  progressFill: { height: '100%', backgroundColor: GREEN, borderRadius: 2 },

  countdownNum: { fontSize: 96, fontWeight: '800', color: GREEN, letterSpacing: -2 },
});
