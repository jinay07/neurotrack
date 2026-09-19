import { useEffect, useState } from 'react';
import { Platform, 
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
 } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { getLatestDyslexiaSession } from '../../../services/firebase/dyslexiaAssessment';
import { getDyslexiaGuidance, DyslexiaGuidanceResult } from '../../../services/dyslexiaGuidance';

const GREEN = '#196450';
const DARK = '#111827';
const GREY = '#6B7280';
const DIVIDER = '#E5E7EB';
const GAP_COLOR = '#F3F4F6';

/* ─────────────────────────────────────────────────────────────────
   Lab row: label left, value right, consistent 14px, hairline bottom
   Matches ASD results screen exactly.
───────────────────────────────────────────────────────────────── */
function LabRow({ label, value, last = false, accent }: {
  label: string; value?: string; last?: boolean; accent?: string;
}) {
  const display = (value != null && String(value).trim() && String(value) !== 'undefined') ? String(value) : '—';
  return (
    <View style={[r.row, last && r.lastRow]}>
      <Text style={r.label}>{label}</Text>
      <Text style={[r.value, accent ? { color: accent } : null]}>
        {display}
      </Text>
    </View>
  );
}
const r = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: DIVIDER,
  },
  lastRow: {},
  label: { flex: 1, fontSize: 14, color: GREY, fontWeight: '500' },
  value: { flex: 1.2, fontSize: 14, color: DARK, fontWeight: '600', textAlign: 'right' },
});

/* ─────────────────────────────────────────────────────────────────
   Section header — white bg, both top & bottom borders.
───────────────────────────────────────────────────────────────── */
function Section({ title, noBottomBorder = false }: { title: string; noBottomBorder?: boolean }) {
  return (
    <View style={[sec.wrap, noBottomBorder && sec.noBottom]}>
      <Text style={sec.title}>{title}</Text>
    </View>
  );
}
const sec = StyleSheet.create({
  wrap: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: DIVIDER,
  },
  noBottom: { borderBottomWidth: 0, paddingBottom: 6 },
  title: { fontSize: 15, fontWeight: '700', color: DARK },
});

/* ─────────────────────────────────────────────────────────────────
   Context note — small informational strip below a section header
───────────────────────────────────────────────────────────────── */
function ContextNote({ text }: { text: string }) {
  return (
    <View style={cn.wrap}>
      <Ionicons name="information-circle-outline" size={14} color={GREY} />
      <Text style={cn.text}>{text}</Text>
    </View>
  );
}
const cn = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: DIVIDER,
  },
  text: { flex: 1, fontSize: 12, color: GREY },
});

/* ─────────────────────────────────────────────────────────────────
   Main screen
───────────────────────────────────────────────────────────────── */
export default function DyslexiaResultsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();

  const [isLoading, setIsLoading] = useState(true);
  const [tasks, setTasks] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!user?.uid) return;
      try {
        const session = await getLatestDyslexiaSession(user.uid);
        if (session) {
          setTasks(session.tasks);
        }
      } catch (err) {
        console.error('Failed to load dyslexia results', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [user]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  if (!tasks || Object.keys(tasks).length === 0) {
    return (
      <View style={s.screen}>
        <StatusBar style="dark" />
        <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: DIVIDER }}>
          <View style={s.navBar}>
            <TouchableOpacity style={s.navBack} onPress={() => router.back()} activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color={DARK} />
            </TouchableOpacity>
            <Text style={s.navTitle}>Reading & Literacy Profile</Text>
            <View style={s.navSpacer} />
          </View>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Ionicons name="document-text-outline" size={48} color={GREY} style={{ marginBottom: 16 }} />
          <Text style={{ fontSize: 16, color: DARK, textAlign: 'center', marginBottom: 24 }}>
            No completed screening results are available yet.
          </Text>
          <TouchableOpacity style={s.cta} onPress={() => router.navigate('/(tabs)/dashboard')} activeOpacity={0.85}>
            <Text style={s.ctaText}>Back to Dashboard</Text>
            <Ionicons name="checkmark" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const age = profile?.age || 0;

  const hasSoundAwareness = !!tasks.phonemicAwarenessInitialSound;
  const hasLetterSound     = !!tasks.letterSoundIdentification;
  const hasWordReading     = !!tasks.aser_word_reading;
  const hasNonword         = !!tasks.nonwordDecoding;
  const hasOrf             = !!tasks.oralReadingFluency;
  const hasSpelling        = !!tasks.spelling;

  const administeredCount = [hasSoundAwareness, hasLetterSound, hasWordReading, hasNonword, hasOrf, hasSpelling].filter(Boolean).length;

  const guidance = getDyslexiaGuidance(tasks, profile);

  /* ── Guidance card config ── */
  const guidanceConfig = (() => {
    const g: DyslexiaGuidanceResult = guidance;
    if (g.state === 'incomplete') {
      return {
        icon: 'hourglass-outline' as const,
        color: GREY,
        bg: '#F9FAFB',
        title: 'Screening incomplete',
        body: 'Complete the remaining activities to view follow-up guidance.',
        note: '',
      };
    }
    if (g.state === 'no_clear_flags') {
      return {
        icon: 'checkmark-circle' as const,
        color: '#0284C7',
        bg: '#F0F9FF',
        title: 'No clear concern flags identified',
        body: 'No clear concern flags were identified in this screening. Continue monitoring reading and spelling progress. If concerns arise at home or school, consider discussing them with a teacher or qualified professional.',
        note: 'This does not mean the child definitely has no difficulties.',
      };
    }
    if (g.state === 'follow_up') {
      return {
        icon: 'information-circle' as const,
        color: '#4338CA',
        bg: '#EEF2FF',
        title: 'Follow-up suggested',
        body: "Some reading or literacy difficulties were observed or reported. Continue monitoring these areas and consider discussing the results with the child's teacher or a qualified learning professional.",
        note: '',
      };
    }
    return {
      icon: 'clipboard-outline' as const,
      color: '#3730A3',
      bg: '#E0E7FF',
      title: 'Professional evaluation recommended',
      body: 'Ongoing difficulties are being seen across reading and literacy skills. A comprehensive evaluation by a qualified professional is recommended.',
      note: 'A professional evaluation can consider these results together with learning history and classroom performance.',
    };
  })();

  const renderSubjectiveComprehension = (responses: Record<string, string>) => {
    if (!responses) return null;
    const entries = Object.entries(responses);
    if (entries.length === 0) return null;
    return entries.map(([id, ans], i) => {
      let label = 'Not answered';
      if (ans === 'demonstrated') label = 'Demonstrated';
      else if (ans === 'partial') label = 'Partially demonstrated';
      else if (ans === 'none') label = 'Not demonstrated';
      else if (ans === 'correct') label = 'Correct';
      else if (ans === 'incorrect') label = 'Incorrect';
      return <LabRow key={id} label={`Question ${i + 1}`} value={label} last={i === entries.length - 1} />;
    });
  };

  // Pre-calculate variables
  const ls = tasks.letterSoundIdentification;
  const nw = tasks.nonwordDecoding;
  const orf = tasks.oralReadingFluency;

  // Nonword logic
  const isNwRateBased = nw && (nw.scoringMethod === 'rate_based' || !!nw.correctNonwordsPerMinute || nw.rateCNWPM !== undefined);
  
  // ORF logic
  const orfAccuracy = orf ? (orf.accuracyPercent ?? (orf.wordsAttempted > 0 ? Number((((orf.wordsAttempted - (orf.totalErrors || 0)) / orf.wordsAttempted) * 100).toFixed(1)) : 0)) : 0;
  const orfElapsed = orf ? (orf.elapsedSeconds ?? orf.timeElapsedSeconds ?? 0) : 0;
  const orfMins = Math.floor(orfElapsed / 60);
  const orfSecs = orfElapsed % 60;
  
  // Comprehension logic
  let compAttempted = orf?.comprehensionAttempted || 0;
  let compCorrect = orf?.comprehensionCorrect || 0;
  let isSubjective = orf?.isSubjectiveComprehension || false;
  if (orf?.comprehensionResponses) {
    const responses = Object.values(orf.comprehensionResponses);
    compAttempted = responses.length;
    compCorrect = responses.filter(r => r === 'correct').length;
    if (responses.some(r => ['demonstrated', 'partial', 'none'].includes(r as string))) {
      isSubjective = true;
    }
  }

  return (
    <View style={s.screen}>
      <StatusBar style="dark" />

      {/* Nav bar */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: DIVIDER }}>
        <View style={s.navBar}>
          <TouchableOpacity style={s.navBack} onPress={() => router.back()} activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color={DARK} />
          </TouchableOpacity>
          <Text style={s.navTitle}>Reading & Literacy Profile</Text>
          <View style={s.navSpacer} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={true} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>

        {/* ── Guidance hero ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(60)} style={[s.hero, { backgroundColor: guidanceConfig.bg }]}>
          <Ionicons name={guidanceConfig.icon} size={40} color={guidanceConfig.color} />
          <Text style={[s.heroTitle, { color: guidanceConfig.color }]}>{guidanceConfig.title}</Text>
          <Text style={[s.heroBody, { color: guidanceConfig.color, opacity: 0.85 }]}>{guidanceConfig.body}</Text>
          {guidanceConfig.note ? (
            <Text style={[s.heroNote, { color: guidanceConfig.color, opacity: 0.65 }]}>{guidanceConfig.note}</Text>
          ) : null}
        </Animated.View>

        {/* ── Assessment summary strip ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(100)} style={s.scoreStrip}>
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <Text style={[s.scoreMain, { color: GREEN }]}>{administeredCount}</Text>
            </View>
            <Text style={s.scoreLabel}>Areas Assessed</Text>
          </View>
          <View style={s.vDivider} />
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <Text style={[s.scoreMain, { color: DARK }]}>{age}</Text>
            </View>
            <Text style={s.scoreLabel}>Child Age</Text>
          </View>
          <View style={s.vDivider} />
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <Text style={[s.scoreMain, { color: GREEN }]}>DONE</Text>
            </View>
            <Text style={s.scoreLabel}>Status</Text>
          </View>
        </Animated.View>

        {/* ── GAP ── */}
        <View style={s.sectionGap} />

        {/* ══ SOUND AWARENESS ══ */}
        {hasSoundAwareness && (
          <Animated.View entering={FadeInDown.duration(400).delay(140)}>
            <Section title="Sound Awareness" noBottomBorder />
            <ContextNote text="Recognising sounds within spoken words." />
            <LabRow label="Correct Responses" value={`${tasks.phonemicAwarenessInitialSound.correctCount} / 10`} />
            <LabRow label="Accuracy" value={`${tasks.phonemicAwarenessInitialSound.accuracyPercent}%`} last />
          </Animated.View>
        )}

        {hasSoundAwareness && hasLetterSound && <View style={s.sectionGap} />}

        {/* ══ LETTER-SOUND KNOWLEDGE ══ */}
        {hasLetterSound && (
          <Animated.View entering={FadeInDown.duration(400).delay(160)}>
            <Section title="Letter-Sound Knowledge" noBottomBorder />
            <ContextNote text="Connecting printed letters with their sounds." />
            {ls.earlyStopTriggered ? (
              <LabRow label="Note" value="Assessment discontinued using the task stopping rule." last />
            ) : (
              <>
                <LabRow label="Correct sounds/min (CLSPM)" value={String(ls.rateCLSPM ?? ls.correctLetterSoundsPerMinute ?? '-')} />
                <LabRow label="Correct sounds" value={`${ls.correctCount || 0} / 100`} />
                <LabRow label="Time taken" value={`${ls.elapsedSeconds ?? ls.secondsUsed ?? '-'}s`} last />
              </>
            )}
          </Animated.View>
        )}

        {(hasSoundAwareness || hasLetterSound) && hasWordReading && <View style={s.sectionGap} />}

        {/* ══ FAMILIAR WORD READING ══ */}
        {hasWordReading && (
          <Animated.View entering={FadeInDown.duration(400).delay(180)}>
            <Section title="Familiar Word Reading" noBottomBorder />
            <ContextNote text="Reading familiar printed words." />
            <LabRow label="Correct words" value={`${tasks.aser_word_reading.correctCount} / 5`} />
            <LabRow
              label="ASER Criterion"
              value={tasks.aser_word_reading.criterionMet ? 'Word-reading criterion met' : 'Word-reading criterion not met'}
              accent={tasks.aser_word_reading.criterionMet ? GREEN : undefined}
              last
            />
          </Animated.View>
        )}

        {hasWordReading && hasNonword && <View style={s.sectionGap} />}

        {/* ══ NONWORD DECODING ══ */}
        {hasNonword && (
          <Animated.View entering={FadeInDown.duration(400).delay(200)}>
            <Section title="Nonword Decoding" noBottomBorder />
            <ContextNote text="Reading unfamiliar made-up words using letter-sound knowledge." />
            {nw.earlyStopTriggered ? (
              <LabRow label="Note" value="Assessment discontinued using the task stopping rule." last />
            ) : isNwRateBased ? (
              <>
                <LabRow label="Correct nonwords/min (CNWPM)" value={String(nw.rateCNWPM ?? nw.correctNonwordsPerMinute ?? '-')} />
                <LabRow label="Correct nonwords" value={`${nw.correctCount || 0} / 50`} />
                <LabRow label="Time taken" value={`${nw.elapsedSeconds || 0}s`} last />
              </>
            ) : (
              <>
                <LabRow label="Correct nonwords" value={`${nw.correctCount || 0} / ${nw.totalItems || 13}`} />
                <LabRow label="Accuracy" value={`${nw.accuracyPercent ?? '-'}%`} last />
              </>
            )}
          </Animated.View>
        )}

        {hasNonword && hasOrf && <View style={s.sectionGap} />}

        {/* ══ ORAL READING FLUENCY ══ */}
        {hasOrf && (
          <Animated.View entering={FadeInDown.duration(400).delay(220)}>
            <Section title="Oral Reading Fluency" noBottomBorder />
            <ContextNote text="Reading connected text accurately and fluently." />
            {orf.earlyStopTriggered ? (
              <LabRow label="Note" value="Assessment discontinued using the task stopping rule." last />
            ) : orf.timed ? (
              <>
                <LabRow label="Correct words/min (CWPM)" value={String(orf.rateWCPM ?? '-')} />
                <LabRow label="Words attempted" value={`${orf.wordsAttempted || 0} / ${orf.totalItems || 60}`} />
                <LabRow label="Accuracy" value={`${orfAccuracy}%`} last />
              </>
            ) : (
              <>
                <LabRow label="Observed reading rate" value={`${orf.rateWCPM ?? '-'} words/min`} />
                <LabRow label="Accuracy" value={`${orfAccuracy}%`} />
                <LabRow label="Time taken" value={`${orfMins}m ${orfSecs}s`} last />
              </>
            )}
          </Animated.View>
        )}

        {/* ══ READING COMPREHENSION ══ */}
        {hasOrf && !orf.earlyStopTriggered && (
          <>
            <View style={s.sectionGap} />
            <Animated.View entering={FadeInDown.duration(400).delay(240)}>
              <Section title="Reading Comprehension" noBottomBorder />
              <ContextNote text="Understanding information from the text that was read." />
              {isSubjective ? (
                renderSubjectiveComprehension(orf.comprehensionResponses)
              ) : (
                <LabRow
                  label="Questions correct"
                  value={`${compCorrect} / ${compAttempted}`}
                  last
                />
              )}
            </Animated.View>
          </>
        )}

        {/* ══ SPELLING ══ */}
        {hasSpelling && age >= 7 && age <= 11 && (
          <>
            <View style={s.sectionGap} />
            <Animated.View entering={FadeInDown.duration(400).delay(260)}>
              <Section title="Spelling" noBottomBorder />
              <ContextNote text="Recognising the correct written spelling of words." />
              <LabRow label="Correct spellings" value={`${tasks.spelling.correctCount} / 20`} />
              <LabRow label="Accuracy" value={`${tasks.spelling.accuracyPercent}%`} last />
            </Animated.View>
          </>
        )}

        {/* ── GAP before disclaimer ── */}
        <View style={s.sectionGap} />

        {/* ── Disclaimer ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(280)} style={s.disclaimer}>
          <Text style={s.disclaimerText}>
            NeuroTrack provides preliminary screening information and does not diagnose Dyslexia or Specific Learning Disorder. Results should be considered together with the child's learning history, classroom performance, and professional assessment when needed.
          </Text>
        </Animated.View>

        {/* ── CTA ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(300)} style={{ paddingHorizontal: 20 }}>
          <TouchableOpacity
            style={s.cta}
            activeOpacity={0.85}
            onPress={() => router.navigate('/(tabs)/dashboard')}
          >
            <Text style={s.ctaText}>Done</Text>
            <Ionicons name="checkmark" size={20} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

const SCORE_FONT = 22;
const LABEL_FONT = 12;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },

  /* Nav */
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBack: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  /* Guidance hero — matches ASD hero exactly */
  hero: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 24, gap: 10 },
  heroTitle: { fontSize: 19, fontWeight: '800', textAlign: 'center', letterSpacing: -0.3 },
  heroBody: { fontSize: 14, lineHeight: 21, textAlign: 'center', fontWeight: '500' },
  heroNote: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 4 },

  /* Assessment summary strip — mirrors ASD score strip */
  scoreStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: DIVIDER,
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
  },
  scoreBlock: { flex: 1, alignItems: 'center' },
  scoreValueWrap: { height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  vDivider: { width: 1, height: 50, backgroundColor: '#9CA3AF', marginHorizontal: 12 },
  scoreMain: { fontSize: SCORE_FONT, fontWeight: '800', textAlign: 'center' },
  scoreLabel: { fontSize: LABEL_FONT, color: GREY, fontWeight: '500', textAlign: 'center' },

  /* Section gap */
  sectionGap: { height: 20, backgroundColor: GAP_COLOR },

  /* Disclaimer */
  disclaimer: { paddingHorizontal: 20, paddingVertical: 20 },
  disclaimerText: { fontSize: 12.5, color: GREY, lineHeight: 20, textAlign: 'center' },

  /* CTA — matches ASD Done button */
  cta: {
    backgroundColor: GREEN,
    borderRadius: 18,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  ctaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
});
