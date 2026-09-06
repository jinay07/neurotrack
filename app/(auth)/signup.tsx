import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter, Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, TextInput } from '../../components/ui/TextFix';
import { signUp, signInWithGoogle } from '../../services/firebase/auth';
import { Colors } from '../../constants/colors';

export default function SignupScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleEmailChange = (text: string) => {
    setEmail(text);
    if (text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      setEmailError('Please enter a valid email address');
    } else {
      setEmailError('');
    }
  };

  const handlePasswordChange = (text: string) => {
    setPassword(text);
    if (!text) {
      setPasswordError('');
    } else if (text.length < 8) {
      setPasswordError('Password must be at least 8 characters');
    } else if (!/(?=.*[A-Z])/.test(text)) {
      setPasswordError('Password must contain at least one uppercase letter');
    } else if (!/(?=.*\d)/.test(text)) {
      setPasswordError('Password must contain at least one number');
    } else if (!/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(text)) {
      setPasswordError('Password must contain at least one special character');
    } else {
      setPasswordError('');
    }
  };

  const handleSignup = async () => {
    if (!email || !password || !!emailError || !!passwordError) {
      Alert.alert('Invalid Fields', 'Please ensure all fields are filled out correctly.');
      return;
    }
    setIsLoading(true);
    try {
      await signUp(email, password, '');
      // useAuth navigates to onboarding
    } catch (err: any) {
      Alert.alert('Sign Up Failed', err.message || 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setIsLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      Alert.alert('Google Sign-Up Failed', err.message || 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />

      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark]}
        style={styles.header}
      >
        <View style={styles.logoRow}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoEmoji}>🧠</Text>
          </View>
          <Text style={styles.brandName}>NeuroTrack</Text>
        </View>
        <Text style={styles.headerTagline}>
          Screen. Understand. Support.
        </Text>
      </LinearGradient>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create Your Account</Text>
          <Text style={styles.cardSubtitle}>
            Join thousands of parents and teachers supporting neurodiverse children.
          </Text>

          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={[styles.input, emailError ? styles.inputError : null, emailError ? { marginBottom: 8 } : null]}
            placeholder="parent@example.com"
            placeholderTextColor={Colors.muted}
            value={email}
            onChangeText={handleEmailChange}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

          <Text style={styles.label}>Create a Password</Text>
          <View style={[styles.passwordContainer, passwordError ? styles.inputError : null, passwordError ? { marginBottom: 8 } : null]}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }, passwordError ? { borderWidth: 0 } : null]}
              placeholder="Min. 8 chars, 1 uppercase, 1 num, 1 special"
              placeholderTextColor={Colors.muted}
              value={password}
              onChangeText={handlePasswordChange}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
            </TouchableOpacity>
          </View>
          {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}

          <TouchableOpacity
            style={[styles.continueBtn, (!email || !password || !!emailError || !!passwordError) && styles.continueBtnDisabled]}
            onPress={handleSignup}
            disabled={isLoading || !email || !password || !!emailError || !!passwordError}
          >
            {isLoading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.continueBtnText}>Create Account</Text>
            }
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity style={styles.socialWide} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.socialWideIcon}>📱</Text>
            <Text style={styles.socialWideText}>Phone Number</Text>
          </TouchableOpacity>

          <View style={styles.socialRow}>
            <TouchableOpacity style={styles.socialBtn}>
              <Text style={styles.socialIcon}></Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialBtn} onPress={handleGoogleSignup}>
              <Text style={[styles.socialIcon, { color: '#DB4437', fontWeight: '900' }]}>G</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.socialBtn}>
              <Text style={[styles.socialIcon, { color: '#1877F2' }]}>f</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.terms}>
            By signing up, I agree to the{' '}
            <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>,{'\n'}
            including usage of Cookies
          </Text>

          <View style={styles.existingRow}>
            <Text style={styles.existingText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <TouchableOpacity>
                <Text style={styles.existingLink}>Sign In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        <Text style={styles.footerHelp}>
          Need help? Contact support@neurotrack.app
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  header: {
    paddingTop: 56,
    paddingBottom: 28,
    paddingHorizontal: 28,
    alignItems: 'center',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  logoEmoji: { fontSize: 24 },
  brandName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerTagline: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '500',
  },
  scrollArea: {
    flex: 1,
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 22,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.backgroundAlt,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500',
    marginBottom: 14,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundAlt,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    marginBottom: 20,
    paddingRight: 12,
  },
  eyeBtn: { padding: 4, marginLeft: 8 },
  eyeIcon: { fontSize: 18 },
  errorText: {
    color: '#E53E3E',
    fontSize: 12,
    marginTop: -4,
    marginBottom: 14,
    marginLeft: 4,
    fontWeight: '500',
  },
  inputError: {
    borderColor: '#E53E3E',
    borderWidth: 1.5,
  },
  continueBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  continueBtnDisabled: { backgroundColor: Colors.border },
  continueBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: {
    fontSize: 13,
    color: Colors.muted,
    fontWeight: '500',
    marginHorizontal: 12,
  },
  socialWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingVertical: 14,
    marginBottom: 14,
    backgroundColor: Colors.card,
  },
  socialWideIcon: { fontSize: 18, marginRight: 10 },
  socialWideText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  socialBtn: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    paddingVertical: 14,
  },
  socialIcon: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text,
  },
  terms: {
    fontSize: 12,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  termsLink: {
    color: Colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  existingRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  existingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  existingLink: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '800',
  },
  footerHelp: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.muted,
    marginTop: 24,
  },
});
