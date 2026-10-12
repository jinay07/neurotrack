import { useState } from 'react';
import { Platform,  View, Text, StyleSheet  } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons } from '@expo/vector-icons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Colors } from '../../constants/colors';
import { TestHistoryList } from '../../components/ui/TestHistoryList';

type Step = 'intro' | 'age_4_5' | 'age_6_8' | 'age_9_13' | 'age_14_18' | 'unsupported';

export default function DyslexiaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, recentTests, currentChildId } = useAppStore();

  const dyslexiaHistory = recentTests.filter(t => t.disorder === 'dyslexia' && (!currentChildId || t.childId === currentChildId));

  const [currentStep, setCurrentStep] = useState<Step>('intro');

  const handleStart = () => {
    const age = profile?.age || 0;

    if (age < 4 || age > 18) {
      setCurrentStep('unsupported');
    } else if (age >= 4 && age <= 5) {
      setCurrentStep('age_4_5');
    } else if (age >= 6 && age <= 8) {
      setCurrentStep('age_6_8');
    } else if (age >= 9 && age <= 13) {
      setCurrentStep('age_9_13');
    } else if (age >= 14 && age <= 18) {
      setCurrentStep('age_14_18');
    }
  };

  const handleBack = () => {
    if (currentStep === 'intro') {
      router.back();
    } else {
      setCurrentStep('intro');
    }
  };

  const renderNavHeader = (title: string, showBack = false) => (
    <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
      <View style={styles.navBar}>
        {showBack ? (
          <Button 
            variant="ghost" 
            label="" 
            icon={<Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={28} color="#111827" />} 
            onPress={handleBack}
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
      {renderNavHeader('Dyslexia Screening', true)}

      <Animated.ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={true}>
        
        {/* INTRO STEP */}
        {currentStep === 'intro' && (
          <Animated.View entering={FadeInDown.duration(400)}>
            <View style={{ marginTop: 8, marginBottom: 24 }}>
              <Text style={styles.sectionTitle}>Reading & Dyslexia Screening</Text>
              <Text style={styles.sectionSubtitle}>
                This screening looks at important reading skills that can help identify areas where a child may need additional support or further evaluation.
              </Text>
            </View>

            <Card variant="elevated" style={styles.warningCard}>
              <View style={styles.warningRow}>
                <Ionicons name="alert-circle" size={24} color="#DC2626" />
                <Text style={styles.warningCardText}>
                  <Text style={{ fontWeight: '800' }}>Important{'\n'}</Text>
                  This screening does not diagnose Dyslexia or Specific Learning Disorder. It is a preliminary screening tool and does not replace assessment by a qualified professional.
                </Text>
              </View>
            </Card>

            <Button 
              label="Continue" 
              size="lg" 
              icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />} 
              iconPosition="right"
              onPress={handleStart} 
            />

            {/* Test History Section */}
            <View style={{ marginTop: 40, marginBottom: 16 }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: '#111827', marginBottom: 16 }}>
                Past Results
              </Text>
              <TestHistoryList 
                results={dyslexiaHistory} 
                onPressItem={(result) => {
                  // In a real app we'd load the result back into state
                  // For now, this requires hooking into dyslexia store state, 
                  // but we'll navigate to results as a placeholder
                  router.push({ pathname: '/tests/dyslexia/results' });
                }}
                getChildName={(childId) => profile?.children?.find(c => c.id === childId)?.name || 'Unknown Child'}
              />
            </View>
          </Animated.View>
        )}

        {/* AGE 4-5 PREPARATION */}
        {currentStep === 'age_4_5' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.successIconCircle}>
                <MaterialCommunityIcons name="alpha-a" size={48} color={Colors.primary} />
            </View>
            <Text style={styles.successTitle}>Early Literacy Screening</Text>
            <Text style={styles.successText}>
              This screening focuses on early skills that support learning to read.
            </Text>
            
            <Card variant="outlined" style={styles.listContainer}>
              <View style={styles.listItemRow}>
                 <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                 <Text style={styles.listItem}>Sound awareness</Text>
              </View>
              <View style={styles.listItemRow}>
                 <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                 <Text style={styles.listItem}>Letter-sound skills</Text>
              </View>
            </Card>
            
            <Text style={styles.noteText}>
              The activities will be designed for younger children and will not provide a Dyslexia diagnosis.
            </Text>

            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Start: Sound Awareness" 
                size="lg" 
                icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />} 
                iconPosition="right"
                onPress={() => router.push('/tests/dyslexia/sound-awareness')} 
              />
            </View>
          </Animated.View>
        )}

        {/* AGE 6-8 PREPARATION */}
        {currentStep === 'age_6_8' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.successIconCircle}>
                <MaterialCommunityIcons name="book-open-variant" size={42} color={Colors.primary} />
            </View>
            <Text style={styles.successTitle}>Reading &amp; Literacy Screening</Text>
            <Text style={styles.successText}>
              This screening will look at key reading skills commonly assessed when a child has difficulty learning to read.
            </Text>
            
            <Card variant="outlined" style={styles.listContainer}>
              <View style={styles.listItemRow}><Ionicons name="checkmark-circle" size={20} color={Colors.primary} /><Text style={styles.listItem}>Letter-Sound Knowledge</Text></View>
              <View style={styles.listItemRow}><Ionicons name="checkmark-circle" size={20} color={Colors.primary} /><Text style={styles.listItem}>Basic Word Reading</Text></View>
              <View style={styles.listItemRow}><Ionicons name="checkmark-circle" size={20} color={Colors.primary} /><Text style={styles.listItem}>Nonword Decoding</Text></View>
              <View style={styles.listItemRow}><Ionicons name="checkmark-circle" size={20} color={Colors.primary} /><Text style={styles.listItem}>Oral Reading Fluency &amp; Comprehension</Text></View>
              {profile?.age && profile.age >= 7 && (
                <View style={styles.listItemRow}><Ionicons name="checkmark-circle" size={20} color={Colors.primary} /><Text style={styles.listItem}>Spelling of Common Words</Text></View>
              )}
            </Card>
            
            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Start: Letter-Sound Skills" 
                size="lg" 
                icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />} 
                iconPosition="right"
                onPress={() => router.push('/tests/dyslexia/letter-sound')} 
              />
            </View>
          </Animated.View>
        )}

        {/* AGE 9-13 — ASER Basic Word Reading */}
        {currentStep === 'age_9_13' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.successIconCircle}>
                <MaterialCommunityIcons name="book-open-variant" size={42} color={Colors.primary} />
            </View>
            <Text style={styles.successTitle}>Reading &amp; Literacy Screening</Text>
            <Text style={styles.successText}>
              This screening looks at word reading skills for your child's age group.
            </Text>

            <Card variant="outlined" style={styles.listContainer}>
              <View style={styles.listItemRow}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                <Text style={styles.listItem}>Basic Word Reading (ASER)</Text>
              </View>
              <View style={styles.listItemRow}>
                <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                <Text style={styles.listItem}>Oral Reading Fluency &amp; Comprehension</Text>
              </View>
              {profile?.age && profile.age <= 11 && (
                <View style={styles.listItemRow}>
                  <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                  <Text style={styles.listItem}>Spelling of Common Words</Text>
                </View>
              )}
            </Card>
            
            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Start: Basic Word Reading" 
                size="lg" 
                icon={<Ionicons name="arrow-forward" size={20} color="#FFFFFF" />} 
                iconPosition="right"
                onPress={() => router.push('/tests/dyslexia/word-reading')} 
              />
            </View>
          </Animated.View>
        )}

        {/* AGE 14-18 PREPARATION */}
        {currentStep === 'age_14_18' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.successIconCircle}>
                <MaterialCommunityIcons name="school-outline" size={48} color={Colors.primary} />
            </View>
            <Text style={styles.successTitle}>Adolescent Reading Screening</Text>
            <Text style={styles.successText}>
              NeuroTrack is preparing an age-appropriate reading assessment for adolescents using validated research tools.
            </Text>
            
            <Text style={styles.noteText}>
              The younger-child screening will not be used because reading assessments need to match the child's age and educational level.
            </Text>
            
            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Return to Tests" 
                variant="secondary"
                size="lg" 
                onPress={() => router.back()} 
              />
            </View>
          </Animated.View>
        )}

        {/* UNSUPPORTED STEP */}
        {currentStep === 'unsupported' && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.centerContent}>
            <View style={styles.errorIconCircle}>
                <Ionicons name="close-circle-outline" size={64} color="#DC2626" />
            </View>
            <Text style={styles.errorTitle}>Screening Not Available</Text>
            <Text style={styles.errorText}>
              This Dyslexia screening is currently designed for children and adolescents aged 4 to 18 years.
            </Text>
            
            <View style={{ width: '100%', marginTop: 8 }}>
              <Button 
                label="Return to Tests" 
                variant="secondary"
                size="lg" 
                onPress={() => router.back()} 
              />
            </View>
          </Animated.View>
        )}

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

  warningCard: { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', marginBottom: 16 },
  warningRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  warningCardText: { flex: 1, fontSize: 15, fontWeight: '500', color: '#991B1B', lineHeight: 22 },

  centerContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  
  errorIconCircle: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  errorTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 12, textAlign: 'center', letterSpacing: -0.5 },
  errorText: { fontSize: 16, color: '#4B5563', textAlign: 'center', lineHeight: 24, marginBottom: 8 },

  successIconCircle: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  successTitle: { fontSize: 26, fontWeight: '800', color: '#111827', marginBottom: 12, textAlign: 'center', letterSpacing: -0.5 },
  successText: { fontSize: 16, color: '#4B5563', textAlign: 'center', lineHeight: 24, marginBottom: 16 },
  
  listContainer: { width: '100%', marginBottom: 16, backgroundColor: '#FFFFFF', padding: 24 },
  listItemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  listItem: { fontSize: 16, color: '#374151', fontWeight: '600' },

  noteText: { fontSize: 14, color: '#6B7280', textAlign: 'center', lineHeight: 22, fontWeight: '500' },

  infoBanner: { width: '100%', backgroundColor: '#F0F9F6', borderColor: '#86EFAC' },
  infoBannerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, justifyContent: 'center' },
  infoBannerText: { fontSize: 16, fontWeight: '700', color: Colors.primary },
});
