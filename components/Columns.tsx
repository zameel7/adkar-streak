import ThemeContext from '@/context/ThemeContext';
import { useLayout } from '@/lib/layout';
import React, { useContext } from 'react';
import { View, type ViewStyle } from 'react-native';

/** A card on tablets; on phones its children sit directly on the screen. */
export const Panel: React.FC<{ children: React.ReactNode; style?: ViewStyle }> = ({ children, style }) => {
  const { theme } = useContext(ThemeContext);
  const { isWide } = useLayout();
  if (!isWide) return <>{children}</>;
  return (
    <View
      style={[
        { backgroundColor: theme === 'dark' ? '#16161b' : '#f7f7f9', borderRadius: 24, padding: 28 },
        style,
      ]}
    >
      {children}
    </View>
  );
};

/** Two columns when there is room, otherwise one after the other. */
export const Columns: React.FC<{
  left: React.ReactNode;
  right: React.ReactNode;
  leftFlex?: number;
}> = ({ left, right, leftFlex = 1 }) => {
  const { isWide, twoColumns } = useLayout();
  if (!isWide) return <>{left}{right}</>;
  if (!twoColumns) return <View style={{ gap: 20 }}>{left}{right}</View>;
  return (
    <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
      <View style={{ flex: leftFlex, gap: 20 }}>{left}</View>
      <View style={{ flex: 1, gap: 20 }}>{right}</View>
    </View>
  );
};
