import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '../theme';

type Props = {
  label: string;
  value: string;
  editing: boolean;
  inputValue: string;
  onChangeText: (v: string) => void;
  keyboard?: 'decimal-pad' | 'number-pad' | 'default';
  valueStyle?: object;
};

export default function DetailRow({
  label, value, editing, inputValue, onChangeText, keyboard, valueStyle,
}: Props) {
  return (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      {editing ? (
        <TextInput
          style={s.input}
          value={inputValue}
          onChangeText={onChangeText}
          keyboardType={keyboard ?? 'decimal-pad'}
          placeholderTextColor={colors.mutedForeground}
        />
      ) : (
        <Text style={[s.value, valueStyle]}>{value}</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: colors.mutedForeground, fontSize: typography.size.sm },
  value: { color: colors.foreground, fontSize: typography.size.sm },
  input: {
    backgroundColor: colors.inputBackground, color: colors.foreground,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: spacing.sm, paddingVertical: 4,
    fontSize: typography.size.sm, width: 120, textAlign: 'right',
  },
});