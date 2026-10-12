import { useState } from 'react';
import { View, Text, TextInput, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { saveProfile } from '../../services/firebase/firestore';
import { useAppStore } from '../../store/useAppStore';
import { Button } from '../../components/ui/Button';
import { Colors } from '../../constants/colors';
import { StatusBar } from 'expo-status-bar';

export default function ProfileSetupScreen() {
  const { user, profile, setProfile, setCurrentChildId } = useAppStore();
  const [childName, setChildName] = useState(profile?.childName || '');
  const [age, setAge] = useState(profile?.age ? String(profile.age) : '');
  const [grade, setGrade] = useState(profile?.grade || '');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSave = async () => {
    if (!childName || !age || !grade) {
      Alert.alert('Error', 'Please fill out all fields');
      return;
    }

    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 2 || ageNum > 18) {
      Alert.alert('Error', 'Please enter a valid age between 2 and 18');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Not authenticated');
      return;
    }

    setIsLoading(true);
    try {
      const newChildId = Date.now().toString();
      const childProfile = {
        id: newChildId,
        name: childName,
        age: ageNum,
        grade,
      };

      const updatedProfile = {
        ...profile,
        children: [...(profile?.children || []), childProfile],
        // Legacy compat
        childName,
        age: ageNum,
        grade,
      };
      
      await saveProfile(user.uid, updatedProfile);
      setProfile(updatedProfile as any);
      setCurrentChildId(newChildId);
      
      router.replace('/(tabs)/dashboard');
    } catch (error: any) {
      Alert.alert('Error saving profile', error.message || 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: Colors.background }}
    >
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 }}>
        <View className="items-center mb-8 mt-10">
          <Text className="text-6xl mb-4">👶</Text>
          <Text className="text-3xl font-extrabold text-[#2D3A4A] text-center tracking-tight">
            Tell us about your child
          </Text>
          <Text className="text-base text-gray-500 mt-2 text-center">
            This helps us personalize the screening tests and exercises.
          </Text>
        </View>

        <View className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <Text className="text-sm font-bold text-gray-500 mb-2">Child's First Name</Text>
          <TextInput
            className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3.5 mb-4 text-base font-semibold"
            placeholder="Alex"
            value={childName}
            onChangeText={setChildName}
          />

          <View className="flex-row justify-between mb-4">
            <View className="flex-1 mr-2">
              <Text className="text-sm font-bold text-gray-500 mb-2">Age</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3.5 text-base font-semibold"
                placeholder="6"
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
                keyboardType="numeric"
                maxLength={2}
              />
            </View>
            <View className="flex-1 ml-2">
              <Text className="text-sm font-bold text-gray-500 mb-2">Class / Grade</Text>
              <TextInput
                className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3.5 text-base font-semibold"
                placeholder="Kindergarten / Grade 1"
                value={grade}
                onChangeText={setGrade}
              />
              <Text className="text-[11px] text-gray-500 mt-1 leading-tight">
                Auto-estimated (Age - 5). Edit if necessary.
              </Text>
            </View>
          </View>

          <Button
            label="Complete Setup"
            onPress={handleSave}
            isLoading={isLoading}
            className="mt-4"
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
