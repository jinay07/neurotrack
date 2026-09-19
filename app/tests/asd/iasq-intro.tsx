import { useState, useRef } from 'react';
import { Platform,  View, Text, TouchableOpacity, StyleSheet  } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Colors } from '../../../constants/colors';

export default function IasqIntroScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { assessmentId, informant } = useLocalSearchParams<{
    assessmentId: string;
    informant: 'parent' | 'caregiver';
  }>();

  const [showResearch, setShowResearch] = useState(false);
  const scrollRef = useRef<any>(null);

  const handleStart = () => {
    router.push({ pathname: '/tests/asd/questionnaire', params: { assessmentId, informant } } as any);
  };

  const renderNavHeader = (title: string, showBack = false) => (
    <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
      <View style={styles.navBar}>
        {showBack ? (
          <Button 
            variant="ghost" 
            label="" 
            icon={<Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={28} color="#111827" />} 
            onPress={() => router.back()}
            style={{ width: 44, paddingHorizontal: 0, justifyContent: 'center', alignItems: 'center' }}
          />
        ) : (
          <View style={styles.navSpacer} />
        )}
        <Text style={styles.navTitle}>{title}</Text>
        <View style={styles.navSpacer} />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      {renderNavHeader('IASQ Screening', true)}

      <Animated.ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={true}>
        <Animated.View entering={FadeInDown.duration(400)}>
          <View style={{ marginTop: 8, marginBottom: 24 }}>
            <Text style={styles.sectionTitle}>Autism Screening Questionnaire</Text>
            <Text style={styles.sectionSubtitle}>
              This section uses the Indian Autism Screening Questionnaire (IASQ), a validated 10-item screening tool that asks about specific social, communication, and behavioural patterns.
            </Text>
          </View>

          <Card variant="elevated" style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="information-outline" size={24} color="#196450" />
              <Text style={styles.infoCardText}>
                Your answers are scored using the questionnaire’s validated scoring method.
              </Text>
            </View>
          </Card>

          <Card variant="elevated" style={styles.warningCard}>
            <View style={styles.warningRow}>
              <Ionicons name="alert-circle" size={24} color="#DC2626" />
              <Text style={styles.warningCardText}>
                <Text style={{ fontWeight: '800' }}>Important{'\n'}</Text>
                The IASQ is a screening tool, not a diagnostic test. A screening result may indicate that further professional evaluation is recommended.
              </Text>
            </View>
          </Card>

          {/* Research basis toggle */}
          <TouchableOpacity
            style={[styles.researchToggle, { width: '100%' }]}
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
            <Animated.View entering={FadeInDown.duration(250)} style={[styles.researchBox, { width: '100%', marginTop: 8 }]}>
              <View style={styles.researchRow}>
                <Text style={styles.researchLabel}>Assessment</Text>
                <Text style={styles.researchValue}>Indian Autism Screening Questionnaire (IASQ)</Text>
              </View>
              <View style={styles.researchRow}>
                <Text style={styles.researchLabel}>Organisation</Text>
                <Text style={styles.researchValue}>Chakraborty et al. (2021)</Text>
              </View>
              <View style={styles.researchRow}>
                <Text style={styles.researchLabel}>Application</Text>
                <Text style={styles.researchValue}>Autism Spectrum Disorder Screening</Text>
              </View>
              <Text style={[styles.researchText, { marginTop: 10, fontSize: 12, color: '#9CA3AF' }]}>
                The IASQ is a culturally adapted, validated screening instrument developed to identify children at risk for Autism Spectrum Disorder.
              </Text>
            </Animated.View>
          )}

          <View style={{ width: '100%', marginTop: 16 }}>
            <Button 
              label="Start IASQ" 
              size="lg" 
              icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />} 
              iconPosition="right"
              onPress={handleStart} 
            />
          </View>
          
          <Text style={styles.attribution}>
            IASQ — Indian Autism Screening Questionnaire · Chakraborty et al., 2021 · CC0 Public Domain
          </Text>
        </Animated.View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollContent: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 60, flexGrow: 1 },
  navBar: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  navTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#111827', letterSpacing: -0.3 },
  navSpacer: { width: 44 },

  sectionTitle: { fontSize: 28, fontWeight: '900', color: '#111827', letterSpacing: -0.5, marginBottom: 8 },
  sectionSubtitle: { fontSize: 16, color: '#4B5563', fontWeight: '500', lineHeight: 24 },

  infoCard: { backgroundColor: '#F0F9F6', borderColor: '#C8E6C9', marginBottom: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  infoCardText: { flex: 1, fontSize: 15, fontWeight: '500', color: '#196450', lineHeight: 22 },

  warningCard: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', marginBottom: 16 },
  warningRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  warningCardText: { flex: 1, fontSize: 15, fontWeight: '500', color: '#991B1B', lineHeight: 22 },

  attribution: { textAlign: 'center', fontSize: 12, color: '#9CA3AF', marginTop: 32 },

  researchToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12 },
  researchToggleText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
  researchBox: { backgroundColor: '#F9FAFB', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  researchText: { fontSize: 13, color: '#374151', lineHeight: 20 },
  researchRow: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  researchLabel: { fontSize: 12, fontWeight: '700', color: '#6B7280', width: 90 },
  researchValue: { fontSize: 12, color: '#374151', flex: 1, flexWrap: 'wrap' },
});
