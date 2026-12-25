import { ThemedText } from '@/components/ThemedText';
import type { Adkar } from '@/hooks/useAdkarLogic';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

const ROW_HEIGHT = 64;

/** Tablet side list: every adkar of the period, with today's ticks. Tap one to open it. */
const AdkarList: React.FC<{
  adkars: Adkar[];
  done: Record<number, boolean>;
  current: number;
  onSelect: (index: number) => void;
  width: number;
  isDark: boolean;
  accent: string;
}> = ({ adkars, done, current, onSelect, width, isDark, accent }) => {
  const listRef = useRef<ScrollView>(null);
  const muted = isDark ? '#9aa0a6' : '#6b7280';
  const hairline = isDark ? '#26262d' : '#e5e5ea';
  const doneCount = adkars.filter((_, i) => done[i]).length;

  useEffect(() => {
    listRef.current?.scrollTo({ y: Math.max(0, (current - 3) * ROW_HEIGHT), animated: true });
  }, [current]);

  return (
    <View
      style={{
        width,
        backgroundColor: isDark ? '#131318' : '#f7f7f9',
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: hairline,
      }}
    >
      <ThemedText style={{ fontSize: 13, fontWeight: '600', color: muted, padding: 20, paddingBottom: 12 }}>
        {doneCount} of {adkars.length} completed
      </ThemedText>
      <ScrollView ref={listRef} contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 32 }}>
        {adkars.map((item, i) => {
          const active = i === current;
          return (
            <TouchableOpacity
              key={i}
              onPress={() => onSelect(i)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={{
                height: ROW_HEIGHT,
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                borderRadius: 14,
                backgroundColor: active ? accent + (isDark ? '40' : '1F') : 'transparent',
              }}
            >
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 15,
                  marginRight: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: done[i] ? '#2196F3' : 'transparent',
                  borderWidth: done[i] ? 0 : 1.5,
                  borderColor: isDark ? '#3a3a44' : '#d1d5db',
                }}
              >
                {done[i] ? (
                  <Ionicons name="checkmark" size={17} color="#ffffff" />
                ) : (
                  <ThemedText style={{ fontSize: 12, fontWeight: '700', color: muted }}>{i + 1}</ThemedText>
                )}
              </View>
              <ThemedText numberOfLines={2} style={{ flex: 1, fontSize: 15, lineHeight: 20, fontWeight: active ? '700' : '500' }}>
                {item.title}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default AdkarList;
