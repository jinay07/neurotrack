import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet, Platform } from 'react-native';
import { BottomTabBarProps } from 'expo-router/js-tabs';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AddSheetOverlay } from '../../app/(tabs)/add';

export function CustomTabBar(props: any) {
  const { state, descriptors, navigation, emitter, navigateToTab } = props;
  const activeRoute = state.routes[state.index]?.name;
  if (activeRoute === 'streaks') return null;

  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [isAddVisible, setIsAddVisible] = React.useState(false);

  const renderTab = (route: any, index: number) => {
    const { options } = descriptors[route.key];
    const label =
      options.tabBarLabel !== undefined
        ? options.tabBarLabel
        : options.title !== undefined
          ? options.title
          : route.name;

    const isFocused = state.index === index;

    const onPress = () => {
      const event = (emitter || navigation)?.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event?.defaultPrevented) {
        if (navigateToTab) {
          navigateToTab(route.key);
        } else if (navigation?.navigate) {
          navigation.navigate(route.name, route.params);
        }
      }
    };

    const onLongPress = () => {
      (emitter || navigation)?.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    let iconName = 'home-outline';
    let IconComponent: any = Ionicons;

    if (route.name === 'dashboard') {
      iconName = isFocused ? 'home' : 'home-outline';
    } else if (route.name === 'tests') {
      iconName = isFocused ? 'clipboard' : 'clipboard-outline';
    } else if (route.name === 'exercises') {
      iconName = isFocused ? 'extension-puzzle' : 'extension-puzzle-outline';
    } else if (route.name === 'streaks') {
      iconName = isFocused ? 'flame' : 'flame-outline';
    }

    return (
      <TouchableOpacity
        key={route.key}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={options.tabBarAccessibilityLabel}
        testID={(options as any).tabBarTestID}
        onPress={onPress}
        onLongPress={onLongPress}
        style={styles.tabItem}
        activeOpacity={0.8}
      >
        <IconComponent
          name={iconName}
          size={24}
          color={isFocused ? '#196450' : '#8E9190'}
        />
        <Text style={[
          styles.tabLabel,
          { color: isFocused ? '#196450' : '#8E9190', fontWeight: isFocused ? '700' : '600' }
        ]}>
          {label as string}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderAddButton = () => (
    <TouchableOpacity
      key="add-button"
      accessibilityRole="button"
      onPress={() => setIsAddVisible(true)}
      style={styles.addButtonContainer}
      activeOpacity={0.8}
    >
      <View style={styles.addButton}>
        <MaterialCommunityIcons name="plus" size={30} color="#FFFFFF" />
      </View>
    </TouchableOpacity>
  );

  // Filter out the 'add' route if it still exists in the state
  const sideRoutes = state.routes.filter((r: any) => r.name !== 'add');
  const leftTabs = sideRoutes.slice(0, 2);
  const rightTabs = sideRoutes.slice(2);

  return (
    <>
      {isAddVisible ? (
        <View style={styles.addOverlayContainer} pointerEvents="box-none">
          <AddSheetOverlay
            onClose={() => setIsAddVisible(false)}
            onNavigate={(route) => {
              setIsAddVisible(false);
              router.push(route as any);
            }}
          />
        </View>
      ) : null}
      <View
        style={[
          styles.container,
          { paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom, 16) : 8 },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.tabBar}>
          {leftTabs.map((route: any) => renderTab(route, state.routes.indexOf(route)))}
          {renderAddButton()}
          {rightTabs.map((route: any) => renderTab(route, state.routes.indexOf(route)))}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    ...(Platform.OS === 'ios' ? { position: 'absolute', bottom: 0, left: 0, right: 0 } : { position: 'relative' }),
    paddingHorizontal: Platform.OS === 'ios' ? 16 : 0,
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : '#FFFFFF',
    borderTopWidth: Platform.OS === 'ios' ? 0 : 1,
    borderTopColor: '#F0F0F0',
  },
  addOverlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: Platform.OS === 'ios' ? 36 : 0,
    height: Platform.OS === 'ios' ? 72 : 56,
    shadowColor: Platform.OS === 'ios' ? '#196450' : 'transparent',
    shadowOffset: Platform.OS === 'ios' ? { width: 0, height: 8 } : { width: 0, height: 0 },
    shadowOpacity: Platform.OS === 'ios' ? 0.15 : 0,
    shadowRadius: Platform.OS === 'ios' ? 20 : 0,
    elevation: Platform.OS === 'ios' ? 10 : 0,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: Platform.OS === 'ios' ? 8 : 0,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 6,
  },
  addButtonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    marginTop: Platform.OS === 'ios' ? -10 : 0, // Slight popup effect for iOS only
  },
  addButton: {
    backgroundColor: '#196450',
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#196450',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  }
});