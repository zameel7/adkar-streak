import { ThemedText } from '@/components/ThemedText';
import ThemeContext from '@/context/ThemeContext';
import { useLayout } from '@/lib/layout';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useContext } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ACCENT = '#2196F3';

/** Tablet navigation: icons over labels, or a full sidebar when the window is wide enough. */
export const SideBar: React.FC<BottomTabBarProps> = ({ state, descriptors, navigation }) => {
  const { theme } = useContext(ThemeContext);
  const { sidebarWidth, sidebarExpanded } = useLayout();
  const insets = useSafeAreaInsets();
  const isDark = theme === 'dark';

  return (
    <View
      style={{
        width: sidebarWidth,
        paddingTop: insets.top + 32,
        paddingBottom: insets.bottom + 16,
        paddingHorizontal: sidebarExpanded ? 16 : 10,
        gap: 6,
        backgroundColor: isDark ? '#131318' : '#f7f7f9',
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: isDark ? '#26262d' : '#e5e5ea',
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: sidebarExpanded ? 'flex-start' : 'center',
          marginBottom: 24,
        }}
      >
        <Image
          source={require('@/assets/images/ios-icon.png')}
          style={{ width: 44, height: 44, borderRadius: 11 }}
        />
        {sidebarExpanded && (
          <ThemedText style={{ fontSize: 18, fontWeight: '700', letterSpacing: -0.3, marginLeft: 12 }}>
            Adkar Champ
          </ThemedText>
        )}
      </View>

      {state.routes.map((route, i) => {
        const { options } = descriptors[route.key];
        const focused = state.index === i;
        const color = focused ? ACCENT : isDark ? '#9aa0a6' : '#6b7280';
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
        };
        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            style={{
              flexDirection: sidebarExpanded ? 'row' : 'column',
              alignItems: 'center',
              gap: sidebarExpanded ? 14 : 4,
              paddingVertical: sidebarExpanded ? 13 : 11,
              paddingHorizontal: sidebarExpanded ? 14 : 0,
              borderRadius: 14,
              backgroundColor: focused ? ACCENT + '1F' : 'transparent',
            }}
          >
            {options.tabBarIcon?.({ focused, color, size: 24 })}
            <ThemedText style={{ color, fontSize: sidebarExpanded ? 16 : 11, fontWeight: '600' }}>
              {options.title ?? route.name}
            </ThemedText>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};
