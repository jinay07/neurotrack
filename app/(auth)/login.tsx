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
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text, TextInput } from '../../components/ui/TextFix';
import { signIn, signUp, signInWithGoogle, resetPassword, checkUserExists } from '../../services/firebase/auth';
import { Colors } from '../../constants/colors';
import { FontAwesome5, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';

type AuthMode = 'phone' | 'email';

const GoogleBrandIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24">
    <Path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
    <Path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
    <Path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98A11.86 11.86 0 000 12c0 1.92.45 3.74 1.25 5.38l4.275-3.09z"/>
    <Path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.565 0 3.515 2.7 1.545 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
  </Svg>
);

const FacebookBrandIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24">
    <Path fill="#1877F2" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.96h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07z"/>
  </Svg>
);

export default function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('phone');
  const [isSignInMode, setIsSignInMode] = useState(false);
  const fadeAnim = React.useRef(new Animated.Value(1)).current;
  
  // Phone state
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);

  // Email state
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);

  const handleToggleSignIn = () => {
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true })
    ]).start();

    // Swap text halfway when fully faded out
    setTimeout(() => {
      setIsSignInMode(prev => !prev);
      setEmailError('');
      setPasswordError('');
      setPhoneError('');
    }, 150);
  };

  const handlePhoneChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    setPhone(digits);
    if (digits && digits.length < 7) {
      setPhoneError('Phone number must be at least 7 digits');
    } else {
      setPhoneError('');
    }
  };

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

  const handleEmailContinue = async () => {
    if (!email || !password) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    setIsLoading(true);
    try {
      await signIn(email, password);
    } catch (err: any) {
      const errorCode = err.code || '';
      if (
        errorCode === 'auth/invalid-credential' || 
        errorCode === 'auth/user-not-found' || 
        errorCode === 'auth/wrong-password' ||
        errorCode === 'auth/invalid-login-credentials'
      ) {
        try {
          await signUp(email, password, '');
        } catch (signUpErr: any) {
          if (signUpErr.code === 'auth/email-already-in-use') {
             Alert.alert('Sign In Failed', 'Incorrect password for this email.');
          } else {
             Alert.alert('Error', signUpErr.message);
          }
        }
      } else {
        Alert.alert('Authentication Failed', err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      Alert.alert('Email Required', 'Please enter your email address to reset your password.');
      return;
    }
    
    // Also validate email format before proceeding
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    try {
      const exists = await checkUserExists(trimmedEmail);
      if (!exists) {
        Alert.alert('Account Not Found', 'There is no registered account with this email address.');
        return;
      }

      await resetPassword(trimmedEmail);
      Alert.alert('Email Sent', 'A password reset link has been sent to your email (check spam folder too).');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to process request.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneContinue = () => {
    if (!phone || phone.length < 7) {
      Alert.alert('Invalid Number', 'Please enter a valid phone number.');
      return;
    }
    Alert.alert('OTP', `OTP sent to ${countryCode} ${phone}.\n(Phone auth coming soon)`);
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      Alert.alert('Google Auth Failed', err.message || 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '50%', backgroundColor: '#196450' }} />
      <StatusBar style="light" />

      {/* ── Dark Green Header ── */}
      <View style={styles.header}>
        <View style={styles.topLinksRow}>
          <TouchableOpacity onPress={handleToggleSignIn}>
            <Text style={styles.topLinkText}>
               {isSignInMode ? 'Create Account?' : 'Already a User?'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.logoRow}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoEmoji}>🧠</Text>
          </View>
          <Text style={styles.brandName}>NeuroTrack</Text>
        </View>
      </View>

      {/* ── White Card (taking up rest of the screen) ── */}
      <Animated.View style={[styles.cardWrapper, { opacity: fadeAnim }]}>
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.cardTitle}>
            {isSignInMode ? 'Welcome Back, Log in to Continue' : "Let's Create Your Account"}
          </Text>

          {/* ── Phone Mode ── */}
          {mode === 'phone' && (
            <>
              {/* Separated Country Code and Phone Input */}
              <View style={styles.phoneInputContainer}>
                <TouchableOpacity style={styles.countryCodeBox}>
                  <Text style={styles.countryCodeText}>{countryCode}</Text>
                  <Ionicons name="chevron-down" size={16} color="#000" style={{ marginLeft: 4 }} />
                </TouchableOpacity>

                <TextInput
                  style={[styles.phoneInputBox, phoneError ? styles.inputError : null]}
                  placeholder="Enter your phone number"
                  placeholderTextColor={Colors.muted}
                  value={phone}
                  onChangeText={handlePhoneChange}
                  keyboardType="numeric"
                  maxLength={12}
                />
              </View>
              {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}

              <TouchableOpacity 
                style={styles.whatsappRow} 
                onPress={() => setWhatsappOptIn(!whatsappOptIn)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, whatsappOptIn && styles.checkboxActive]}>
                  {whatsappOptIn && <FontAwesome5 name="check" size={12} color="#196450" />}
                </View>
                <Text style={styles.whatsappText}>
                  Receive updates and reminders on Whatsapp
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.continueBtn, phone && phone.length >= 7 ? styles.continueBtnActive : styles.continueBtnDisabled]}
                onPress={handlePhoneContinue}
                disabled={!phone}
              >
                <Text style={[styles.continueBtnText, phone && phone.length >= 7 ? styles.continueBtnTextActive : styles.continueBtnTextDisabled]}>
                  Continue
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* ── Email Mode ── */}
          {mode === 'email' && (
            <>
              <TextInput
                style={[styles.emailInputBox, emailError ? styles.inputError : null, emailError ? { marginBottom: 8 } : null]}
                placeholder="Enter your email"
                placeholderTextColor={Colors.muted}
                value={email}
                onChangeText={handleEmailChange}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
              
              {/* Continuous Password Container */}
              <View style={[styles.passwordContainer, passwordError ? styles.inputError : null, passwordError ? { marginBottom: 8 } : null]}>
                <TextInput
                  style={styles.passwordInputInner}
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
                  <Ionicons 
                    name={showPassword ? "eye-outline" : "eye-off-outline"} 
                    size={22} 
                    color="#999" 
                  />
                </TouchableOpacity>
              </View>
              {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}

              {isSignInMode && (
                <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPasswordContainer}>
                  <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.continueBtn, email && password && !emailError && !passwordError ? styles.continueBtnActive : styles.continueBtnDisabled]}
                onPress={handleEmailContinue}
                disabled={isLoading || !email || !password || !!emailError || !!passwordError}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.continueBtnText, email && password && !emailError && !passwordError ? styles.continueBtnTextActive : styles.continueBtnTextDisabled]}>
                    Continue
                  </Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {/* ── Divider ── */}
          <View style={styles.divider}>
            <Text style={styles.dividerText}>or continue with</Text>
          </View>

          {/* ── Toggle Auth Mode (Wide Social Button Style) ── */}
          {mode === 'phone' ? (
            <TouchableOpacity style={styles.socialWide} onPress={() => setMode('email')}>
              <MaterialCommunityIcons name="email-outline" size={20} color="black" style={styles.socialWideIcon} />
              <Text style={styles.socialWideText}>Email</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.socialWide} onPress={() => setMode('phone')}>
              <Ionicons name="call-outline" size={20} color="black" style={styles.socialWideIcon} />
              <Text style={styles.socialWideText}>Phone Number</Text>
            </TouchableOpacity>
          )}

          {/* ── Social Buttons Row ── */}
          <View style={styles.socialRow}>
            {/* Apple */}
            <TouchableOpacity style={styles.socialBtn}>
              <FontAwesome5 name="apple" size={24} color="black" />
            </TouchableOpacity>
            {/* Google */}
            <TouchableOpacity style={styles.socialBtn} onPress={handleGoogleLogin}>
               <GoogleBrandIcon />
            </TouchableOpacity>
            {/* Facebook */}
            <TouchableOpacity style={styles.socialBtn}>
               <FacebookBrandIcon />
            </TouchableOpacity>
          </View>

          {/* ── Terms ── */}
          <View style={{ marginBottom: 20 }}>
            <Text style={styles.terms}>
              By signing up, I agree to the{' '}
              <Text style={styles.termsLink}>Terms of Service</Text> and <Text style={styles.termsLink}>Privacy Policy</Text>,
              including usage of Cookies
            </Text>
          </View>

          <Text style={[styles.footerHelp, { marginTop: mode === 'phone' ? 135 : 107 }]}>
            Need help? Contact support@neurotrack.app
          </Text>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F4', // Match the card background to prevent green keyboard glow
  },
  header: {
    paddingTop: 56,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  topLinksRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 32,
  },
  topLinkText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500', // reduced from 600
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  logoEmoji: {
    fontSize: 20,
  },
  brandName: {
    fontSize: 26,
    fontWeight: '600', // reduced from 700
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  cardWrapper: {
    flex: 1,
    backgroundColor: '#FAF8F4',
    borderTopLeftRadius: 20, // slightly less rounded
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingTop: 32,
    paddingBottom: 24, // reduced bottom padding
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600', // reduced from 700
    color: '#000000',
    marginBottom: 28,
    textAlign: 'center',
  },
  // --- Phone Splitted Inputs ---
  phoneInputContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'center',
  },
  countryCodeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 6, // less rounded
    height: 48, // reduced height
    paddingHorizontal: 14,
    marginRight: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  countryCodeText: {
    fontSize: 16,
    fontWeight: '400', // reduced
    color: '#000',
  },
  phoneInputBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 6, // less rounded
    height: 48, // reduced height
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  whatsappRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#196450',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxActive: {
    backgroundColor: '#FFFFFF',
  },
  whatsappText: {
    fontSize: 13,
    color: '#555555',
    flex: 1,
  },
  // --- Email Inputs ---
  emailInputBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6, // less rounded
    height: 48, // reduced height
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#000',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 6, // less rounded
    height: 48, // reduced height
    marginBottom: 24,
    paddingRight: 8, // slightly reduced right padding for eye icon
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  passwordInputInner: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#000',
    // No background or shadow directly on this component
  },
  eyeBtn: { 
    padding: 8,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    marginTop: -8,
  },
  forgotPasswordText: {
    color: '#196450',
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#E53E3E',
    fontSize: 12,
    marginTop: -4,
    marginBottom: 16,
    marginLeft: 4,
  },
  inputError: {
    borderColor: '#E53E3E',
    borderWidth: 1,
  },
  // --- Buttons ---
  continueBtn: {
    height: 48, // reduced height
    borderRadius: 6, // less rounded
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  continueBtnActive: {
    backgroundColor: '#196450', // Based on healthify/premium green
  },
  continueBtnDisabled: {
    backgroundColor: '#E4E4E4', // disabled grey
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: '600', // reduced from 700
  },
  continueBtnTextActive: {
    color: '#FFFFFF',
  },
  continueBtnTextDisabled: {
    color: '#FFFFFF',
  },
  divider: {
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerText: {
    fontSize: 14,
    color: '#999999',
    fontWeight: '500',
  },
  socialWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 6, // less rounded
    height: 48, // reduced height
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  socialWideIcon: {
    marginRight: 10,
  },
  socialWideText: {
    fontSize: 16,
    fontWeight: '500', // reduced from 600
    color: '#000',
  },
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 24,
  },
  socialBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 6, // less rounded
    height: 48, // reduced height
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  terms: {
    fontSize: 12,
    color: '#777777',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    textDecorationLine: 'underline',
    color: '#555555',
  },
  footerHelp: {
    fontSize: 13,
    color: '#777777',
    textAlign: 'center',
  },
});
