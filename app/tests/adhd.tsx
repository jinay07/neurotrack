import { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Alert, Animated, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { analyzeADHD } from '../../services/scoring/adhd';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

const REACTION_ROUNDS = 5;
const MAX_MEMORY_LEVEL = 3; // levels 1, 2, 3

// Tile colours for the memory grid
const TILE_COLORS = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B'];
const TILE_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];

export default function ADHDScreen() {
  const [activeTest, setActiveTest] = useState<'intro' | 'reaction' | 'memory' | 'done'>('intro');

  // ── Reaction State ──────────────────────────────────────────────
  const [reactionState, setReactionState] = useState<'waiting' | 'ready' | 'go'>('waiting');
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [missedTaps, setMissedTaps] = useState(0);
  const greenStartTime = useRef<number>(0); // exact time the screen turns green
  const timeoutRef = useRef<any>(null);

  // ── Memory State ────────────────────────────────────────────────
  const [memorySequence, setMemorySequence] = useState<number[]>([]);
  const [userSequence, setUserSequence] = useState<number[]>([]);
  const [memoryLevel, setMemoryLevel] = useState(1); // 1, 2, 3
  const [memoryState, setMemoryState] = useState<'showing' | 'playing' | 'result'>('showing');
  const [memoryAccuracy, setMemoryAccuracy] = useState(0);
  // Failure detail info for done screen
  const [failureDetail, setFailureDetail] = useState<{
    level: number;
    correctSequence: number[];
    userTapped: number[];
    wrongAt: number;
  } | null>(null);

  const [currentHighlight, setCurrentHighlight] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, setLatestResult } = useAppStore();

  // ── REACTION TEST LOGIC ─────────────────────────────────────────
  const startReactionRound = () => {
    setReactionState('ready');
    const delay = Math.random() * 2500 + 1000;
    timeoutRef.current = setTimeout(() => {
      greenStartTime.current = Date.now(); // stamp exact green moment
      setReactionState('go');
      timeoutRef.current = setTimeout(() => {
        handleReactionTap(true);
      }, 3000);
    }, delay);
  };

  const handleReactionTap = (isMiss = false) => {
    if (reactionState === 'ready' && !isMiss) {
      clearTimeout(timeoutRef.current);
      Alert.alert('Too early! 🛑', 'Wait for the screen to turn GREEN before tapping.', [
        { text: 'Try Again', onPress: startReactionRound },
      ]);
      return;
    }

    if (reactionState === 'go' || isMiss) {
      clearTimeout(timeoutRef.current);
      const reactionMs = isMiss ? 3000 : Date.now() - greenStartTime.current;

      const newTimes = [...reactionTimes, reactionMs];

      if (isMiss) {
        setMissedTaps(prev => prev + 1);
        setReactionTimes(newTimes);
        Alert.alert('Too slow! ⏱', 'You missed that round. Moving to the next one.', [
          {
            text: 'Continue',
            onPress: () => {
              if (newTimes.length < REACTION_ROUNDS) {
                setReactionState('waiting');
              } else {
                setActiveTest('memory');
                startMemoryRound(1);
              }
            },
          },
        ]);
        return;
      }

      setReactionTimes(newTimes);
      if (newTimes.length < REACTION_ROUNDS) {
        setReactionState('waiting');
      } else {
        setActiveTest('memory');
        startMemoryRound(1);
      }
    }
  };

  // ── MEMORY TEST LOGIC ───────────────────────────────────────────
  // Level 1 → 3 tiles, Level 2 → 4 tiles, Level 3 → 5 tiles
  const seqLengthForLevel = (lvl: number) => lvl + 2;

  const startMemoryRound = (lvl: number) => {
    const len = seqLengthForLevel(lvl);
    setMemoryLevel(lvl);
    setMemoryState('showing');
    setUserSequence([]);
    const seq = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
    setMemorySequence(seq);

    let step = 0;
    const interval = setInterval(() => {
      if (step >= seq.length) {
        clearInterval(interval);
        setCurrentHighlight(null);
        setTimeout(() => setMemoryState('playing'), 600);
        return;
      }
      setCurrentHighlight(seq[step]);
      setTimeout(() => setCurrentHighlight(null), 600);
      step++;
    }, 1000);
  };

  const handleMemoryTap = (index: number) => {
    if (memoryState !== 'playing') return;

    const newUserSeq = [...userSequence, index];
    setUserSequence(newUserSeq);

    const tapPos = newUserSeq.length - 1;
    const isCorrect = index === memorySequence[tapPos];

    if (!isCorrect) {
      // Wrong — record detail and alert
      const detail = {
        level: memoryLevel,
        correctSequence: [...memorySequence],
        userTapped: [...newUserSeq],
        wrongAt: tapPos,
      };
      setFailureDetail(detail);

      // Partial accuracy: how far through this level they got
      const partial = Math.round((tapPos / memorySequence.length) * 100);
      setMemoryAccuracy(prev => Math.max(prev, partial));

      const correctName = TILE_NAMES[memorySequence[tapPos]];
      const tappedName = TILE_NAMES[index];
      const sequenceStr = memorySequence.map(i => TILE_NAMES[i]).join(' → ');

      Alert.alert(
        `Wrong! ❌ (Tile ${tapPos + 1} of ${memorySequence.length})`,
        `Expected: ${correctName}\nYou tapped: ${tappedName}\n\nFull sequence was:\n${sequenceStr}`,
        [
          {
            text: 'Retry This Level',
            onPress: () => {
              setFailureDetail(null);
              startMemoryRound(memoryLevel);
            },
          },
          {
            text: 'End Test',
            style: 'destructive',
            onPress: () => setActiveTest('done'),
          },
        ]
      );
      return;
    }

    if (newUserSeq.length === memorySequence.length) {
      // Full sequence correct!
      setMemoryState('result');
      if (memoryLevel < MAX_MEMORY_LEVEL) {
        const nextLvl = memoryLevel + 1;
        // Successful level → proportional accuracy toward 100%
        const lvlAcc = Math.round((memoryLevel / MAX_MEMORY_LEVEL) * 100);
        setMemoryAccuracy(prev => Math.max(prev, lvlAcc));
        setTimeout(() => startMemoryRound(nextLvl), 1000);
      } else {
        // Completed all levels
        setMemoryAccuracy(100);
        setTimeout(() => setActiveTest('done'), 1000);
      }
    }
  };

  useEffect(() => {
    return () => clearTimeout(timeoutRef.current);
  }, []);

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be logged in to generate results. Please log in and try again.');
      return;
    }
    if (reactionTimes.length === 0) {
      Alert.alert('Incomplete', 'Please complete the reaction test first.');
      return;
    }
    setIsProcessing(true);
    try {
      const result = analyzeADHD(reactionTimes, missedTaps, memoryAccuracy);
      setLatestResult(result);
      router.replace({ pathname: '/results/[disorder]', params: { disorder: 'adhd' } } as any);
    } catch (error: any) {
      Alert.alert('Analysis Error', error?.message ?? 'Something went wrong. Please try again.');
      setIsProcessing(false);
    }
  };

  const reactionBg =
    reactionState === 'ready' ? '#C62828' :
    reactionState === 'go'    ? '#2E7D32' :
                                '#FFFFFF';

  // ── Helpers ───────────────────────────────────────────────────
  const avgReactionMs = () => {
    const valid = reactionTimes.filter(t => t < 3000);
    return valid.length > 0
      ? Math.round(valid.reduce((a, b) => a + b, 0) / valid.length)
      : null;
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* ── INTRO SCREEN ─────────────────────────────────────────── */}
      {activeTest === 'intro' && (
        <>
          <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
            <View style={styles.navBar}>
              <TouchableOpacity onPress={() => router.back()} style={styles.navBackBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="chevron-back" size={26} color="#111" />
              </TouchableOpacity>
              <Text style={styles.navTitle}>ADHD Screening</Text>
              <View style={styles.navSpacer} />
            </View>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 60 }} showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <View style={{ marginTop: 16, marginBottom: 20 }}>
              <Text style={styles.sectionTitle}>Focus & Memory Test</Text>
              <Text style={styles.sectionSubtitle}>Two parts for attention & working memory</Text>
            </View>

            <View style={styles.infoBanner}>
              <MaterialCommunityIcons name="information-outline" size={18} color="#196450" />
              <Text style={styles.infoBannerText}>
                This test measures sustained attention (reaction time) and working memory (sequence recall).
              </Text>
            </View>

            <View style={styles.heroContainer}>
              <View style={styles.heroIconCircle}>
                <MaterialCommunityIcons name="lightning-bolt" size={44} color="#7B1FA2" />
              </View>
            </View>

            {/* Part 1 */}
            <View style={{ marginBottom: 16 }}>
              <View style={styles.cardShadow}>
                <View style={styles.cardInner}>
                  <View style={styles.cardHeader}>
                    <View style={[styles.cardHeaderIcon, { backgroundColor: '#FFEBEE', borderColor: '#FFCDD2' }]}>
                      <MaterialCommunityIcons name="gesture-tap" size={22} color="#C62828" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text style={styles.cardHeaderTitle}>Part 1 · Reaction</Text>
                      <Text style={styles.cardHeaderSub}>5 rounds · tap when GREEN</Text>
                    </View>
                    <View style={styles.partBadge}><Text style={styles.partBadgeText}>1 / 2</Text></View>
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.cardDescription}>
                      Tap the screen as fast as possible when it turns GREEN. Do NOT tap when RED.
                    </Text>
                  </View>
                  <View style={styles.stepsContainer}>
                    <Text style={styles.stepsHeading}>How it works:</Text>
                    {[
                      'Press Start Round — screen turns RED',
                      'Wait — screen turns GREEN at a random time',
                      'Tap anywhere IMMEDIATELY when GREEN',
                      'Your speed from GREEN → tap is recorded',
                    ].map((step, i) => (
                      <View key={i} style={styles.stepRow}>
                        <View style={styles.stepBullet}><Text style={styles.stepBulletText}>{i + 1}</Text></View>
                        <Text style={styles.stepText}>{step}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>

            {/* Part 2 */}
            <View style={{ marginBottom: 24 }}>
              <View style={styles.cardShadow}>
                <View style={styles.cardInner}>
                  <View style={styles.cardHeader}>
                    <View style={[styles.cardHeaderIcon, { backgroundColor: '#F3E5F5', borderColor: '#E1BEE7' }]}>
                      <MaterialCommunityIcons name="brain" size={22} color="#7B1FA2" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Text style={styles.cardHeaderTitle}>Part 2 · Sequence Memory</Text>
                      <Text style={styles.cardHeaderSub}>3 levels · recall coloured squares in order</Text>
                    </View>
                    <View style={styles.partBadge}><Text style={styles.partBadgeText}>2 / 2</Text></View>
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.cardDescription}>
                      Watch the squares light up in order, then tap them back in the exact same sequence. Wrong tap = alert with the correct answer shown.
                    </Text>
                  </View>
                  <View style={styles.stepsContainer}>
                    <Text style={styles.stepsHeading}>Levels:</Text>
                    {[
                      'Level 1 · 3 tiles to recall',
                      'Level 2 · 4 tiles to recall',
                      'Level 3 · 5 tiles to recall',
                    ].map((step, i) => (
                      <View key={i} style={styles.stepRow}>
                        <View style={styles.stepBullet}><Text style={styles.stepBulletText}>{i + 1}</Text></View>
                        <Text style={styles.stepText}>{step}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.tipBanner}>
              <MaterialCommunityIcons name="star-four-points-outline" size={16} color="#196450" />
              <Text style={styles.tipText}>Find a quiet space and stay focused. Tests take about 2–3 minutes.</Text>
            </View>

            <View style={styles.cardShadow}>
              <TouchableOpacity style={styles.ctaButton} activeOpacity={0.85} onPress={() => { setActiveTest('reaction'); setReactionState('waiting'); }}>
                <MaterialCommunityIcons name="play-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.ctaButtonText}>Start Test</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => router.back()} style={styles.cancelBtn} activeOpacity={0.7}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </ScrollView>
        </>
      )}

      {/* ── REACTION SCREEN ────────────────────────────────────── */}
      {activeTest === 'reaction' && (
        <TouchableOpacity activeOpacity={1} style={[styles.reactionFullScreen, { backgroundColor: reactionBg }]} onPress={() => handleReactionTap(false)}>
          <View style={styles.roundPill}>
            <Text style={[styles.roundPillText, reactionState === 'waiting' && { color: '#111' }]}>
              Round {reactionTimes.length + 1} of {REACTION_ROUNDS}
            </Text>
          </View>

          {reactionState === 'waiting' ? (
            <View style={styles.reactionCenter}>
              <View style={styles.reactionIconCircle}>
                <MaterialCommunityIcons name="gesture-tap" size={48} color="#196450" />
              </View>
              <Text style={styles.reactionWaitTitle}>Ready?</Text>
              <Text style={styles.reactionWaitSub}>Tap the button below to start this round</Text>
              <TouchableOpacity style={styles.startRoundBtn} onPress={startReactionRound} activeOpacity={0.85}>
                <Text style={styles.startRoundBtnText}>Start Round</Text>
              </TouchableOpacity>
            </View>
          ) : reactionState === 'ready' ? (
            <View style={styles.reactionCenter}>
              <View style={[styles.reactionIconCircle, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="hourglass-outline" size={48} color="#FFFFFF" />
              </View>
              <Text style={styles.reactionGoTitle}>Wait...</Text>
              <Text style={styles.reactionGoSub}>Don't tap yet — wait for GREEN</Text>
            </View>
          ) : (
            <View style={styles.reactionCenter}>
              <View style={[styles.reactionIconCircle, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                <Ionicons name="flash" size={48} color="#FFFFFF" />
              </View>
              <Text style={styles.reactionGoTitle}>TAP NOW!</Text>
              <Text style={styles.reactionGoSub}>Tap anywhere on the screen</Text>
            </View>
          )}
        </TouchableOpacity>
      )}

      {/* ── MEMORY SCREEN ──────────────────────────────────────── */}
      {activeTest === 'memory' && (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
            <View style={styles.navBar}>
              <View style={styles.navSpacer} />
              <Text style={styles.navTitle}>ADHD Screening</Text>
              <View style={styles.navSpacer} />
            </View>
          </View>

          <View style={styles.memoryContainer}>
            <View style={[styles.cardShadow, { marginBottom: 24, marginHorizontal: 20 }]}>
              <View style={styles.cardInner}>
                <View style={styles.cardHeader}>
                  <View style={[styles.cardHeaderIcon, { backgroundColor: '#F3E5F5', borderColor: '#E1BEE7' }]}>
                    <MaterialCommunityIcons name="brain" size={22} color="#7B1FA2" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={styles.cardHeaderTitle}>Sequence Memory</Text>
                    <Text style={styles.cardHeaderSub}>
                      {memoryState === 'showing'
                        ? 'Watch the sequence carefully...'
                        : memoryState === 'playing'
                        ? `Tap ${memorySequence.length - userSequence.length} more tile(s) in order!`
                        : '✓ Level complete! Next level coming...'}
                    </Text>
                  </View>
                  <View style={[styles.partBadge, { backgroundColor: '#F3E5F5' }]}>
                    <Text style={[styles.partBadgeText, { color: '#7B1FA2' }]}>Lvl {memoryLevel}/{MAX_MEMORY_LEVEL}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* 2×2 colour grid */}
            <View style={styles.memoryGrid}>
              {[0, 1, 2, 3].map((index) => {
                const isHighlighted = memoryState === 'showing' && currentHighlight === index;
                return (
                  <View key={index} style={styles.memoryTileWrapper}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      disabled={memoryState !== 'playing'}
                      onPress={() => handleMemoryTap(index)}
                      style={[styles.memoryTile, { backgroundColor: TILE_COLORS[index] }, isHighlighted && styles.memoryTileHighlighted]}
                    />
                    {isHighlighted && (
                      <Animated.View style={[styles.highlightOverlay, { backgroundColor: 'rgba(255,255,255,0.5)' }]} />
                    )}
                  </View>
                );
              })}
            </View>

            {/* Tile name labels */}
            <View style={styles.tileLabelsRow}>
              {TILE_NAMES.map((name, i) => (
                <Text key={i} style={[styles.tileLabel, { color: TILE_COLORS[i] }]}>{name}</Text>
              ))}
            </View>

            {/* Progress dots */}
            <View style={styles.memoryDotsRow}>
              {Array.from({ length: memorySequence.length }).map((_, i) => (
                <View key={i} style={[styles.memoryDot, userSequence[i] !== undefined && styles.memoryDotFilled]} />
              ))}
            </View>

            <View style={styles.instructionContainer}>
              <Text style={styles.instructionText}>
                {memoryState === 'showing' ? 'Watch carefully — memorise the order' : memoryState === 'playing' ? 'Tap the tiles in the same order!' : '✓ Correct! Get ready...'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* ── DONE SCREEN ────────────────────────────────────────── */}
      {activeTest === 'done' && (
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
            <View style={styles.navBar}>
              <View style={styles.navSpacer} />
              <Text style={styles.navTitle}>ADHD Screening</Text>
              <View style={styles.navSpacer} />
            </View>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
            <View style={styles.doneHeader}>
              <View style={styles.doneIconCircle}>
                <Ionicons name="checkmark-circle" size={64} color="#196450" />
              </View>
              <Text style={styles.doneTitleText}>Test Complete!</Text>
              <Text style={styles.doneSubText}>
                We've captured your reaction times and memory data for analysis.
              </Text>
            </View>

            {/* Overall stats */}
            <View style={[styles.cardShadow, { marginBottom: 20 }]}>
              <View style={styles.cardInner}>
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <MaterialCommunityIcons name="timer-outline" size={22} color="#196450" />
                    <Text style={styles.statValue}>{avgReactionMs() !== null ? `${avgReactionMs()}ms` : 'N/A'}</Text>
                    <Text style={styles.statLabel}>Avg React</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={22} color="#EF6C00" />
                    <Text style={styles.statValue}>{missedTaps}</Text>
                    <Text style={styles.statLabel}>Missed</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <MaterialCommunityIcons name="brain" size={22} color="#7B1FA2" />
                    <Text style={styles.statValue}>Lvl {memoryLevel}/{MAX_MEMORY_LEVEL}</Text>
                    <Text style={styles.statLabel}>Memory</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Reaction time breakdown */}
            {reactionTimes.length > 0 && (
              <View style={[styles.cardShadow, { marginBottom: 20 }]}>
                <View style={[styles.cardInner, { padding: 16 }]}>
                  <Text style={styles.sectionCardTitle}>⚡ Reaction Times</Text>
                  {reactionTimes.map((t, i) => (
                    <View key={i} style={styles.breakdownRow}>
                      <Text style={styles.breakdownLabel}>Round {i + 1}</Text>
                      <View style={[styles.breakdownBadge, { backgroundColor: t >= 3000 ? '#FFEBEE' : t < 400 ? '#E8F5E9' : '#FFF3E0' }]}>
                        <Text style={[styles.breakdownValue, { color: t >= 3000 ? '#C62828' : t < 400 ? '#196450' : '#EF6C00' }]}>
                          {t >= 3000 ? 'Missed' : `${t} ms`}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Memory failure detail */}
            {failureDetail ? (
              <View style={[styles.cardShadow, { marginBottom: 20 }]}>
                <View style={[styles.cardInner, { padding: 16 }]}>
                  <Text style={styles.sectionCardTitle}>🧠 Memory — Level {failureDetail.level} Failed</Text>
                  <Text style={styles.breakdownLabel}>Full correct sequence:</Text>
                  <View style={styles.sequenceRow}>
                    {failureDetail.correctSequence.map((tile, i) => (
                      <View key={i} style={[styles.sequenceTile, { backgroundColor: TILE_COLORS[tile] }]}>
                        <Text style={styles.sequenceTileText}>{i + 1}</Text>
                      </View>
                    ))}
                  </View>
                  <Text style={[styles.sequenceNameStr, { marginBottom: 12 }]}>
                    {failureDetail.correctSequence.map(t => TILE_NAMES[t]).join(' → ')}
                  </Text>
                  <Text style={styles.breakdownLabel}>You tapped (before mistake):</Text>
                  <View style={styles.sequenceRow}>
                    {failureDetail.userTapped.map((tile, i) => {
                      const isWrong = i === failureDetail.wrongAt;
                      return (
                        <View key={i} style={[styles.sequenceTile, { backgroundColor: TILE_COLORS[tile], borderWidth: isWrong ? 3 : 0, borderColor: '#FFFFFF' }]}>
                          <Text style={styles.sequenceTileText}>{isWrong ? '✗' : '✓'}</Text>
                        </View>
                      );
                    })}
                  </View>
                  <Text style={styles.sequenceNameStr}>
                    {failureDetail.userTapped.map((t, i) => {
                      const isWrong = i === failureDetail.wrongAt;
                      return isWrong ? `❌${TILE_NAMES[t]}` : TILE_NAMES[t];
                    }).join(' → ')}
                  </Text>
                  <View style={[styles.infoBanner, { marginTop: 12, marginBottom: 0 }]}>
                    <MaterialCommunityIcons name="information-outline" size={16} color="#196450" />
                    <Text style={[styles.infoBannerText, { fontSize: 12 }]}>
                      Ended at tile {failureDetail.wrongAt + 1} of {failureDetail.correctSequence.length}.
                      Expected {TILE_NAMES[failureDetail.correctSequence[failureDetail.wrongAt]]}, tapped {TILE_NAMES[failureDetail.userTapped[failureDetail.wrongAt]]}.
                    </Text>
                  </View>
                </View>
              </View>
            ) : memoryAccuracy === 100 ? (
              <View style={[styles.cardShadow, { marginBottom: 20 }]}>
                <View style={[styles.cardInner, { padding: 16, alignItems: 'center' }]}>
                  <Text style={{ fontSize: 32 }}>🏆</Text>
                  <Text style={[styles.sectionCardTitle, { textAlign: 'center' }]}>All 3 Memory Levels Passed!</Text>
                  <Text style={{ fontSize: 13, color: '#666', textAlign: 'center', marginTop: 4 }}>Excellent working memory performance.</Text>
                </View>
              </View>
            ) : null}

            <View style={[styles.tipBanner, { marginBottom: 20 }]}>
              <MaterialCommunityIcons name="star-four-points-outline" size={16} color="#196450" />
              <Text style={styles.tipText}>
                Results are generated using AI analysis of your reaction patterns and memory accuracy.
              </Text>
            </View>

            <View style={[styles.cardShadow, { marginBottom: 8 }]}>
              <TouchableOpacity style={[styles.ctaButton, isProcessing && styles.ctaButtonDisabled]} onPress={handleSubmit} activeOpacity={0.85} disabled={isProcessing}>
                {isProcessing ? (
                  <Text style={styles.ctaButtonText}>Generating Results...</Text>
                ) : (
                  <>
                    <MaterialCommunityIcons name="magnify-scan" size={20} color="#FFFFFF" />
                    <Text style={styles.ctaButtonText}>Generate Results</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBackBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 22, fontWeight: '800', color: '#333', letterSpacing: -0.5, marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, color: '#666', fontWeight: '500' },
  sectionCardTitle: { fontSize: 14, fontWeight: '700', color: '#1A1A1A', marginBottom: 12 },

  infoBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderWidth: 1, borderColor: '#C8E6C9', borderRadius: 14, padding: 14, marginBottom: 20, gap: 10 },
  infoBannerText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#196450', lineHeight: 18 },

  heroContainer: { alignItems: 'center', marginBottom: 24 },
  heroIconCircle: { width: 96, height: 96, borderRadius: 28, backgroundColor: '#F3E5F5', borderWidth: 2, borderColor: '#E1BEE7', alignItems: 'center', justifyContent: 'center' },

  cardShadow: { backgroundColor: '#FFFFFF', borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 12 },
  cardInner: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#FFFFFF' },

  cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#F3F3F3' },
  cardHeaderIcon: { width: 50, height: 50, borderRadius: 25, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  cardHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A', letterSpacing: -0.2 },
  cardHeaderSub: { fontSize: 12, color: '#888', fontWeight: '500', marginTop: 3 },

  partBadge: { backgroundColor: '#F0F9F6', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  partBadgeText: { fontSize: 11, fontWeight: '700', color: '#196450' },

  cardBody: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  cardDescription: { fontSize: 13, color: '#555', fontWeight: '500', lineHeight: 20 },

  stepsContainer: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  stepsHeading: { fontSize: 11, fontWeight: '700', color: '#999', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10, gap: 12 },
  stepBullet: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#F0F9F6', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  stepBulletText: { fontSize: 11, fontWeight: '800', color: '#196450' },
  stepText: { flex: 1, fontSize: 13, color: '#444', fontWeight: '500', lineHeight: 20 },

  tipBanner: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#F0F9F6', borderRadius: 14, padding: 14, marginBottom: 20, gap: 8 },
  tipText: { flex: 1, fontSize: 12, fontWeight: '600', color: '#196450', lineHeight: 18 },

  ctaButton: { backgroundColor: '#196450', borderRadius: 20, width: '100%', paddingVertical: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  ctaButtonDisabled: { opacity: 0.6 },
  ctaButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },

  cancelBtn: { alignItems: 'center', paddingVertical: 18 },
  cancelText: { fontSize: 15, fontWeight: '600', color: '#888' },

  // Reaction
  reactionFullScreen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  roundPill: { position: 'absolute', top: 60, backgroundColor: 'rgba(0,0,0,0.12)', paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 },
  roundPillText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  reactionCenter: { alignItems: 'center', gap: 14, paddingHorizontal: 32 },
  reactionIconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#F0F9F6', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  reactionWaitTitle: { fontSize: 32, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5 },
  reactionWaitSub: { fontSize: 14, fontWeight: '500', color: '#666', textAlign: 'center' },
  reactionGoTitle: { fontSize: 40, fontWeight: '900', color: '#FFFFFF', letterSpacing: -1, textAlign: 'center' },
  reactionGoSub: { fontSize: 14, fontWeight: '600', color: 'rgba(255,255,255,0.8)', textAlign: 'center' },
  startRoundBtn: { backgroundColor: '#196450', paddingHorizontal: 40, paddingVertical: 16, borderRadius: 16, marginTop: 8, shadowColor: '#196450', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 8 },
  startRoundBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  // Memory
  memoryContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 20 },
  memoryGrid: { flexDirection: 'row', flexWrap: 'wrap', width: 272, height: 272, gap: 12, justifyContent: 'center', alignItems: 'center' },
  memoryTileWrapper: { width: '46%', aspectRatio: 1, position: 'relative', borderRadius: 20, overflow: 'hidden' },
  memoryTile: { width: '100%', height: '100%', borderRadius: 20, opacity: 0.85 },
  memoryTileHighlighted: { opacity: 1, borderWidth: 4, borderColor: '#FFFFFF' },
  highlightOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 },
  tileLabelsRow: { flexDirection: 'row', gap: 16, marginTop: 12, marginBottom: 4 },
  tileLabel: { fontSize: 12, fontWeight: '700' },
  memoryDotsRow: { flexDirection: 'row', gap: 8, marginTop: 16 },
  memoryDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#E0E0E0' },
  memoryDotFilled: { backgroundColor: '#196450' },
  instructionContainer: { marginTop: 20, alignItems: 'center', paddingHorizontal: 40 },
  instructionText: { fontSize: 15, fontWeight: '700', color: '#196450', textAlign: 'center', lineHeight: 22 },

  // Done
  doneHeader: { alignItems: 'center', paddingVertical: 28 },
  doneIconCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#E8F5E9', borderWidth: 2, borderColor: '#C8E6C9', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  doneTitleText: { fontSize: 28, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5, marginBottom: 10 },
  doneSubText: { fontSize: 14, color: '#666', fontWeight: '500', textAlign: 'center', lineHeight: 22, paddingHorizontal: 8 },
  statsRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 20, paddingHorizontal: 16 },
  statItem: { flex: 1, alignItems: 'center', gap: 6 },
  statValue: { fontSize: 18, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.3 },
  statLabel: { fontSize: 11, fontWeight: '600', color: '#999', textTransform: 'uppercase', letterSpacing: 0.5 },
  statDivider: { width: 1, height: 40, backgroundColor: '#F0F0F0' },

  // Breakdown rows
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  breakdownLabel: { fontSize: 13, color: '#666', fontWeight: '600' },
  breakdownBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  breakdownValue: { fontSize: 13, fontWeight: '700' },

  // Sequence display
  sequenceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 6 },
  sequenceTile: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  sequenceTileText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  sequenceNameStr: { fontSize: 13, fontWeight: '600', color: '#444', lineHeight: 20 },
});