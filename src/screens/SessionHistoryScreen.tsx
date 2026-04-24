import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight } from 'lucide-react-native';
import { useSessionStore } from '../store/sessionStore';
import { colors, typography, spacing, radius } from '../theme';
import type { LogStackParamList } from '../types/navigation';
import type { SessionLog } from '../types/session';

type NavProp = NativeStackNavigationProp<LogStackParamList, 'SessionHistory'>;

export default function SessionHistoryScreen() {
  const navigation = useNavigation<NavProp>();
  const { sessions, vehicles, load } = useSessionStore();

  useEffect(() => { load(); }, []);

  const totalEarnings = (s: SessionLog) => s.basePay + s.tips + s.extraPay;

  const netHourlyRate = (s: SessionLog) => {
    const earnings = totalEarnings(s);
    const hours = (s.endTime - s.startTime) / 3_600_000;
    const vehicle = vehicles.find((v) => v.id === s.vehicleId);
    const mpg = vehicle?.mpg || 0;
    const gasCost = s.gasPrice > 0 && mpg > 0 ? (s.miles / mpg) * s.gasPrice : 0;
    return hours > 0 ? (earnings - gasCost) / hours : 0;
  };

  const formatDate = (d: string) =>
    new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const formatRange = (start: number, end: number) => {
    const fmt = (ts: number) =>
      new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${fmt(start)} – ${fmt(end)}`;
  };

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content}>
      {sessions.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyHeading}>No sessions yet</Text>
          <Text style={s.emptyBody}>End a dash to log your first session</Text>
        </View>
      ) : (
        sessions.map((session) => (
          <TouchableOpacity
            key={session.id}
            style={s.row}
            onPress={() => navigation.navigate('SessionDetail', { sessionId: session.id })}
            activeOpacity={0.8}
          >
            <View style={s.rowLeft}>
              <Text style={s.rowDate}>{formatDate(session.date)}</Text>
              <Text style={s.rowTime}>{formatRange(session.startTime, session.endTime)}</Text>
              <View style={s.rowStats}>
                <Text style={s.rowEarnings}>${totalEarnings(session).toFixed(2)}</Text>
                <Text style={s.rowHourly}>${netHourlyRate(session).toFixed(2)}/hr</Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm },
  empty: { alignItems: 'center', paddingTop: 80, gap: spacing.xs },
  emptyHeading: { color: colors.mutedForeground, fontSize: typography.size.base },
  emptyBody: { color: colors.mutedForeground, fontSize: typography.size.sm },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md,
  },
  rowLeft: { flex: 1, gap: 4 },
  rowDate: { fontSize: typography.size.xs, color: colors.mutedForeground },
  rowTime: { fontSize: typography.size.sm, color: colors.foreground },
  rowStats: { flexDirection: 'row', gap: spacing.md, marginTop: 2 },
  rowEarnings: {
    color: colors.primary, fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  rowHourly: { color: colors.mutedForeground, fontSize: typography.size.sm },
});
