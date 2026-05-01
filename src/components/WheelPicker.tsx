import React, { useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Modal,
} from 'react-native';
import { colors, spacing, radius, typography } from '../theme';

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;

interface Props {
  visible: boolean;
  title: string;
  columns: { items: string[]; selectedIndex: number; onSelect: (i: number) => void }[];
  onDone: () => void;
  onDismiss?: () => void;
}

export default function WheelPicker({ visible, title, columns, onDone, onDismiss }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onDismiss={onDismiss}>
      <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={onDone}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>{title}</Text>
            <TouchableOpacity onPress={onDone}>
              <Text style={s.done}>Done</Text>
            </TouchableOpacity>
          </View>

          <View style={s.wheelRow}>
            {/* Selection highlight */}
            <View pointerEvents="none" style={s.selectionBar} />

            {columns.map((col, ci) => (
              <WheelColumn key={ci} {...col} />
            ))}
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

function WheelColumn({ items, selectedIndex, onSelect }: Props['columns'][number]) {
  const ref = useRef<ScrollView>(null);
  const didMount = useRef(false);

  useEffect(() => {
    // On mount: snap immediately. On subsequent external changes (e.g. day
    // clamping when month changes): animate so the user can see the correction.
    ref.current?.scrollTo({
      y: selectedIndex * ITEM_HEIGHT,
      animated: didMount.current,
    });
    didMount.current = true;
  }, [selectedIndex]);

  return (
    <ScrollView
      ref={ref}
      style={s.column}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_HEIGHT}
      decelerationRate="fast"
      contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * 2 }}
      onMomentumScrollEnd={(e) => {
        const i = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
        onSelect(Math.max(0, Math.min(i, items.length - 1)));
      }}
    >
      {items.map((item, i) => (
        <TouchableOpacity key={i} style={s.item} onPress={() => {
          ref.current?.scrollTo({ y: i * ITEM_HEIGHT, animated: true });
          onSelect(i);
        }}>
          <Text style={[s.itemText, i === selectedIndex && s.itemTextSelected]}>
            {item}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    paddingBottom: spacing['2xl'],
  },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: spacing.lg, paddingBottom: spacing.sm,
  },
  title: {
    color: colors.foreground, fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
  },
  done: {
    color: colors.primary, fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
  },
  wheelRow: {
    flexDirection: 'row',
    height: ITEM_HEIGHT * VISIBLE_ITEMS,
    overflow: 'hidden',
    marginHorizontal: spacing.lg,
  },
  selectionBar: {
    position: 'absolute',
    top: ITEM_HEIGHT * 2,
    left: 0, right: 0,
    height: ITEM_HEIGHT,
    backgroundColor: colors.inputBackground,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  column: { flex: 1 },
  item: {
    height: ITEM_HEIGHT, justifyContent: 'center', alignItems: 'center',
  },
  itemText: {
    color: colors.mutedForeground, fontSize: typography.size.base,
  },
  itemTextSelected: {
    color: colors.foreground, fontWeight: typography.weight.semibold,
  },
});