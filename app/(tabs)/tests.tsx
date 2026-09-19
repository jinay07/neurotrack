import { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, StatusBar as RNStatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { Card } from '../../components/ui/Card';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

export default function TestsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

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
            onPress={() => router.push(test.route as any)}
            style={{ marginBottom: 24 }}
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
});
