import { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, Dimensions, Text, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../hooks/useAuth';
import { useAppStore } from '../store/useAppStore';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';

const { width, height } = Dimensions.get('window');

// #0A322C is the new primary dark background color
const BRAND_GREEN = '#0A322C'; 

export default function AnimatedSplashScreen() {
  const router = useRouter();
  const { user, isInitializing } = useAuth();
  const { profile } = useAppStore();
  const [animationFinished, setAnimationFinished] = useState(false);

  const logoScale = useRef(new Animated.Value(0.94)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const dividerWidth = useRef(new Animated.Value(0)).current;
  const taglineWidth = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  // Expected target width for the divider based on logo width ~ 240px
  const targetDividerWidth = width * 0.55; 

  useEffect(() => {
    // Hide the native splash screen as soon as the animated one is ready to start
    SplashScreen.hideAsync();

    // Start animation sequence
    Animated.sequence([
      // 0-600ms: logo gently fades and scales up
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
      ]),
      
      // 600-1600ms pause (1sec delay)
      Animated.delay(1000),

      // 1600-2800ms: Divider line and Tagline reveal TOGETHER (1200ms)
      Animated.parallel([
        Animated.timing(dividerWidth, {
          toValue: targetDividerWidth,
          duration: 1200,
          useNativeDriver: false,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(taglineWidth, {
          toValue: 400, // Increased max width to prevent truncation of "tomorrow"
          duration: 1200,
          useNativeDriver: false,
          easing: Easing.inOut(Easing.ease),
        }),
      ]),

      // 2800-5300ms: Hold (longer, 2500ms)
      Animated.delay(2500),
    ]).start(() => {
      setAnimationFinished(true);
    });
  }, []);

  useEffect(() => {
    // Only navigate when both initialization is complete and animation has finished its primary sequence.
    if (!isInitializing && animationFinished) {
      // 2300-2600ms: full-screen fade out (300ms fade)
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        // Handoff to appropriate route
        if (user) {
          if (profile && !profile.onboardingComplete) {
            router.replace('/(auth)/onboarding');
          } else {
            router.replace('/(tabs)/dashboard');
          }
        } else {
          router.replace('/(auth)/login');
        }
      });
    }
  }, [isInitializing, animationFinished, user, router]);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      <StatusBar style="light" hidden={true} />
      
      <LinearGradient
        colors={['#1A4C42', '#134139', '#0A322C', '#072A25', '#042320']}
        style={StyleSheet.absoluteFill}
      />
      
      <View style={styles.centerContent}>
        {/* Logo Container with Glow */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Animated.Image
            source={require('../assets/images/neurotrack_logo.png')}
            style={styles.logo}
            resizeMode="contain"
            accessible={false}
          />
        </Animated.View>

        {/* Divider */}
        <Animated.View style={[styles.divider, { width: dividerWidth }]} accessible={false} />

        {/* Tagline Reveal Mask */}
        <Animated.View
          style={{
            width: taglineWidth,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 4, // slight spacing below divider
          }}
        >
          <Text
            style={[
              styles.tagline,
              { width: 400 }, // Fixed wide width to prevent truncation
            ]}
            numberOfLines={1}
          >
            Understand today, brighter tomorrow
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BRAND_GREEN,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  logoContainer: {
    // Add glow effect similar to the reference image
    shadowColor: '#E8F5E9',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12, // Reduced glow
    shadowRadius: 20, // Tighter glow
    elevation: 10,
    marginBottom: 10,
  },
  logo: {
    width: 240,
    height: 240, // Ensure exact aspect ratio control isn't warped
  },
  divider: {
    height: 1,
    backgroundColor: '#FFFFFF',
    marginTop: 10,
    marginBottom: 20,
    opacity: 0.6,
  },
  tagline: {
    color: '#E8F5E9',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: Platform.OS === 'android' ? 16 : 18,
    letterSpacing: 0.5,
    textAlign: 'center',
  }
});
