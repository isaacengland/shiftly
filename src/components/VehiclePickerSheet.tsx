import React from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius } from '../theme';
import type { Vehicle } from '../types/session';

type Props = {
  visible: boolean;
  vehicles: Vehicle[];
  selectedId: string;
  onSelect: (vehicleId: string) => void;
  onClose: () => void;
  /** Shown when the vehicles list is empty. Defaults to 'No vehicles — add one in Profile' */
  emptyMessage?: string;
};

// Extracted as a shared component because the same vehicle picker bottom sheet
// is needed in both LogFormScreen and SessionDetailScreen. The emptyMessage
// prop lets each call site give context-appropriate guidance rather than
// showing a generic string.
export default function VehiclePickerSheet({
  visible,
  vehicles,
  selectedId,
  onSelect,
  onClose,
  emptyMessage = 'No vehicles — add one in Profile',
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={onClose}>
        <View style={s.sheet}>
          <Text style={s.title}>Select Vehicle</Text>
          {vehicles.length === 0 ? (
            <Text style={s.empty}>{emptyMessage}</Text>
          ) : (
            vehicles.map((v) => (
              <TouchableOpacity
                key={v.id}
                style={[s.option, selectedId === v.id && { backgroundColor: colors.primary }]}
                // Selecting and closing in the same handler avoids a stale
                // selectedId flash if the parent re-renders between the two calls.
                onPress={() => { onSelect(v.id); onClose(); }}
              >
                <Text style={s.optionName}>{v.name}</Text>
                <Text style={s.optionMpg}>{v.mpg} MPG</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    paddingBottom: spacing['2xl'],
  },
  title: {
    color: colors.foreground,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    marginBottom: spacing.xs,
  },
  empty: { color: colors.mutedForeground, fontSize: typography.size.sm },
  option: {
    backgroundColor: colors.inputBackground,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionName: { color: colors.foreground, fontSize: typography.size.sm },
  optionMpg: { color: colors.mutedForeground, fontSize: typography.size.xs },
});