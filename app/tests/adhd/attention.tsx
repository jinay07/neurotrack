import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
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
  startAttentionTask,
  completeAttentionTask,
  getAdhdAssessment,
} from '../../../services/firebase/assessment';
import {
  getAttentionTaskConfig,
  AttentionTaskConfig,
  generateTrialSequence,
  generatePracticeSequence,
  calculateMetrics,
  TrialRecord,
} from '../../../constants/attentionTask';
import { getAgeBand } from '../../../constants/ageBands';

const { width: SW, height: SH } = Dimensions.get('window');
const GREEN = '#196450';

const SOUNDS = {
  go: require('../../../assets/sounds/star-pop.mp3'),
  nogo: require('../../../assets/sounds/moon-wait.wav'),
};

// Galaxy palette — task-specific, used only during active gameplay
const GALAXY = {
  bg1: '#0B0D1A',
  bg2: '#141833',
  bg3: '#1A1F40',
  starGold: '#FFD966',
  starGlow: 'rgba(255, 217, 102, 0.25)',
  moonSilver: '#B8C4D8',
  moonGlow: 'rgba(184, 196, 216, 0.25)',
  textPrimary: '#EEEEF4',
  textSecondary: '#8A8FA8',
  correctGreen: '#6BAA7A',
  incorrectRed: '#C06060',
};

type Phase =
  | 'intro'
  | 'instructions'
  | 'practice'
  | 'practice_feedback'
  | 'ready'
  | 'countdown'
  | 'task'
  | 'completed';

// ── Background stars (twinkling) ─────────────────────────────────────────────
const STARS: any[] = [];
for (let i = 0; i < 60; i++) {
  let x = 0, y = 0, tooClose = false;
  let attempts = 0;
  do {
    x = Math.random() * 100;
    y = Math.random() * 100;
    tooClose = STARS.some(s => Math.sqrt(Math.pow(s.x - x, 2) + Math.pow(s.y - y, 2)) < 8);
    attempts++;
  } while (tooClose && attempts < 20);

  const isIcon = Math.random() > 0.85; // 15% chance to be a real star shape
  STARS.push({
    id: i,
    x,
    y,
    size: isIcon ? Math.random() * 8 + 6 : Math.random() * 2.5 + 0.5,
    isIcon,
    rotation: Math.random() * 360,
    baseOpacity: Math.random() * 0.4 + 0.1,
    twinkleDelay: Math.random() * 5000,
    twinkleDuration: Math.random() * 3000 + 2000,
  });
}

function TwinklingStar({ s }: { s: typeof STARS[0] }) {
  const opacity = useRef(new Animated.Value(s.baseOpacity)).current;
  
  useEffect(() => {
    const loop = () => {
      Animated.sequence([
        Animated.timing(opacity, { toValue: s.baseOpacity + 0.6, duration: s.twinkleDuration / 2, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: s.baseOpacity, duration: s.twinkleDuration / 2, useNativeDriver: true })
      ]).start(({ finished }) => { if (finished) loop(); });
    };
    const timeout = setTimeout(loop, s.twinkleDelay);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: `${s.x}%` as any,
        top: `${s.y}%` as any,
        opacity,
        transform: [{ rotate: `${s.rotation}deg` }]
      }}
    >
      {s.isIcon ? (
        <Ionicons name="star" size={s.size} color="rgba(255,255,255,0.8)" />
      ) : (
        <View style={{ width: s.size, height: s.size, borderRadius: s.size / 2, backgroundColor: '#FFFFFF' }} />
      )}
    </Animated.View>
  );
}

function StarField() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {STARS.map((s) => <TwinklingStar key={s.id} s={s} />)}
    </View>
  );
}

// ── Meteor Shower (animated background element) ──────────────────────────────
function MeteorShower() {
  const anim = useRef(new Animated.Value(0)).current;
  const [pos, setPos] = useState({ top: 0, left: 0, ltr: true });

  useEffect(() => {
    const loop = () => {
      const ltr = Math.random() > 0.5;
      setPos({ 
        top: Math.random() * 30 - 10, 
        left: ltr ? Math.random() * 30 - 10 : 80 + Math.random() * 20, 
        ltr 
      });
      anim.setValue(0);
      Animated.sequence([
        Animated.delay(Math.random() * 3000 + 2000), // Wait 2-5s
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true })
      ]).start(() => loop());
    };
    loop();
  }, []);

  const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, pos.ltr ? SW * 1.5 : -SW * 1.5] });
  const opacity = anim.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top: `${pos.top}%` as any,
        left: `${pos.left}%` as any,
        width: 140,
        height: 2,
        opacity,
        transform: [
          { rotate: pos.ltr ? '35deg' : '-35deg' },
          { translateX }
        ]
      }}
      pointerEvents="none"
    >
      <LinearGradient
        colors={pos.ltr ? ['rgba(255,255,255,0)', '#FFFFFF'] : ['#FFFFFF', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

// ── GO stimulus: bright 5-pointed star ───────────────────────────────────────
function GoStar({ scale, rotate, offset = { x: 0, y: 0 } }: { scale: Animated.Value, rotate: Animated.Value, offset?: { x: number, y: number } }) {
  const rot = rotate.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] });
  return (
    <Animated.View style={[styles.stimulusWrap, { transform: [{ translateX: offset.x }, { translateY: offset.y }, { scale }, { rotate: rot }] }]}>
      <Ionicons name="star" size={80} color={GALAXY.starGold} />
    </Animated.View>
  );
}

// ── NO-GO stimulus: crescent moon ────────────────────────────────────────────
function NoGoMoon({ scale, rotate, offset = { x: 0, y: 0 } }: { scale: Animated.Value, rotate: Animated.Value, offset?: { x: number, y: number } }) {
  const rot = rotate.interpolate({ inputRange: [0, 1], outputRange: ['90deg', '0deg'] });
  return (
    <Animated.View style={[styles.stimulusWrap, { transform: [{ translateX: offset.x }, { translateY: offset.y }, { scale }, { rotate: rot }] }]}>
      <Ionicons name="moon" size={80} color={GALAXY.moonSilver} />
    </Animated.View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═════════════════════════════════════════════════════════════════════════════

export default function AttentionTaskScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAppStore();
  const { assessmentId } = useLocalSearchParams<{ assessmentId: string }>();

  const [phase, setPhase] = useState<Phase>('intro');
  const [countdownValue, setCountdownValue] = useState(3);
  const [config, setConfig] = useState<AttentionTaskConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

  // Practice
  const [practiceSequence, setPracticeSequence] = useState<('go' | 'nogo')[]>([]);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const [practiceTrials, setPracticeTrials] = useState<TrialRecord[]>([]);
  const [showPracticeStimulus, setShowPracticeStimulus] = useState(false);
  const [practiceFeedback, setPracticeFeedback] = useState<'correct' | 'incorrect' | null>(null);

  // Actual task
  const [taskSequence, setTaskSequence] = useState<('go' | 'nogo')[]>([]);
  const [taskIndex, setTaskIndex] = useState(0);

  useEffect(() => {
    async function loadConfig() {
      if (!user || !assessmentId) return;
      try {
        const data = await getAdhdAssessment(user.uid, assessmentId);
        if (!data) throw new Error("Assessment not found");

        if (data.games?.attention?.config) {
          // Resume case
          const loadedConfig = data.games.attention.config as AttentionTaskConfig;
          setConfig(loadedConfig);
          setPracticeSequence(generatePracticeSequence(loadedConfig.practiceTrialCount));
          setTaskSequence(generateTrialSequence(loadedConfig.goTrialCount, loadedConfig.noGoTrialCount));
          return;
        }

        // New task case
        if (!data.childAge) throw new Error("No childAge found in assessment");
        const ageBand = getAgeBand(data.childAge);
        const newConfig = getAttentionTaskConfig(ageBand);
        setConfig(newConfig);
        setPracticeSequence(generatePracticeSequence(newConfig.practiceTrialCount));
        setTaskSequence(generateTrialSequence(newConfig.goTrialCount, newConfig.noGoTrialCount));
      } catch (err: any) {
        setConfigError(err.message || "Failed to load task configuration.");
      }
    }
    loadConfig();
  }, [user, assessmentId]);
  const [taskTrials, setTaskTrials] = useState<TrialRecord[]>([]);
  const [showStimulus, setShowStimulus] = useState(false);
  const [stimulusOffset, setStimulusOffset] = useState({ x: 0, y: 0 });

  // Timing refs
  const stimulusShownAtRef = useRef(0);
  const respondedRef = useRef(false);
  const trialTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSavingRef = useRef(false);
  const lastTapRef = useRef(0);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const stimulusScale = useRef(new Animated.Value(0)).current;
  const stimulusRotate = useRef(new Animated.Value(0)).current;
  const countdownScale = useRef(new Animated.Value(0.5)).current;
  const feedbackOpacity = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // ── Audio ──────────────────────────────────────────────────────────────
  const bgMusic = useAudioPlayer(require('../../../assets/sounds/attention-bg-music.mp3'));

  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (bgMusic) bgMusic.loop = true;
  }, [bgMusic]);

  const fadeAudioVolume = useCallback((targetVolume: number, durationMs: number) => {
    if (!bgMusic) return;
    if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    
    const startVolume = bgMusic.volume;
    const steps = 20;
    const stepDuration = durationMs / steps;
    const volumeStep = (targetVolume - startVolume) / steps;
    let currentStep = 0;
    
    fadeIntervalRef.current = setInterval(() => {
      currentStep++;
      if (currentStep >= steps) {
        bgMusic.volume = targetVolume;
        if (targetVolume === 0) bgMusic.pause();
        if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      } else {
        bgMusic.volume = startVolume + (volumeStep * currentStep);
      }
    }, stepDuration);
  }, [bgMusic]);

  // Phase-based audio control
  useEffect(() => {
    if (!bgMusic) return;
    
    if (['intro', 'instructions', 'practice', 'practice_feedback', 'ready'].includes(phase)) {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      bgMusic.volume = 0.18;
      if (!bgMusic.playing) bgMusic.play();
    } else if (phase === 'countdown') {
      fadeAudioVolume(0, 1500);
    } else if (phase === 'task') {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      bgMusic.volume = 0;
      bgMusic.pause();
    } else if (phase === 'completed') {
      bgMusic.play();
      fadeAudioVolume(0.18, 1500);
    }
  }, [phase, bgMusic, fadeAudioVolume]);

  // AppState interruption handling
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

  // Cleanup fade interval and pause audio on unmount
  useEffect(() => {
    return () => {
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
      if (bgMusic) bgMusic.pause();
    };
  }, [bgMusic]);

  const playGameSound = async (type: 'go' | 'nogo') => {
    try {
      if (type === 'go') {
        const p = createAudioPlayer(SOUNDS.go);
        p.play();
        setTimeout(() => p.release(), 1000);
      } else if (type === 'nogo') {
        const p = createAudioPlayer(SOUNDS.nogo);
        p.play();
        setTimeout(() => p.release(), 1000);
      } else {
        Haptics.impactAsync(type === 'go' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
      }
    } catch (e) {}
  };

  // ── Animation helpers ──────────────────────────────────────────────────
  const animatePhaseIn = useCallback(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 100, friction: 10, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const animateStimulusIn = useCallback(() => {
    stimulusScale.setValue(0.1);
    stimulusRotate.setValue(0);
    Animated.parallel([
      Animated.spring(stimulusScale, { toValue: 1, tension: 120, friction: 6, useNativeDriver: true }),
      Animated.spring(stimulusRotate, { toValue: 1, tension: 80, friction: 6, useNativeDriver: true })
    ]).start();
  }, [stimulusScale, stimulusRotate]);

  const animateStimulusOut = useCallback(() => {
    Animated.spring(stimulusScale, { toValue: 0, tension: 350, friction: 15, useNativeDriver: true }).start();
  }, [stimulusScale]);

  const animateCountdownPulse = useCallback(() => {
    countdownScale.setValue(0.4);
    Animated.spring(countdownScale, { toValue: 1, tension: 180, friction: 6, useNativeDriver: true }).start();
  }, [countdownScale]);

  const flashPracticeFeedback = useCallback(() => {
    feedbackOpacity.setValue(1);
    Animated.timing(feedbackOpacity, { toValue: 0, duration: 800, useNativeDriver: true }).start();
  }, [feedbackOpacity]);

  // Cleanup
  useEffect(() => () => {
    if (trialTimerRef.current) clearTimeout(trialTimerRef.current);
    if (isiTimerRef.current) clearTimeout(isiTimerRef.current);
  }, []);

  // Phase entrance animations
  useEffect(() => {
    if (['intro', 'instructions', 'practice_feedback', 'ready', 'completed'].includes(phase)) {
      animatePhaseIn();
    }
  }, [phase, animatePhaseIn]);

  // ── COUNTDOWN ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'countdown' || !config) return;
    setCountdownValue(config.countdownDuration);
    animateCountdownPulse();

    let current = config.countdownDuration;
    const interval = setInterval(() => {
      current--;
      if (current <= 0) { clearInterval(interval); setPhase('task'); return; }
      setCountdownValue(current);
      animateCountdownPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, animateCountdownPulse, config]);

  // ── Practice trial runner ──────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'practice') return;
    if (practiceIndex >= practiceSequence.length) { setPhase('practice_feedback'); return; }
    runPracticeTrial();
  }, [phase, practiceIndex]);

  const runPracticeTrial = () => {
    respondedRef.current = false;
    setPracticeFeedback(null);
    setStimulusOffset({ x: 0, y: 0 }); // centered for practice
    setShowPracticeStimulus(true);
    stimulusShownAtRef.current = Date.now();
    animateStimulusIn();

    trialTimerRef.current = setTimeout(() => {
      const tt = practiceSequence[practiceIndex];
      if (!respondedRef.current) {
        const correct = tt === 'nogo';
        setPracticeTrials((p) => [...p, { trialIndex: practiceIndex, trialType: tt, stimulusShownAt: stimulusShownAtRef.current, responseAt: null, reactionTimeMs: null, responded: false, correct }]);
        showPracticeFB(correct);
      }
      setShowPracticeStimulus(false);
      isiTimerRef.current = setTimeout(() => setPracticeIndex((i) => i + 1), config!.interStimulusIntervalMs);
    }, config!.stimulusDurationMs);
  };

  const handlePracticeTap = () => {
    if (!showPracticeStimulus || respondedRef.current) return;
    const now = Date.now();
    if (now - lastTapRef.current < config!.tapDebounceMs) return;
    lastTapRef.current = now;
    respondedRef.current = true;

    const rt = now - stimulusShownAtRef.current;
    const tt = practiceSequence[practiceIndex];
    const correct = tt === 'go';
    setPracticeTrials((p) => [...p, { trialIndex: practiceIndex, trialType: tt, stimulusShownAt: stimulusShownAtRef.current, responseAt: now, reactionTimeMs: rt, responded: true, correct }]);
    showPracticeFB(correct);
    animateStimulusOut();
    playGameSound(correct ? 'go' : 'nogo');
  };

  const showPracticeFB = (correct: boolean) => {
    setPracticeFeedback(correct ? 'correct' : 'incorrect');
    flashPracticeFeedback();
  };

  // ── Actual task trial runner ───────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'task') return;
    if (taskIndex >= taskSequence.length) { handleTaskComplete(); return; }
    runActualTrial();
  }, [phase, taskIndex]);

  const runActualTrial = () => {
    respondedRef.current = false;
    setStimulusOffset({
      x: (Math.random() - 0.5) * (SW * 0.6),
      y: (Math.random() - 0.5) * (SH * 0.4)
    });
    setShowStimulus(true);
    stimulusShownAtRef.current = Date.now();
    animateStimulusIn();

    Animated.timing(progressAnim, { toValue: (taskIndex + 1) / taskSequence.length, duration: 200, useNativeDriver: false }).start();

    trialTimerRef.current = setTimeout(() => {
      const tt = taskSequence[taskIndex];
      if (!respondedRef.current) {
        const correct = tt === 'nogo';
        setTaskTrials((p) => [...p, { trialIndex: taskIndex, trialType: tt, stimulusShownAt: stimulusShownAtRef.current, responseAt: null, reactionTimeMs: null, responded: false, correct }]);
      }
      setShowStimulus(false);
      isiTimerRef.current = setTimeout(() => setTaskIndex((i) => i + 1), config!.interStimulusIntervalMs);
    }, config!.stimulusDurationMs);
  };

  const handleTaskTap = () => {
    if (!showStimulus || respondedRef.current) return;
    const now = Date.now();
    if (now - lastTapRef.current < config!.tapDebounceMs) return;
    lastTapRef.current = now;
    respondedRef.current = true;

    const rt = now - stimulusShownAtRef.current;
    const tt = taskSequence[taskIndex];
    const correct = tt === 'go';
    setTaskTrials((p) => [...p, { trialIndex: taskIndex, trialType: tt, stimulusShownAt: stimulusShownAtRef.current, responseAt: now, reactionTimeMs: rt, responded: true, correct }]);

    animateStimulusOut();
    playGameSound(correct ? 'go' : 'nogo');
  };

  // ── Task complete ──────────────────────────────────────────────────────
  const handleTaskComplete = async () => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setPhase('completed');
    if (!user || !assessmentId || !config) return;
    try {
      const metrics = calculateMetrics(taskTrials);
      await completeAttentionTask(user.uid, assessmentId, config, metrics, taskTrials);
    } catch (e) { console.error('Failed to save attention task:', e); }
  };

  const handleBeginTask = async () => {
    if (user && assessmentId && config) startAttentionTask(user.uid, assessmentId, config).catch(console.error);
    setPhase('countdown');
  };

  // ═════════════════════════════════════════════════════════════════════════
  // RENDER PHASES
  // ═════════════════════════════════════════════════════════════════════════

  // ── INTRO (NeuroTrack white UI) ────────────────────────────────────────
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
            <Text style={s.navTitle}>Attention Task</Text>
            <View style={s.navSpacer} />
          </View>
        </View>

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={s.introIcon}>
            <Ionicons name="star" size={44} color={GREEN} />
          </View>
          <Text style={s.pageTitle}>Star Catcher</Text>
          <Text style={s.pageSub}>A short activity that measures how quickly and carefully you respond to shapes on screen.</Text>

          <View style={s.infoBanner}>
            <Ionicons name="time-outline" size={20} color={GREEN} />
            <Text style={s.infoBannerText}>Takes about 1–2 minutes. Find a quiet spot.</Text>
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

  // ── INSTRUCTIONS (galaxy preview) ──────────────────────────────────────
  if (phase === 'instructions') {
    return (
      <View style={s.galaxyRoot}>
        <StatusBar style="light" />
        <LinearGradient colors={[GALAXY.bg1, GALAXY.bg2, GALAXY.bg3]} style={StyleSheet.absoluteFill} />
        <StarField />
        <MeteorShower />

        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20 }}>
          <TouchableOpacity onPress={() => {
              if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
              try { if (bgMusic) bgMusic.pause(); } catch(e) {}
              router.back();
            }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color={GALAXY.textPrimary} />
          </TouchableOpacity>
        </View>

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          {/* GO */}
          <View style={s.instrRow}>
            <View style={s.instrIconWrap}>
              <Ionicons name="star" size={44} color={GALAXY.starGold} />
            </View>
            <View style={s.instrTextBlock}>
              <Text style={s.instrTitle}>See a star?</Text>
              <Text style={s.instrDesc}>Tap anywhere on the screen!</Text>
            </View>
          </View>

          {/* NO-GO */}
          <View style={s.instrRow}>
            <View style={s.instrIconWrap}>
              <Ionicons name="moon" size={44} color={GALAXY.moonSilver} />
            </View>
            <View style={s.instrTextBlock}>
              <Text style={s.instrTitle}>See the moon?</Text>
              <Text style={s.instrDesc}>Don't tap — just wait!</Text>
            </View>
          </View>

          <Text style={s.instrHint}>Be quick, but stay careful.</Text>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.galaxyCtaBtn} activeOpacity={0.85} onPress={() => { setPracticeIndex(0); setPracticeTrials([]); setPhase('practice'); }}>
              <Text style={s.galaxyCtaBtnText}>Start Practice</Text>
              <Ionicons name="arrow-forward" size={20} color={GALAXY.starGold} style={{ position: 'absolute', right: 24 }} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // ── PRACTICE ───────────────────────────────────────────────────────────
  if (phase === 'practice') {
    const ct = practiceSequence[practiceIndex];
    return (
      <View style={s.galaxyRoot}>
        <StatusBar style="light" />
        <LinearGradient colors={[GALAXY.bg1, GALAXY.bg2, GALAXY.bg3]} style={StyleSheet.absoluteFill} />
        <StarField />
        <MeteorShower />

        {/* Practice label */}
        <View style={[s.taskTopBar, { paddingTop: insets.top + 8 }]}>
          <Text style={s.practiceLabel}>Practice</Text>
          <Text style={s.practiceCounter}>{practiceIndex + 1} / {practiceSequence.length}</Text>
        </View>

        {/* Full-screen tap area */}
        <TouchableOpacity style={s.tapArea} activeOpacity={1} onPressIn={handlePracticeTap}>
          {showPracticeStimulus && (ct === 'go' ? <GoStar scale={stimulusScale} rotate={stimulusRotate} offset={stimulusOffset} /> : <NoGoMoon scale={stimulusScale} rotate={stimulusRotate} offset={stimulusOffset} />)}

          {/* Practice feedback */}
          <Animated.View style={[s.feedbackBubble, { opacity: feedbackOpacity, transform: [{ translateY: feedbackOpacity.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]} pointerEvents="none">
            {practiceFeedback === 'correct' && <Text style={s.feedbackTextCorrect}>Great Catch!</Text>}
            {practiceFeedback === 'incorrect' && <Text style={s.feedbackTextIncorrect}>Wait for it!</Text>}
          </Animated.View>
        </TouchableOpacity>

        {/* Hint */}
        <View style={[s.hintBar, { paddingBottom: insets.bottom || 16 }]}>
          <Text style={s.hintText}>
            {showPracticeStimulus && ct === 'go' ? 'Tap anywhere!' : showPracticeStimulus && ct === 'nogo' ? 'Don\'t tap!' : 'Get ready…'}
          </Text>
        </View>
      </View>
    );
  }

  // ── PRACTICE FEEDBACK ──────────────────────────────────────────────────
  if (phase === 'practice_feedback') {
    const correctCount = practiceTrials.filter((t) => t.correct).length;
    return (
      <View style={s.galaxyRoot}>
        <StatusBar style="light" />
        <LinearGradient colors={[GALAXY.bg1, GALAXY.bg2, GALAXY.bg3]} style={StyleSheet.absoluteFill} />
        <StarField />
        <MeteorShower />

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }], paddingTop: insets.top }]}>
          <View style={s.galaxyIconCircle}>
            <Ionicons name="checkmark-circle-outline" size={52} color={GALAXY.starGold} />
          </View>
          <Text style={s.galaxyTitle}>Nice work!</Text>
          <Text style={s.galaxySub}>{correctCount} of {practiceTrials.length} correct in practice.</Text>

          <View style={s.galaxyInfoCard}>
            <Ionicons name="information-circle-outline" size={18} color={GALAXY.textSecondary} />
            <Text style={s.galaxyInfoText}>
              Now the real activity begins — {config?.trialCount} rounds. No hints this time. Just focus and respond!
            </Text>
          </View>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.galaxyCtaBtn} activeOpacity={0.85} onPress={() => setPhase('ready')}>
              <Text style={s.galaxyCtaBtnText}>I'm Ready</Text>
              <Ionicons name="arrow-forward" size={20} color={GALAXY.starGold} style={{ position: 'absolute', right: 24 }} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // ── READY ──────────────────────────────────────────────────────────────
  if (phase === 'ready') {
    return (
      <View style={s.galaxyRoot}>
        <StatusBar style="light" />
        <LinearGradient colors={[GALAXY.bg1, GALAXY.bg2, GALAXY.bg3]} style={StyleSheet.absoluteFill} />
        <StarField />
        <MeteorShower />

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <Ionicons name="star" size={64} color={GALAXY.starGold} style={{ marginBottom: 24 }} />
          <Text style={s.galaxyTitle}>Ready?</Text>
          <Text style={s.galaxySub}>Tap when you see a star.{'\n'}Wait when you see the moon.</Text>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.galaxyCtaBtn} activeOpacity={0.85} onPress={handleBeginTask}>
              <Text style={s.galaxyCtaBtnText}>Start Activity</Text>
              <Ionicons name="play" size={20} color={GALAXY.starGold} style={{ position: 'absolute', right: 24 }} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // ── COUNTDOWN ──────────────────────────────────────────────────────────
  if (phase === 'countdown') {
    return (
      <View style={s.galaxyRoot}>
        <StatusBar style="light" />
        <LinearGradient colors={[GALAXY.bg1, GALAXY.bg2, GALAXY.bg3]} style={StyleSheet.absoluteFill} />
        <StarField />
        <MeteorShower />
        <Animated.View style={[s.centered, { transform: [{ scale: countdownScale }] }]}>
          <Text style={s.countdownNum}>{countdownValue}</Text>
        </Animated.View>
      </View>
    );
  }

  // ── ACTUAL TASK ────────────────────────────────────────────────────────
  if (phase === 'task') {
    const ct = taskSequence[taskIndex] ?? 'go';
    return (
      <View style={s.galaxyRoot}>
        <StatusBar style="light" />
        <LinearGradient colors={[GALAXY.bg1, GALAXY.bg2, GALAXY.bg3]} style={StyleSheet.absoluteFill} />
        <StarField />
        <MeteorShower />

        {/* Subtle thin progress at top */}
        <View style={[s.progressTrack, { marginTop: insets.top + 6 }]}>
          <Animated.View style={[s.progressFill, { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>

        {/* Full-screen tap area — tapping anywhere counts */}
        <TouchableOpacity style={s.tapArea} activeOpacity={1} onPressIn={handleTaskTap}>
          {showStimulus && (ct === 'go' ? <GoStar scale={stimulusScale} rotate={stimulusRotate} offset={stimulusOffset} /> : <NoGoMoon scale={stimulusScale} rotate={stimulusRotate} offset={stimulusOffset} />)}
        </TouchableOpacity>
      </View>
    );
  }

  // ── COMPLETED (back to NeuroTrack white UI) ────────────────────────────
  if (phase === 'completed') {
    const correctCount = taskTrials.filter((t) => t.correct).length;
    const incorrectCount = taskTrials.length - correctCount;

    return (
      <View style={s.whiteRoot}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top }} />

        <Animated.View style={[s.centered, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={s.successIcon}>
            <Ionicons name="checkmark-circle-outline" size={64} color={GREEN} />
          </View>
          <Text style={s.pageTitle}>Attention Activity Complete</Text>
          <Text style={s.pageSub}>Great — your responses have been saved.</Text>

          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 32, marginBottom: 20 }}>
            <View style={s.statBubble}>
              <Text style={[s.statValue, { color: GALAXY.correctGreen }]}>{correctCount}</Text>
              <Text style={s.statLabel}>correct</Text>
            </View>
            <View style={s.statBubble}>
              <Text style={[s.statValue, { color: GALAXY.incorrectRed }]}>{incorrectCount}</Text>
              <Text style={s.statLabel}>missed</Text>
            </View>
          </View>

          <View style={s.infoBanner}>
            <Ionicons name="time-outline" size={20} color={GREEN} />
            <Text style={s.infoBannerText}>Your attention scores are saved. Next, we will measure your working memory.</Text>
          </View>
        </Animated.View>

        <View style={[s.footer, { paddingBottom: insets.bottom || 24 }]}>
          <View style={s.cardShadow}>
            <TouchableOpacity style={s.ctaBtn} activeOpacity={0.85} onPress={() => {
              if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
              try { if (bgMusic) bgMusic.pause(); } catch(e) {}
              router.replace({ pathname: '/tests/adhd/working-memory', params: { assessmentId } } as any);
            }}>
              <Text style={s.ctaBtnText}>Continue to Next Activity</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

// ═════════════════════════════════════════════════════════════════════════════
// STYLES
// ═════════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  starGlow: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: GALAXY.starGlow },
  moonGlow: { position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: GALAXY.moonGlow },
  stimulusWrap: { alignItems: 'center', justifyContent: 'center', width: 140, height: 140 },
});

const s = StyleSheet.create({
  // ── Roots ──
  whiteRoot: { flex: 1, backgroundColor: '#FFFFFF' },
  galaxyRoot: { flex: 1, backgroundColor: GALAXY.bg1 },

  // ── Nav (same as adhd.tsx) ──
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  // ── Shared ──
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28 },
  footer: { paddingHorizontal: 20, paddingTop: 12 },
  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  ctaBtn: { backgroundColor: GREEN, borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  galaxyCtaBtn: { backgroundColor: 'transparent', borderRadius: 20, width: '100%', height: 60, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: GALAXY.starGold },
  galaxyCtaBtnText: { color: GALAXY.starGold, fontSize: 16, fontWeight: '700' },

  // ── White-screen elements ──
  introIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  pageTitle: { fontSize: 26, fontWeight: '800', color: '#1A1A1A', textAlign: 'center', letterSpacing: -0.5, marginBottom: 10 },
  pageSub: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 20, paddingHorizontal: 4 },
  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 16, gap: 12, width: '100%', marginBottom: 12 },
  infoBannerText: { flex: 1, fontSize: 14, fontWeight: '500', color: GREEN, lineHeight: 20 },
  successIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  statBubble: { alignItems: 'center', marginBottom: 20 },
  statValue: { fontSize: 36, fontWeight: '800', color: GREEN, letterSpacing: -1 },
  statLabel: { fontSize: 14, fontWeight: '500', color: '#888', marginTop: 2 },

  // ── Instruction rows (galaxy) ──
  instrRow: { flexDirection: 'row', alignItems: 'center', gap: 18, marginBottom: 32, width: '100%', paddingHorizontal: 8 },
  instrIconWrap: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  instrTextBlock: { flex: 1 },
  instrTitle: { fontSize: 20, fontWeight: '700', color: GALAXY.textPrimary, marginBottom: 4 },
  instrDesc: { fontSize: 14, fontWeight: '500', color: GALAXY.textSecondary, lineHeight: 20 },
  instrHint: { fontSize: 14, fontWeight: '600', color: GALAXY.textSecondary, textAlign: 'center', marginTop: 8 },

  // ── Galaxy screen elements ──
  galaxyIconCircle: { width: 88, height: 88, borderRadius: 44, backgroundColor: 'rgba(255,217,102,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  galaxyTitle: { fontSize: 28, fontWeight: '800', color: GALAXY.textPrimary, textAlign: 'center', letterSpacing: -0.5, marginBottom: 10 },
  galaxySub: { fontSize: 15, color: GALAXY.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  galaxyInfoCard: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 16, gap: 12, width: '100%' },
  galaxyInfoText: { flex: 1, fontSize: 13, fontWeight: '500', color: GALAXY.textSecondary, lineHeight: 19 },

  // ── Task layout ──
  taskTopBar: { paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  practiceLabel: { fontSize: 14, fontWeight: '700', color: GALAXY.starGold },
  practiceCounter: { fontSize: 14, fontWeight: '600', color: GALAXY.textSecondary },
  tapArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  feedbackBubble: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  feedbackTextCorrect: { fontSize: 32, fontWeight: '900', color: GALAXY.correctGreen, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 },
  feedbackTextIncorrect: { fontSize: 32, fontWeight: '900', color: GALAXY.incorrectRed, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 },
  hintBar: { paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center' },
  hintText: { fontSize: 16, fontWeight: '600', color: GALAXY.textSecondary },

  // ── Progress ──
  progressTrack: { height: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginHorizontal: 24, borderRadius: 2 },
  progressFill: { height: '100%', backgroundColor: GALAXY.starGold, borderRadius: 2 },

  // ── Countdown ──
  countdownNum: { fontSize: 96, fontWeight: '800', color: GALAXY.textPrimary, letterSpacing: -2 },
});
