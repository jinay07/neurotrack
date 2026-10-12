import { useEffect, useState } from 'react';
import { Platform, 
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
 } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { DysgraphiaResult } from '../../types';

const GREEN = '#196450';
const GREEN_BG = '#E8F5E9';
const AMBER = '#D97706';
const AMBER_BG = '#FFFBEB';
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
export default function DysgraphiaResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { latestResult } = useAppStore();
  const [isLoading, setIsLoading] = useState(true);

  const result = latestResult as DysgraphiaResult | undefined;
  const isDysgraphia = result?.disorder === 'dysgraphia';

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
      if (!isDysgraphia) router.navigate('/(tabs)/dashboard');
    }, 500);
    return () => clearTimeout(timer);
  }, [isDysgraphia, router]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={GREEN} />
      </View>
    );
  }

  if (!isDysgraphia || !result) return null;

  const pos = result.screenPositive;
  const outcomeColor = pos ? AMBER : GREEN;
  const outcomeBg   = pos ? AMBER_BG : GREEN_BG;
  const outcomeIcon  = pos ? 'alert-circle' : 'checkmark-circle';
  const outcomeLabel = pos ? 'Evaluation Recommended' : 'No Concerns Detected';
  const outcomeBody  = pos
    ? 'The AI detected patterns often associated with dysgraphia. A comprehensive evaluation by an occupational therapist or specialist is recommended.'
    : 'The AI did not detect significant patterns associated with dysgraphia at this time.';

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
          <Text style={s.navTitle}>Dysgraphia Screening Result</Text>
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
              ? 'This result does not constitute a diagnosis of Dysgraphia.'
              : "If you continue to have concerns about handwriting, speak with an occupational therapist."}
          </Text>
        </Animated.View>

        {/* ── Score strip ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(100)} style={s.scoreStrip}>

          {/* Raw Score */}
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <View style={[s.scoreCircle, { borderColor: outcomeColor }]}>
                <Text style={[s.scoreMain, { color: outcomeColor }]}>{result.probability?.toFixed(0) || '0'}</Text>
                <Text style={[s.scoreSub, { color: outcomeColor }]}>%</Text>
              </View>
            </View>
            <Text style={s.scoreLabel}>AI Probability</Text>
          </View>

          {/* Vertical divider */}
          <View style={s.vDivider} />

          {/* Threshold */}
          <View style={s.scoreBlock}>
            <View style={s.scoreValueWrap}>
              <Text style={[s.scoreMain, { color: DARK }]}>≥ 50%</Text>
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
          <LabRow label="Screening Tool" value="AI Handwriting Analysis" />
          <LabRow label="Method" value={result.method === 'canvas' ? 'Digital Input' : 'Upload'} />
          <LabRow label="Outcome" value={pos ? 'Evaluation Recommended' : 'No Concerns Detected'} accent={outcomeColor} last={!(result.issues && result.issues.length > 0) && !result.imageUrl && !result.localImageBase64} />
        </Animated.View>

        {/* ── GAP ── */}
        {result.issues && result.issues.length > 0 && <View style={s.sectionGap} />}

        {/* ══ DETECTED OBSERVATIONS ══ */}
        {result.issues && result.issues.length > 0 && (
          <Animated.View entering={FadeInDown.duration(400).delay(180)}>
            <Section title="Detected Observations" noBottomBorder />
            <View style={s.issuesBlock}>
              {result.issues.map((issue, idx) => (
                <View key={idx} style={s.issueRow}>
                  <View style={s.bulletDot} />
                  <Text style={s.issueText}>{issue}</Text>
                </View>
              ))}
            </View>
          </Animated.View>
        )}

        {/* ── GAP ── */}
        {(result.imageUrl || result.localImageBase64) && <View style={s.sectionGap} />}

        {/* ══ UPLOADED IMAGE ══ */}
        {(result.imageUrl || result.localImageBase64) && (
          <Animated.View entering={FadeInDown.duration(400).delay(220)}>
            <Section title="Analyzed Sample" />
            <View style={{ padding: 20, backgroundColor: '#FFFFFF', alignItems: 'center' }}>
              <Image 
                source={{ uri: result.imageUrl || `data:image/jpeg;base64,${result.localImageBase64}` }} 
                style={{ width: '100%', height: 200, resizeMode: 'contain', borderRadius: 8, borderWidth: 1, borderColor: DIVIDER }}
              />
            </View>
          </Animated.View>
        )}

        {/* ── Disclaimer ── */}
        <Animated.View entering={FadeInDown.duration(400).delay(260)} style={s.disclaimer}>
          <Text style={s.disclaimerText}>
            NeuroTrack provides preliminary screening information and does not diagnose Dysgraphia. Diagnosis requires evaluation by an appropriately qualified professional.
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

  issuesBlock: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: DIVIDER,
  },
  issueRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: DARK,
    marginTop: 6,
    marginRight: 10,
  },
  issueText: {
    flex: 1,
    fontSize: 14,
    color: DARK,
    lineHeight: 20,
    fontWeight: '500'
  },

  disclaimer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  disclaimerText: { fontSize: 12.5, color: GREY, lineHeight: 20, textAlign: 'center' },

  /* CTA */
  cta: {
    backgroundColor: GREEN,
    borderRadius: 24,
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  ctaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
});
