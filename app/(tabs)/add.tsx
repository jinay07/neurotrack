import { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { height: screenHeight } = Dimensions.get('window');
const SHEET_HEIGHT = screenHeight * 0.46;

const actions = [
  {
    title: 'Start Screening',
    subtitle: 'Run a new assessment for your child',
    icon: 'clipboard-text-outline',
    color: '#E8F5E9',
    iconColor: '#2E7D32',
    route: '/tests',
  },
  {
    title: 'Open Exercises',
    subtitle: 'Continue daily activities and plans',
    icon: 'lightning-bolt-outline',
    color: '#FFF3E0',
    iconColor: '#EF6C00',
    route: '/exercises',
  },
];

type AddSheetOverlayProps = {
  onClose: () => void;
  onNavigate?: (route: string) => void;
};

export function AddSheetOverlay({ onClose, onNavigate }: AddSheetOverlayProps) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SHEET_HEIGHT)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      damping: 24,
      stiffness: 180,
      mass: 0.85,
      useNativeDriver: true,
    }).start();
  }, [slideAnim]);

  const closeSheet = () => {
    Animated.timing(slideAnim, {
      toValue: SHEET_HEIGHT,
      duration: 240,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  const handleActionPress = (route: string) => {
    Animated.timing(slideAnim, {
      toValue: SHEET_HEIGHT,
      duration: 240,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      onNavigate?.(route);
    });
  };

  return (
    <View style={styles.container}>
      <BlurView intensity={3} tint="dark" style={StyleSheet.absoluteFillObject} />
      <Pressable style={styles.backdrop} onPress={closeSheet} />

      <Animated.View
        style={[
          styles.sheet,
          {
            paddingBottom: Math.max(insets.bottom, 16),
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Quick Actions</Text>
          <TouchableOpacity style={styles.closeButton} onPress={closeSheet} activeOpacity={0.8}>
            <MaterialCommunityIcons name="close" size={22} color="#1A1A1A" />
          </TouchableOpacity>
        </View>

        <Text style={styles.subtitle}>Choose what you want to do next.</Text>

        <View style={styles.actionsList}>
          {actions.map((action) => (
            <TouchableOpacity
              key={action.title}
              style={styles.actionCard}
              activeOpacity={0.85}
              onPress={() => handleActionPress(action.route)}
            >
              <View style={[styles.actionIconWrap, { backgroundColor: action.color }]}>
                <MaterialCommunityIcons
                  name={action.icon as any}
                  size={22}
                  color={action.iconColor}
                />
              </View>
              <View style={styles.actionTextWrap}>
                <Text style={styles.actionTitle}>{action.title}</Text>
                <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color="#9AA0A6" />
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

export default function AddScreen() {
  const router = useRouter();

  return (
    <AddSheetOverlay
      onClose={() => router.back()}
      onNavigate={(route) => router.replace(route as any)}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    minHeight: SHEET_HEIGHT,
    maxHeight: SHEET_HEIGHT,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111',
  },
  subtitle: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
    marginBottom: 22,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F4F4F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsList: {
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0F0F0',
    borderRadius: 18,
    padding: 16,
  },
  actionIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextWrap: {
    flex: 1,
    marginLeft: 14,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 3,
  },
  actionSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#777',
    lineHeight: 18,
  },
});