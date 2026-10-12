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
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AsdIasqResult } from '../../types';

const GREEN = '#196450';
const GREEN_BG = '#E8F5E9';
const AMBER = '#D97706';
const AMBER_BG = '#FFFBEB';
const RED = '#C62828';
const RED_BG = '#FFEBEE';
const DARK = '#111827';
const GREY = '#6B7280';
const DIVIDER = '#E5E7EB';
// Gap between sections — light grey so it's clearly different from white section headers
const GAP_COLOR = '#F3F4F6';

/* ─────────────────────────────────────────────────────────────────
   Lab row: label left, value right, consistent 14px, hairline bottom
───────────────────────────────────────────────────────────────── */
function LabRow({ label, value, last = false, accent }: {
  label: string; value?: string; last?: boolean; accent?: string;
}) {
  const display = (value && value.trim()) ? value : '—';
  return (
    <View style={[r.row, last && r.lastRow]}>
      <Text style={r.label}>{label}</Text>
      <Text
        style={[r.value, accent ? { color: accent } : null]}
        numberOfLines={3}
      >
        {display}
      </Text>
    </View>
  );
}
const r = StyleSheet.create({
  // Every row always has a bottom divider — including the last
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: DIVIDER,
  },
  lastRow: {},  // kept for API compat, no longer strips border
  label: { flex: 1, fontSize: 14, color: GREY, fontWeight: '500' },
  value: { flex: 1.2, fontSize: 14, color: DARK, fontWeight: '600', textAlign: 'right' },
});

/* ─────────────────────────────────────────────────────────────────
   Section header — white bg, both top & bottom borders.
   Pass noBottomBorder when something flows directly under it
   (regression warning, context note) so no double-line appears.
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
  // When sub-content (warning, context note) flows directly under: no bottom border + less bottom padding
  noBottom: { borderBottomWidth: 0, paddingBottom: 6 },
  title: { fontSize: 15, fontWeight: '700', color: DARK },
});

/* ─────────────────────────────────────────────────────────────────
   Main screen
───────────────────────────────────────────────────────────────── */
export default function ASDResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { latestResult } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);

  const result = latestResult as AsdIasqResult | undefined;
  const isIasq = result?.disorder === 'asd' && result?.testType === 'ASD_SCREENING';

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
      if (!isIasq) router.navigate('/(tabs)/dashboard');
    }, 500);
    return () => clearTimeout(timer);
  }, [isIasq, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  if (!isIasq || !result) return null;

  const pos = result.screenPositive;
  const dh = result.developmentalHistory as any;
  const fc = result.functioningContext as any;

  const outcomeColor = pos ? AMBER : GREEN;
  const outcomeBg   = pos ? AMBER_BG : GREEN_BG;
  const outcomeIcon  = pos ? 'alert-circle' : 'checkmark-circle';
  const outcomeLabel = pos ? 'Evaluation Recommended' : 'No Concerns Detected';
  const outcomeBody  = pos
    ? 'Your responses met the IASQ screening threshold. A comprehensive developmental evaluation by a qualified healthcare professional is recommended.'
    : 'Your responses did not meet the IASQ screening threshold for recommending further autism evaluation at this time.';

  return (
    <View style={s.screen}>
      <StatusBar style="dark" />

      {/* Nav bar */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: DIVIDER }}>
        <View style={s.navBar}>
          <TouchableOpacity
            style={s.navBack}
            onPress={() => router.back()}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={26} color={DARK} />
          </TouchableOpacity>
          <Text style={s.navTitle}>Autism Screening Result</Text>
          <View style={s.navSpacer} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={true} contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>

        {/* ── Outcome hero ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(60)} style={[s.hero, { backgroundColor: outcomeBg }]}>
          <Ionicons name={outcomeIcon as any} size={40} color={outcomeColor} />
          <Text style={[s.heroTitle, { color: outcomeColor }]}>{outcomeLabel}</Text>
          <Text style={[s.heroBody, { color: outcomeColor, opacity: 0.85 }]}>{outcomeBody}</Text>
          <Text style={[s.heroNote, { color: outcomeColor, opacity: 0.65 }]}>
            {pos
              ? 'This result does not constitute a diagnosis of Autism Spectrum Disorder.'
              : "If you continue to have concerns about your child's development, speak with a qualified healthcare professional."}
          </Text>
        </Animated.View>

        {/* ── Score strip ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(100)} style={s.scoreStrip}>

          {/* Raw Score */}
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <View style={[s.scoreCircle, { borderColor: outcomeColor }]}>
                <Text style={[s.scoreMain, { color: outcomeColor }]}>{result.score}</Text>
                <Text style={[s.scoreSub, { color: outcomeColor }]}>/{result.maxScore || 10}</Text>
              </View>
            </View>
            <Text style={s.scoreLabel}>Raw Score</Text>
          </View>

          {/* Vertical divider */}
          <View style={s.vDivider} />

          {/* Threshold */}
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <Text style={[s.scoreMain, { color: DARK }]}>≥ {result.cutoff || 1}</Text>
            </View>
            <Text style={s.scoreLabel}>Screening Threshold</Text>
          </View>

          {/* Vertical divider */}
          <View style={s.vDivider} />

          {/* Status */}
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <Text style={[s.scoreMain, { color: outcomeColor, fontSize: 18, textAlign: 'center' }]} numberOfLines={2}>
                {pos ? 'EVALUATION\nRECOMMENDED' : 'NO\nCONCERNS'}
              </Text>
            </View>
            <Text style={s.scoreLabel}>Outcome</Text>
          </View>

        </Animated.View>

        {/* ── GAP ── */}
        <View style={s.sectionGap} />

        {/* ══ SCREENING DETAILS ══ */}
        <Animated.View entering={FadeInDown.duration(400).delay(140)}>
          <Section title="Screening Details" />
          <LabRow label="Screening Tool" value="Indian Autism Screening Questionnaire (IASQ)" />
          <LabRow label="Assessment Version" value={result.instrument?.assessmentVersion || 'ASD_IASQ_V1'} />
          <LabRow
            label="Informant"
            value={result.informant
              ? result.informant.charAt(0).toUpperCase() + result.informant.slice(1)
              : 'Unknown'}
          />
          <LabRow label="Questions Completed" value="10 / 10" />
          <LabRow label="Outcome" value={pos ? 'Evaluation Recommended' : 'No Concerns Detected'} accent={outcomeColor} />
          <LabRow label="Source" value={result.instrument?.source || 'Chakraborty et al., 2021'} />
          <LabRow label="Licence" value={result.instrument?.license || 'CC0 Public Domain'} last />
        </Animated.View>

        {/* ── GAP ── */}
        {dh && <View style={s.sectionGap} />}

        {/* ══ DEVELOPMENTAL HISTORY ══ */}
        {dh && (
          <Animated.View entering={FadeInDown.duration(400).delay(180)}>
            {/* If regression warning follows: remove section header bottom border to avoid double line */}
            <Section title="Developmental History" noBottomBorder={!!dh.regressionReported} />

            {dh.regressionReported && (
              <View style={s.alertBanner}>
                <Ionicons name="warning-outline" size={17} color={RED} />
                <Text style={s.alertText}>
                  Developmental regression was reported. Please discuss this with a qualified healthcare professional.
                </Text>
              </View>
            )}

            <LabRow label="Speech / Language Concerns" value={dh.speechLanguageConcern} />
            <LabRow label="Concerns First Noticed" value={dh.firstConcernAgeBand} />
            <LabRow label="Previous Developmental Evaluation" value={dh.previousDevelopmentalEvaluation} />
            <LabRow
              label="Existing Diagnosis"
              value={
                (dh.diagnoses || []).length > 0
                  ? dh.diagnoses.join(', ')
                  : dh.existingDiagnosis || 'None reported'
              }
            />
            <LabRow
              label="Current Support / Therapy"
              value={
                (dh.currentSupports || []).length > 0
                  ? dh.currentSupports.join(', ')
                  : 'None'
              }
            />
            <LabRow label="Family History" value={dh.familyHistory} />
            <LabRow
              label="Primary Concern"
              value={dh.primaryConcern === 'Other' ? dh.primaryConcernOther : dh.primaryConcern}
              last
            />
          </Animated.View>
        )}

        {/* ── GAP ── */}
        {fc && <View style={s.sectionGap} />}

        {/* ══ DAILY FUNCTIONING ══ */}
        {fc && (
          <Animated.View entering={FadeInDown.duration(400).delay(220)}>
            {/* noBottomBorder: context note flows directly under header, no double line */}
            <Section title="Daily Functioning" noBottomBorder />
            <View style={s.contextNote}>
              <Ionicons name="information-circle-outline" size={14} color={GREY} />
              <Text style={s.contextNoteText}>
                Contextual information only — does not affect screening score
              </Text>
            </View>
            <LabRow label="Everyday Activities & Support" value={fc.everydayActivitiesSupport} />
            <LabRow label="Learning / School Impact" value={fc.schoolLearningImpact} />
            <LabRow label="Family & Community Participation" value={fc.familyCommunityImpact} />
            <LabRow label="Support When Overwhelmed" value={fc.regulationSupportNeeded} />
            <LabRow label="Additional Supervision Needed" value={fc.supervisionSupportNeeded} />
            <LabRow label="Overall Independence" value={fc.overallFunctionalImpact} last />
          </Animated.View>
        )}

        {/* ── Disclaimer ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(260)} style={s.disclaimer}>
          <Text style={s.disclaimerText}>
            NeuroTrack provides preliminary screening information and does not diagnose Autism Spectrum Disorder. Diagnosis requires evaluation by an appropriately qualified healthcare professional.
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

const SCORE_FONT = 22;  // All three main values — same size
const LABEL_FONT = 12;  // All three sub-labels — same size

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },

  /* Nav */
  navBar: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navBack: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '600', color: '#111', letterSpacing: -0.2 },
  navSpacer: { width: 44 },

  /* Hero */
  hero: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 24, gap: 10 },
  heroTitle: { fontSize: 19, fontWeight: '800', textAlign: 'center', letterSpacing: -0.3 },
  heroBody: { fontSize: 14, lineHeight: 21, textAlign: 'center', fontWeight: '500' },
  heroNote: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 4 },

  /* Score strip — white background */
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
  // Fixed-height wrapper so all three value areas are same height → labels align
  scoreValueWrap: { height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  /* Vertical divider — marginHorizontal gives even spacing left & right from each block's content */
  vDivider: { width: 1, height: 62, backgroundColor: '#9CA3AF', marginHorizontal: 12 },
  /* Score circle only around X/10 */
  scoreCircle: {
    flexDirection: 'row',
    alignItems: 'baseline',
    borderWidth: 2,
    borderRadius: 36,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  scoreMain: { fontSize: SCORE_FONT, fontWeight: '800', textAlign: 'center' },
  scoreSub: { fontSize: LABEL_FONT + 1, fontWeight: '600', marginLeft: 1 },
  scoreLabel: { fontSize: LABEL_FONT, color: GREY, fontWeight: '500', textAlign: 'center' },

  /* Section gap — clearly grey so user can distinguish from white section headers */
  sectionGap: { height: 20, backgroundColor: GAP_COLOR },

  /* Alert banner — no top border (header already provides it via noBottomBorder=false path, or is merged) */
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: RED_BG,
    borderBottomWidth: 1,
    borderColor: '#FFCDD2',
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  alertText: { flex: 1, fontSize: 13, fontWeight: '500', lineHeight: 19, color: RED },

  /* Context note — no border at all; section header top border covers the top,
     first LabRow's own borderBottomColor covers the visual start of data */
  contextNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: DIVIDER,
  },
  contextNoteText: { fontSize: 12, color: GREY },

  disclaimer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  disclaimerText: { fontSize: 12.5, color: GREY, lineHeight: 20, textAlign: 'center' },

  /* CTA */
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
