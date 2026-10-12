import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { saveProfile } from '../../services/firebase/firestore';
import { useAppStore } from '../../store/useAppStore';
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { ParentRole, ChildGender, PrimaryConcern, AppLanguage } from '../../types';
import { Colors } from '../../constants/colors';

const BRAND_GREEN = '#196450';
const BG_COLOR = '#FAF8F4';
const TOTAL_STEPS = 4;

// ─── Step 0: Welcome & Role ──────────────────────────────────────────────────
function StepWelcome({
  name, setName, role, setRole, otherRole, setOtherRole,
}: {
  name: string; setName: (v: string) => void;
  role: ParentRole; setRole: (v: ParentRole) => void;
  otherRole: string; setOtherRole: (v: string) => void;
}) {
  const roles: { id: ParentRole; label: string }[] = [
    { id: 'parent', label: 'Parent' },
    { id: 'teacher', label: 'Teacher' },
    { id: 'other', label: 'Other' },
  ];

  return (
    <View style={s.stepContainer}>
      <Text style={s.title}>Hey there!</Text>
      <Text style={[s.subtitle, { marginBottom: 16 }]}>
        We're happy that you've taken the first step towards a healthier you. We need a few details to kickstart your journey.
      </Text>

      <Text style={s.inputLabel}>What is your name?</Text>
      <TextInput
        style={[s.input, name ? { borderColor: BRAND_GREEN, borderWidth: 1 } : {}]}
        placeholder="Enter your name"
        placeholderTextColor="#999"
        value={name}
        onChangeText={setName}
      />

      <Text style={[s.inputLabel, { marginTop: 8 }]}>I am a...</Text>
      <View style={s.roleGrid}>
        {roles.map((item) => {
          const isSelected = role === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[s.roleChip, isSelected && s.roleChipActive]}
              onPress={() => setRole(item.id)}
            >
              <Text style={[s.roleText, isSelected && s.roleTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {role === 'other' && (
        <View style={{ marginBottom: 16 }}>
          <Text style={s.inputLabel}>Please specify your role</Text>
          <TextInput
            style={[s.input, otherRole ? { borderColor: BRAND_GREEN, borderWidth: 1 } : {}, { marginBottom: 0 }]}
            placeholder="e.g. Therapist, Doctor"
            placeholderTextColor="#999"
            value={otherRole}
            onChangeText={setOtherRole}
          />
        </View>
      )}

      <TouchableOpacity style={s.referralBtn}>
        <Ionicons name="gift-outline" size={18} color={BRAND_GREEN} style={{ marginRight: 6 }} />
        <Text style={s.referralText}>Have a referral code?</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Step 1: Child Details ───────────────────────────────────────────────────
function StepChildDetails({
  childName, setChildName, age, setAge, grade, setGrade, childGender, setChildGender, role
}: {
  childName: string; setChildName: (v: string) => void;
  age: string; setAge: (v: string) => void;
  grade: string; setGrade: (v: string) => void;
  childGender: ChildGender; setChildGender: (v: ChildGender) => void;
  role: ParentRole;
}) {
  const genders: { id: ChildGender; label: string }[] = [
    { id: 'boy', label: 'Boy' },
    { id: 'girl', label: 'Girl' },
    { id: 'prefer_not_to_say', label: 'Prefer not to say' },
  ];
  
  const isOptional = role !== 'parent';
  const optText = isOptional ? ' (Optional)' : '';

  return (
    <View style={s.stepContainer}>
      <Text style={s.title}>Child's Details</Text>
      <Text style={s.subtitle}>
        Tell us about the child you're assessing.
      </Text>

      <Text style={s.inputLabel}>Child's Name{optText}</Text>
      <TextInput
        style={[s.input, childName ? { borderColor: BRAND_GREEN, borderWidth: 1 } : {}]}
        placeholder="First name"
        placeholderTextColor="#999"
        value={childName}
        onChangeText={setChildName}
      />

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={s.inputLabel}>Age{optText}</Text>
          <TextInput
            style={[s.input, age ? { borderColor: BRAND_GREEN, borderWidth: 1 } : {}]}
            placeholder="e.g. 8"
            placeholderTextColor="#999"
            keyboardType="numeric"
            value={age}
            onChangeText={(val) => {
              setAge(val);
              const numAge = parseInt(val, 10);
              if (!isNaN(numAge) && numAge > 0) {
                setGrade(numAge <= 5 ? 'Kindergarten / Grade 1' : String(Math.min(12, numAge - 5)));
              } else if (val === '') {
                setGrade('');
              }
            }}
            maxLength={2}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.inputLabel}>Grade / Class{optText}</Text>
          <TextInput
            style={[s.input, grade ? { borderColor: BRAND_GREEN, borderWidth: 1 } : {}]}
            placeholder="Kindergarten / Grade 1"
            placeholderTextColor="#999"
            value={grade}
            onChangeText={setGrade}
          />
          <Text style={{ fontSize: 11, color: '#6B7280', marginTop: 4, lineHeight: 14 }}>
            Auto-estimated (Age - 5). Edit if necessary.
          </Text>
        </View>
      </View>

      <Text style={s.inputLabel}>Gender{optText}</Text>
      <View style={s.roleGrid}>
        {genders.map((item) => {
          const isSelected = childGender === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[s.roleChip, isSelected && s.roleChipActive]}
              onPress={() => setChildGender(item.id)}
            >
              <Text style={[s.roleText, isSelected && s.roleTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Step 2: Concerns ────────────────────────────────────────────────────────
function StepConcerns({
  concerns, setConcerns,
}: {
  concerns: PrimaryConcern[]; setConcerns: (v: PrimaryConcern[]) => void;
}) {
  const options: { id: PrimaryConcern; label: string; desc: string; color: string; icon: string }[] = [
    { id: 'dyslexia', label: 'Dyslexia', desc: 'Reading & spelling difficulties', color: Colors.dyslexia, icon: 'book-reader' },
    { id: 'dysgraphia', label: 'Dysgraphia', desc: 'Handwriting & writing difficulties', color: Colors.dysgraphia, icon: 'pen-nib' },
    { id: 'autism', label: 'Autism (ASD)', desc: 'Social & sensory processing', color: Colors.asd, icon: 'brain' },
    { id: 'adhd', label: 'ADHD', desc: 'Attention & hyperactivity', color: Colors.adhd, icon: 'bolt' },
    { id: 'unsure', label: "I'm Not Sure", desc: "I don't know what my child or student is going through", color: '#7F8C8D', icon: 'question-circle' },
  ];

  const toggle = (id: PrimaryConcern) => {
    if (id === 'unsure') {
      if (concerns.includes('unsure')) {
        setConcerns([]);
      } else {
        setConcerns(['unsure']);
      }
      return;
    }

    let newConcerns = concerns.filter(c => c !== 'unsure');
    if (newConcerns.includes(id)) {
      setConcerns(newConcerns.filter((c) => c !== id));
    } else {
      setConcerns([...newConcerns, id]);
    }
  };

  return (
    <View style={s.stepContainer}>
      <Text style={s.title}>What are your concerns?</Text>
      <Text style={s.subtitle}>
        Select all that apply. You can change this later.
      </Text>

      <View style={{ marginTop: 8 }}>
        {options.map((item) => {
          const isSelected = concerns.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              style={[s.concernCard, isSelected && { borderColor: item.color, borderWidth: 1.5 }]}
              onPress={() => toggle(item.id)}
            >
              <View style={[s.concernIconBox, { backgroundColor: item.color + '22' }]}>
                <FontAwesome5 name={item.icon as any} size={22} color={item.color} />
              </View>
              <View style={s.concernTextCol}>
                <Text style={[s.concernTitle, isSelected && { color: item.color }]}>{item.label}</Text>
                <Text style={s.concernDesc}>{item.desc}</Text>
              </View>
              <Ionicons
                name={isSelected ? "checkbox" : "square-outline"}
                size={24}
                color={isSelected ? item.color : "#ccc"}
              />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Step 3: Location & Language ─────────────────────────────────────────────
function StepLocationLanguage({
  city, setCity, language, setLanguage, otherLanguage, setOtherLanguage,
}: {
  city: string; setCity: (v: string) => void;
  language: string; setLanguage: (v: any) => void;
  otherLanguage: string; setOtherLanguage: (v: string) => void;
}) {
  const languages = [
    { id: 'Hindi', label: 'Hindi (हिन्दी)' },
    { id: 'English', label: 'English' },
    { id: 'Tamil', label: 'Tamil (தமிழ்)' },
    { id: 'Telugu', label: 'Telugu (తెలుగు)' },
    { id: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
    { id: 'Malayalam', label: 'Malayalam (മലയാളം)' },
    { id: 'Gujarati', label: 'Gujarati (ગુજરાતી)' },
    { id: 'Bengali', label: 'Bengali (বাংলা)' },
    { id: 'Marathi', label: 'Marathi (मराठी)' },
    { id: 'Other', label: 'Other' },
  ];

  return (
    <View style={s.stepContainer}>
      <Text style={s.title}>Where are you from?</Text>
      <Text style={s.subtitle}>
        This will help us personalize the app for you.
      </Text>

      <View style={s.cityInputRow}>
        <TextInput
          style={s.cityInput}
          placeholder="e.g. Mumbai"
          placeholderTextColor="#999"
          value={city}
          onChangeText={setCity}
        />
        {city.length > 0 && (
          <TouchableOpacity style={s.clearBtn} onPress={() => setCity('')}>
             <Ionicons name="close" size={20} color="#000" />
          </TouchableOpacity>
        )}
      </View>

      <Text style={[s.title, { fontSize: 22, marginTop: 40 }]}>
        Which language do you prefer to speak in?
      </Text>
      <Text style={[s.subtitle, { marginBottom: 24 }]}>
        This does not affect your app language
      </Text>

      <View style={s.langGrid}>
        {languages.map((item) => {
          const isSelected = language === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[s.langChip, isSelected && s.langChipActive]}
              onPress={() => setLanguage(item.id)}
            >
              <Ionicons
                name={isSelected ? "radio-button-on" : "radio-button-off"}
                size={20}
                color={isSelected ? BRAND_GREEN : "#999"}
                style={{ marginRight: 8 }}
              />
              <Text style={[s.langText, isSelected && s.langTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {language === 'Other' && (
        <View style={{ marginTop: 16 }}>
          <Text style={s.inputLabel}>Please specify your language</Text>
          <TextInput
            style={[s.input, otherLanguage ? { borderColor: BRAND_GREEN, borderWidth: 1 } : {}, { marginBottom: 0 }]}
            placeholder="e.g. Spanish, French"
            placeholderTextColor="#999"
            value={otherLanguage}
            onChangeText={setOtherLanguage}
            autoFocus={true}
          />
        </View>
      )}
    </View>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
export default function OnboardingScreen() {
  const router = useRouter();
  const { user, setProfile, setCurrentChildId } = useAppStore();
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [role, setRole] = useState<ParentRole>('parent');
  const [otherRole, setOtherRole] = useState('');
  
  const [childName, setChildName] = useState('');
  const [age, setAge] = useState('');
  const [grade, setGrade] = useState('');
  const [childGender, setChildGender] = useState<ChildGender>('prefer_not_to_say');
  
  const [concerns, setConcerns] = useState<PrimaryConcern[]>([]);
  const [city, setCity] = useState('');
  const [language, setLanguage] = useState<AppLanguage | ''>('');
  const [otherLanguage, setOtherLanguage] = useState('');

  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const validateStep = (): boolean => {
    switch (step) {
      case 0:
        if (!name.trim()) {
          Alert.alert('Missing Info', 'Please enter your name.');
          return false;
        }
        if (role === 'other' && !otherRole.trim()) {
          Alert.alert('Missing Info', 'Please specify your role.');
          return false;
        }
        return true;
      case 1:
        if (role === 'parent') {
          if (!childName.trim()) {
            Alert.alert('Missing Info', "Please enter your child's name.");
            return false;
          }
          const ageNum = parseInt(age, 10);
          if (!age || isNaN(ageNum) || ageNum < 2 || ageNum > 20) {
            Alert.alert('Invalid Age', 'Please enter a valid age between 2 and 20.');
            return false;
          }
          if (!grade.trim()) {
            Alert.alert('Missing Info', "Please enter your child's grade.");
            return false;
          }
        }
        return true;
      case 2:
        if (concerns.length === 0) {
          Alert.alert('Select at least one', 'Please select what you need help with.');
          return false;
        }
        return true;
      case 3:
        if (!city.trim() || !language) {
          Alert.alert('Missing Info', 'Please select your city and language.');
          return false;
        }
        if (language === 'Other' && !otherLanguage.trim()) {
          Alert.alert('Missing Info', 'Please specify your language.');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (!validateStep()) return;
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = async () => {
    if (!user) {
      Alert.alert('Error', 'Not authenticated. Please sign in again.');
      router.replace('/(auth)/login');
      return;
    }

    setIsLoading(true);
    try {
      let roleKey = '';
      if (role === 'parent') {
        roleKey = 'parentName';
      } else if (role === 'teacher') {
        roleKey = 'teacherName';
      } else {
        const customRole = otherRole.trim();
        if (customRole) {
          const firstWord = customRole.split(' ')[0].toLowerCase();
          roleKey = firstWord + 'Name';
        } else {
          roleKey = 'otherName';
        }
      }

      const parsedAge = parseInt(age, 10);
      const newChildId = Date.now().toString();
      const childProfile = {
        id: newChildId,
        name: childName,
        gender: childGender,
        age: !isNaN(parsedAge) && parsedAge > 0 ? parsedAge : undefined,
        grade,
        primaryConcerns: concerns,
      };

      const profile: any = {
        uid: user.uid,
        email: user.email || '',
        parentRole: role,
        children: [childProfile],
        city,
        preferredLanguage: language as AppLanguage,
        onboardingComplete: true,
        createdAt: new Date().toISOString(),
        // Legacy fields for compat
        childName,
        childGender,
        grade,
        primaryConcerns: concerns,
      };

      if (role === 'other') profile.otherRoleDesc = otherRole;
      if (language === 'Other') profile.otherLanguageDesc = otherLanguage;
      
      profile[roleKey] = name;
      if (!isNaN(parsedAge) && parsedAge > 0) profile.age = parsedAge;

      await saveProfile(user.uid, profile);
      setProfile(profile as any);
      setCurrentChildId(newChildId);
      router.replace('/(tabs)/dashboard');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not save your profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

  return (
    <KeyboardAvoidingView
      style={onbStyles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="dark" />

      {/* ── Header: Back Arrow & Progress Bar ── */}
      <View style={onbStyles.headerRow}>
        {step > 0 ? (
          <TouchableOpacity
            style={onbStyles.backBtn}
            onPress={() => setStep(step - 1)}
          >
            <Ionicons 
              name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} 
              size={28} 
              color="#000" 
            />
          </TouchableOpacity>
        ) : (
          <View style={onbStyles.backBtn} pointerEvents="none">
            <Ionicons name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} size={28} color="transparent" />
          </View>
        )}

        <View style={onbStyles.progressWrapper}>
          <View style={onbStyles.progressTrack}>
            <View style={[onbStyles.progressFill, { width: `${progressPct}%` }]} />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={onbStyles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={true}
      >
        {step === 0 && <StepWelcome name={name} setName={setName} role={role} setRole={setRole} otherRole={otherRole} setOtherRole={setOtherRole} />}
        {step === 1 && <StepChildDetails childName={childName} setChildName={setChildName} age={age} setAge={setAge} grade={grade} setGrade={setGrade} childGender={childGender} setChildGender={setChildGender} role={role} />}
        {step === 2 && <StepConcerns concerns={concerns} setConcerns={setConcerns} />}
        {step === 3 && <StepLocationLanguage city={city} setCity={setCity} language={language} setLanguage={setLanguage} otherLanguage={otherLanguage} setOtherLanguage={setOtherLanguage} />}
      </ScrollView>

      {/* ── Footer Button ── */}
      <View style={[onbStyles.footer, isKeyboardVisible && { paddingBottom: Platform.OS === 'ios' ? 8 : 8 }]}>
        <TouchableOpacity
          style={onbStyles.nextBtn}
          onPress={handleNext}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={onbStyles.nextBtnText}>
              {step === TOTAL_STEPS - 1 ? "Let's Go!" : "Next"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  stepContainer: {
    paddingTop: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#000',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
    marginTop: 4,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 24,
    height: 52,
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
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  roleChip: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E4E4E4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  roleChipActive: {
    borderColor: BRAND_GREEN,
    backgroundColor: BRAND_GREEN + '11',
  },
  roleText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  roleTextActive: {
    color: BRAND_GREEN,
    fontWeight: '700',
  },
  referralBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  referralText: {
    fontSize: 14,
    fontWeight: '500',
    color: BRAND_GREEN,
  },
  concernCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  concernIconBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  concernTextCol: {
    flex: 1,
  },
  concernTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  concernDesc: {
    fontSize: 13,
    color: '#666',
  },
  cityInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 24,
    height: 52,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cityInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#000',
  },
  clearBtn: {
    padding: 4,
  },
  langGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  langChipActive: {
  },
  langText: {
    fontSize: 14,
    color: '#000',
    fontWeight: '400',
  },
  langTextActive: {
    fontWeight: '500',
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  activityCardActive: {
    borderColor: BRAND_GREEN,
  },
  activityIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  activityTextCol: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  activityDesc: {
    fontSize: 13,
    color: '#666',
  },
});

const onbStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BG_COLOR,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 30,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  backBtn: {
    padding: 8,
    marginRight: 16,
  },
  progressWrapper: {
    flex: 1,
    paddingRight: 40, 
  },
  progressTrack: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: BRAND_GREEN,
    borderRadius: 2,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 30,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    backgroundColor: BG_COLOR,
  },
  nextBtn: {
    backgroundColor: BRAND_GREEN,
    borderRadius: 24,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
