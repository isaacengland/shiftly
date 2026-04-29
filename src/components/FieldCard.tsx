import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '../theme';

type Props = {
  label: string;
  children: React.ReactNode;
  style?: object;
};

export default function FieldCard({ label, children, style }: Props) {
  return (
    <View style={[s.card, style]}>
      <Text style={s.label}>{label}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm },
  label: { fontSize: typography.size.xs, color: colors.mutedForeground, marginBottom: 6 },
});