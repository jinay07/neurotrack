import { Stack } from 'expo-router';
import { Colors } from '../../constants/colors';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen
        name="onboarding"
        options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
      />
      {/* Keep old profile-setup as fallback */}
      <Stack.Screen name="profile-setup" />
    </Stack>
  );
}
