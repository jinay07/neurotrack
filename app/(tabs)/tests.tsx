import { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, StatusBar as RNStatusBar, Modal, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Colors } from '../../constants/colors';
import { Card } from '../../components/ui/Card';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../../store/useAppStore';

const TEST_MIN_AGES: Record<string, number> = {
  dyslexia: 5,
  dysgraphia: 5,
  adhd: 4,
  asd: 1,
};

export default function TestsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const highlight = params.highlight as string;
  const insets = useSafeAreaInsets();
  const { profile, currentChildId, setCurrentChildId } = useAppStore();

  const scrollViewRef = useRef<ScrollView>(null);
  const cardLayouts = useRef<Record<string, number>>({});

  const [showChildModal, setShowChildModal] = useState(false);
  const [selectedTest, setSelectedTest] = useState<{ id: string; route: string } | null>(null);

  useEffect(() => {
    if (highlight && cardLayouts.current[highlight] !== undefined) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          y: cardLayouts.current[highlight] - 20, // offset for padding
          animated: true,
        });
      }, 500); // 500ms delay to ensure everything is rendered before scrolling
    }
  }, [highlight]);

  const tests = [
    {
      id: 'dyslexia',
      title: 'Dyslexia Screening',
      subtitle: 'Starts with reading & spelling',
      gradient: ['#4CAF50', '#1B5E20'], // Green tone similar to Healthify
      features: [
        { icon: 'mic-outline', text: 'Real-time speech-to-text accuracy' },
        { icon: 'text-outline', text: 'Typing and spelling assessment' },
        { icon: 'pulse-outline', text: 'Instant AI-driven insights' },
      ],
      route: '/tests/dyslexia',
    },
    {
      id: 'dysgraphia',
      title: 'Dysgraphia Check',
      subtitle: 'Starts with handwriting analysis',
      gradient: ['#FF9800', '#E65100'],
      features: [
        { icon: 'pencil-outline', text: 'In-app canvas drawing' },
        { icon: 'camera-outline', text: 'Handwriting sample photo upload' },
        { icon: 'analytics-outline', text: 'Automatic alignment detection' },
      ],
      route: '/tests/dysgraphia',
    },
    {
      id: 'adhd',
      title: 'ADHD Screening',
      subtitle: 'Starts with focus & memory',
      gradient: ['#AB47BC', '#4A148C'],
      features: [
        { icon: 'flash-outline', text: 'Reaction time tracking' },
        { icon: 'extension-puzzle-outline', text: 'Sequence memory recall test' },
        { icon: 'stats-chart-outline', text: 'Attention deficit metrics' },
      ],
      route: '/tests/adhd',
    },
    {
      id: 'asd',
      title: 'ASD Survey',
      subtitle: 'Starts with behavioral observation',
      gradient: ['#42A5F5', '#0D47A1'],
      features: [
        { icon: 'people-outline', text: 'Social interaction tracking' },
        { icon: 'eye-outline', text: 'Eye contact behavioral scoring' },
        { icon: 'document-text-outline', text: 'Detailed 12-question profile' },
      ],
      route: '/tests/asd',
    },
  ];

  const handleTestPress = (testId: string, testRoute: string) => {
    if (!profile?.children || profile.children.length === 0) {
      Alert.alert("No Children Found", "Please add a child profile first in the Profile tab.");
      return;
    }
    setSelectedTest({ id: testId, route: testRoute });
    setShowChildModal(true);
  };

  const proceedWithTest = (childId: string, testRoute: string) => {
    setCurrentChildId(childId);
    setShowChildModal(false);
    router.push(testRoute as any);
  };

  const handleChildSelect = (child: any) => {
    if (!selectedTest) return;

    const minAge = TEST_MIN_AGES[selectedTest.id] || 0;
    if (child.age !== undefined && child.age < minAge) {
      Alert.alert(
        "Age Recommendation",
        `This screening is recommended for children ${minAge} years and older. The results might not be fully accurate for a ${child.age}-year-old.\n\nDo you want to proceed anyway?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Proceed", onPress: () => proceedWithTest(child.id, selectedTest.route) }
        ]
      );
    } else {
      proceedWithTest(child.id, selectedTest.route);
    }
  };


  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
      <StatusBar style="dark" />

      {/* Nav header — matches dyslexia pattern */}
      <View style={{ paddingTop: insets.top, backgroundColor: '#FFFFFF' }}>
        <View style={styles.navBar}>
          <View style={styles.navSpacer} />
          <Text style={styles.navTitle}>Tests</Text>
          <View style={styles.navSpacer} />
        </View>
      </View>

      {/* Content area — no footer bg color, transparent behind tab bar */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 }}
        showsVerticalScrollIndicator={true}
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      >
        <View style={{ marginTop: 16, marginBottom: 20 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#333', letterSpacing: -0.5, marginBottom: 4 }}>
            Recommended Screenings
          </Text>
          <Text style={{ fontSize: 13, color: '#666', fontWeight: '500' }}>
            Based on clinical early detection patterns
          </Text>
        </View>

        {tests.map((test) => (
          <TouchableOpacity
            key={test.id}
            activeOpacity={0.9}
            onPress={() => handleTestPress(test.id, test.route)}
            style={{ marginBottom: 24 }}
            onLayout={(e) => {
              cardLayouts.current[test.id] = e.nativeEvent.layout.y;
            }}
          >
            {/* Outer view holds the shadow — no overflow so shadow is never clipped */}
            <View style={styles.cardShadow}>
              {/* Inner view clips the gradient/banner to rounded corners */}
              <View style={styles.cardInner}>
                {/* Top Banner */}
                <View style={styles.cardImageContainer}>
                  <LinearGradient
                    colors={test.gradient as [string, string]}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.85)']}
                    style={styles.cardGradientOverlay}
                  />
                  <View style={styles.cardOverlayText}>
                    <Text style={styles.cardTitle}>{test.title}</Text>
                    <Text style={styles.cardSubtitle}>{test.subtitle}</Text>
                  </View>
                </View>

                {/* Feature list */}
                <View style={styles.cardContent}>
                  <Text style={styles.featuresHeading}>Explore All New AI Features:</Text>
                  {test.features.map((feature, idx) => (
                    <View key={idx} style={styles.featureRow}>
                      <Ionicons name={feature.icon as any} size={18} color={Colors.primary} />
                      <Text style={styles.featureText}>{feature.text}</Text>
                    </View>
                  ))}
                </View>

                {/* Full-width button flush to card bottom */}
                <View style={styles.button}>
                  <Text style={styles.buttonText}>Explore {test.title.split(' ')[0]}</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Child Selector Modal */}
      <Modal visible={showChildModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setShowChildModal(false)} />
          <View style={styles.modalContent}>
            <View style={styles.modalDragIndicator} />
            <Text style={styles.modalTitle}>Who is taking this test?</Text>
            <Text style={styles.modalSubtitle}>Select a child to continue to {tests.find(t => t.id === selectedTest?.id)?.title || 'the test'}.</Text>
            
            {(profile?.children || []).map(child => (
              <TouchableOpacity
                key={child.id}
                style={styles.childOption}
                onPress={() => handleChildSelect(child)}
              >
                <View style={styles.childAvatar}>
                  <MaterialCommunityIcons name="baby-face-outline" size={24} color={child.id === currentChildId ? '#196450' : '#777'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.childName, child.id === currentChildId && { color: '#196450', fontWeight: '700' }]}>
                    {child.name}
                  </Text>
                  <Text style={styles.childMeta}>
                    {child.age ? `${child.age} yrs` : 'Age unknown'} • {child.grade ? (/^\d+$/.test(child.grade) ? `Grade ${child.grade}` : child.grade) : 'Grade unknown'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#CCC" />
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={styles.manageBtn}
              onPress={() => {
                setShowChildModal(false);
                router.push('/profile');
              }}
            >
              <Text style={styles.manageBtnText}>Manage Profiles</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  // ── Nav header ────────────────────────────────────────────────
  navBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '600',
    color: '#111',
    letterSpacing: -0.2,
  },
  navSpacer: {
    width: 44,
  },

  // ── Cards ─────────────────────────────────────────────────────
  cardShadow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 12,
  },
  cardInner: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  cardImageContainer: {
    height: 180,
    position: 'relative',
  },
  cardGradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  cardOverlayText: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    right: 20,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  cardSubtitle: {
    color: '#E0E0E0',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 4,
  },
  cardContent: {
    padding: 20,
    paddingBottom: 20,
  },
  featuresHeading: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
    marginBottom: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    marginLeft: 12,
    fontSize: 13,
    color: '#111',
    fontWeight: '700',
  },
  button: {
    backgroundColor: '#196450',
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 24,
    minWidth: '100%',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 20,
  },
  modalDragIndicator: {
    width: 40,
    height: 5,
    backgroundColor: '#DDD',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
    lineHeight: 20,
  },
  childOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  childAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  childName: {
    fontSize: 16,
    color: '#111',
    fontWeight: '500',
    marginBottom: 2,
  },
  childMeta: {
    fontSize: 12,
    color: '#888',
  },
  manageBtn: {
    marginTop: 20,
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: '#F0F9F6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#196450',
  },
  manageBtnText: {
    color: '#196450',
    fontWeight: '700',
    fontSize: 14,
  }
});
