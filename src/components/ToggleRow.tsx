import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '../theme';

type Props = {
  label: string;
  value: boolean;
  onToggle: () => void;
};

export default function ToggleRow({ label, value, onToggle }: Props) {
  return (
    <TouchableOpacity style={s.row} onPress={onToggle}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.pill, { backgroundColor: value ? colors.primary : colors.muted }]}>
        <Text style={s.pillText}>{value ? 'ON' : 'OFF'}</Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.inputBackground,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: 6,
  },
  label: { color: colors.foreground, fontSize: typography.size.sm },
  pill: { borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { color: '#fff', fontSize: 10 },
});