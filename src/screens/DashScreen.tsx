import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, SafeAreaView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Pencil, MapPin, MapPinOff } from 'lucide-react-native';
import { useDashStore } from '../store/dashStore';
import { useSettingsStore } from '../store/settingsStore';
import { useLocationTracking } from '../hooks/useLocationTracking';
import { colors, typography, spacing, radius } from '../theme';
import type { RootTabParamList } from '../types/navigation';

type NavProp = BottomTabNavigationProp<RootTabParamList>;

export default function DashScreen() {
  const navigation = useNavigation<NavProp>();
  const { isActive, startTime, miles, startDash, endDash } = useDashStore();
  const { gasPrice, setGasPrice } = useSettingsStore();
  const { fgPermission, bgPermission } = useLocationTracking();
  const [elapsed, setElapsed] = useState(0);
  const [editingGasPrice, setEditingGasPrice] = useState(false);
  const [tempGasPrice, setTempGasPrice] = useState(gasPrice);

  const gpsOk = fgPermission === 'granted';
  const bgOk = bgPermission === 'granted';

  // Keep tempGasPrice in sync if gasPrice changes externally (e.g. loaded from
  // storage after mount) but only when the user isn't actively editing — we don't
  // want to clobber their in-progress input.
  useEffect(() => {
    if (!editingGasPrice) setTempGasPrice(gasPrice);
  }, [gasPrice, editingGasPrice]);

  // Drive a 1-second interval for the elapsed display. Storing elapsed in state
  // rather than computing it inline avoids unnecessary re-renders on every tick
  // when other state also changes.
  useEffect(() => {
    if (!isActive || !startTime) return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.getTime()) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [isActive, startTime]);

  // Reset elapsed when a new dash starts
  useEffect(() => {
    if (!isActive) setElapsed(0);
  }, [isActive]);

  const handleEnd = () => {
    endDash();
    // (navigation as any) is a known workaround for cross-navigator navigation
    // between the Dash tab and the nested Log stack. A typed RootParamList would
    // remove this cast — tracked in #13.
    (navigation as any).navigate('Log', { screen: 'LogForm', params: { pending: true } });
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={s.root}>
      {/* Top row — only visible when idle */}
      {!isActive && (
        <View style={s.topRow}>
          {/* GPS status badge */}
          <View style={[s.gpsBadge, { backgroundColor: gpsOk ? colors.surface : colors.destructive + '22' }]}>
            {gpsOk
              ? <MapPin size={12} color={colors.primary} />
              : <MapPinOff size={12} color={colors.destructive} />}
            <Text style={[s.gpsText, { color: gpsOk ? colors.primary : colors.destructive }]}>
              {gpsOk ? 'GPS ready' : 'No location'}
            </Text>
          </View>

          {/* Gas price chip */}
          {editingGasPrice ? (
            <View style={s.gasPriceEditCard}>
              <Text style={s.gasPriceLabel}>Gas Price</Text>
              <TextInput
                style={s.gasPriceInput}
                value={tempGasPrice}
                onChangeText={setTempGasPrice}
                keyboardType="decimal-pad"
                autoFocus
              />
              <View style={s.gasPriceBtnRow}>
                <TouchableOpacity
                  style={[s.gasPriceBtn, { backgroundColor: colors.primary }]}
                  onPress={() => { setGasPrice(tempGasPrice); setEditingGasPrice(false); }}
                >
                  <Text style={s.gasPriceBtnText}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.gasPriceBtn, { backgroundColor: colors.muted }]}
                  onPress={() => { setTempGasPrice(gasPrice); setEditingGasPrice(false); }}
                >
                  <Text style={[s.gasPriceBtnText, { color: colors.mutedForeground }]}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={s.gasPriceChip} onPress={() => setEditingGasPrice(true)}>
              <View>
                <Text style={s.gasPriceLabel}>Gas Price</Text>
                <Text style={s.gasPriceValue}>${gasPrice}</Text>
              </View>
              <Pencil size={14} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Background location nudge — shown below top row when fg granted but bg denied */}
      {!isActive && gpsOk && !bgOk && bgPermission !== 'undetermined' && (
        <View style={s.bgNudge}>
          <Text style={s.bgNudgeText}>
            Mileage won't track while Shiftly is in the background. Go to Settings → Shiftly → Location → Always to fix this.
          </Text>
        </View>
      )}

      {/* Centered content */}
      <View style={s.center}>
        <Text style={s.statusText}>{isActive ? 'Driving...' : 'Ready to Drive'}</Text>

        {isActive && (
          <View style={s.liveStats}>
            <Text style={s.timer}>{formatTime(elapsed)}</Text>
            <View style={s.mileageRow}>
              <MapPin size={16} color={gpsOk ? colors.primary : colors.mutedForeground} />
              <Text style={s.mileageText}>{miles.toFixed(2)} mi</Text>
            </View>
            {!gpsOk && (
              <Text style={s.gpsWarning}>Location permission denied — mileage unavailable</Text>
            )}
            {gpsOk && !bgOk && (
              <Text style={s.bgWarning}>Background location off — switch back to Shiftly to keep mileage updating</Text>
            )}
          </View>
        )}

        <TouchableOpacity
          style={[s.bigButton, { backgroundColor: isActive ? colors.destructive : colors.primary }]}
          onPress={isActive ? handleEnd : startDash}
          activeOpacity={0.85}
        >
          <Text style={s.bigButtonText}>{isActive ? 'Stop Driving' : 'Start Driving'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  gpsBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: radius.lg, paddingHorizontal: spacing.sm, paddingVertical: 6,
  },
  gpsText: { fontSize: typography.size.xs, fontWeight: typography.weight.semibold },
  bgNudge: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.muted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  bgNudgeText: {
    fontSize: typography.size.xs,
    color: colors.mutedForeground,
    lineHeight: 16,
  },
  gasPriceChip: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm,
  },
  gasPriceEditCard: {
    backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm, gap: spacing.xs,
  },
  gasPriceLabel: { fontSize: typography.size.xs, color: colors.mutedForeground },
  gasPriceValue: { fontSize: typography.size.sm, color: colors.foreground, marginTop: 2 },
  gasPriceInput: {
    backgroundColor: colors.background, color: colors.foreground,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.sm, paddingVertical: 4,
    fontSize: typography.size.sm, width: 96,
  },
  gasPriceBtnRow: { flexDirection: 'row', gap: 4 },
  gasPriceBtn: { flex: 1, paddingVertical: 6, borderRadius: radius.md, alignItems: 'center' },
  gasPriceBtnText: {
    fontSize: typography.size.xs, fontWeight: typography.weight.semibold,
    color: colors.primaryForeground,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  statusText: {
    fontSize: typography.size['3xl'], fontWeight: typography.weight.semibold,
    color: colors.foreground,
  },
  liveStats: { alignItems: 'center', gap: spacing.sm },
  timer: {
    fontSize: 48, fontWeight: typography.weight.bold,
    color: colors.primary, fontVariant: ['tabular-nums'],
  },
  mileageRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mileageText: { fontSize: typography.size['2xl'], color: colors.mutedForeground },
  gpsWarning: { fontSize: typography.size.xs, color: colors.destructive, textAlign: 'center', maxWidth: 240 },
  bgWarning: { fontSize: typography.size.xs, color: colors.mutedForeground, textAlign: 'center', maxWidth: 240 },
  bigButton: { width: 180, height: 180, borderRadius: 90, alignItems: 'center', justifyContent: 'center' },
  bigButtonText: {
    fontSize: typography.size.xl, fontWeight: typography.weight.semibold,
    color: colors.primaryForeground,
  },
});
