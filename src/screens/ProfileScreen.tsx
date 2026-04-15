import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight } from 'lucide-react-native';
import { colors, typography, spacing, radius } from '../theme';
import type { ProfileStackParamList } from '../types/navigation';

type NavProp = NativeStackNavigationProp<ProfileStackParamList, 'ProfileHome'>;

export default function ProfileScreen() {
  const navigation = useNavigation<NavProp>();

  const MenuItem = ({
    label, sub, onPress,
  }: { label: string; sub?: string; onPress: () => void }) => (
    <TouchableOpacity style={s.menuItem} onPress={onPress} activeOpacity={0.8}>
      <View style={s.menuItemLeft}>
        <Text style={s.menuItemLabel}>{label}</Text>
        {sub && <Text style={s.menuItemSub}>{sub}</Text>}
      </View>
      <ChevronRight size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );

  return (
    <View style={s.root}>
      <View style={s.section}>
        <Text style={s.sectionTitle}>Vehicle</Text>
        <MenuItem
          label="My Vehicles"
          sub="Manage vehicles and MPG"
          onPress={() => navigation.navigate('Vehicles')}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  section: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: typography.size.xs, color: colors.mutedForeground,
    textTransform: 'uppercase', letterSpacing: 1,
    marginBottom: spacing.xs, paddingHorizontal: spacing.xs,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radius.lg,
    padding: spacing.md, marginBottom: spacing.xs,
  },
  menuItemLeft: { gap: 2 },
  menuItemLabel: { color: colors.foreground, fontSize: typography.size.base },
  menuItemSub: { color: colors.mutedForeground, fontSize: typography.size.xs },
});
