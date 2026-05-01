import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert,
} from 'react-native';
import { useSessionStore } from '../store/sessionStore';
import { colors, typography, spacing, radius } from '../theme';
import type { LogStackParamList } from '../types/navigation';
import WheelPicker from '../components/WheelPicker';
import VehiclePickerSheet from '../components/VehiclePickerSheet';
import DetailRow from '../components/DetailRow';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import {
  MONTHS, HOURS_12, MINUTES, PERIODS,
  daysForMonth, parseDate, buildDate,
  parseTime12, buildTime24, displayTime12,
} from '../utils/time';

type NavProp = NativeStackNavigationProp<LogStackParamList, 'SessionDetail'>;
type RouteType = RouteProp<LogStackParamList, 'SessionDetail'>;

export default function SessionDetailScreen() {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteType>();
  const { sessionId } = route.params;
  const { sessions, vehicles, updateSession, deleteSession } = useSessionStore();

  const session = sessions.find((s) => s.id === sessionId);
  const vehicle = vehicles.find((v) => v.id === session?.vehicleId);

  const [editing, setEditing] = useState(false);
  const [showVehiclePicker, setShowVehiclePicker] = useState(false);

  // Form state mirrors the session fields as editable strings. Keeping them as
  // strings avoids type coercion on every keystroke and lets TextInputs accept
  // partial input (e.g. "3." while the user is still typing "3.50").
  const [form, setForm] = useState({
    date: '', startTime: '', endTime: '', miles: '',
    basePay: '', tips: '', extraPay: '',
    offers: '', deliveries: '', gasPrice: '', vehicleId: '',
  });
  const [activePicker, setActivePicker] = useState<'date' | 'start' | 'end' | null>(null);

  const years = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i));

  useEffect(() => {
    // Repopulate the form if the underlying session changes (e.g. after a store
    // reload), so edits always start from the latest saved values.
    if (session) {
      setForm({
        date: session.date,
        startTime: new Date(session.startTime).toTimeString().slice(0, 5),
        endTime: new Date(session.endTime).toTimeString().slice(0, 5),
        miles: session.miles.toString(),
        basePay: session.basePay.toString(),
        tips: session.tips.toString(),
        extraPay: session.extraPay.toString(),
        offers: session.offers.toString(),
        deliveries: session.deliveries.toString(),
        gasPrice: session.gasPrice.toString(),
        vehicleId: session.vehicleId,
      });
    }
  }, [session]);

  // Read mode: times are rendered via toLocaleTimeString, which uses the device's
  // local timezone — correct for display since timestamps are stored as UTC ms.
  // Edit mode: times come from the stored HH:MM string via displayTime12, which
  // also reflects local time because the string was originally built from a local
  // Date. Both paths show the same local time.

  if (!session) {
    return (
      <View style={s.root}>
        <Text style={s.notFound}>Session not found</Text>
      </View>
    );
  }

  const totalEarnings = session.basePay + session.tips + session.extraPay;
  const mpg = vehicle?.mpg || 0;
  const gasCost = session.gasPrice > 0 && mpg > 0 ? (session.miles / mpg) * session.gasPrice : 0;
  const netEarnings = totalEarnings - gasCost;
  const hours = (session.endTime - session.startTime) / 3_600_000;
  const hourlyRate = hours > 0 ? netEarnings / hours : 0;
  const durationH = Math.floor(hours);
  const durationM = Math.floor((hours - durationH) * 60);

  const upd = (key: keyof typeof form) => (v: string) =>
    setForm((f) => ({ ...f, [key]: v }));

  // handleSave converts the form strings back to the numeric types expected by
  // SessionLog before passing to updateSession.
  const handleSave = () => {
    updateSession(sessionId, {
      date: form.date,
      startTime: new Date(`${form.date}T${form.startTime}`).getTime(),
      endTime: new Date(`${form.date}T${form.endTime}`).getTime(),
      miles: parseFloat(form.miles) || 0,
      basePay: parseFloat(form.basePay) || 0,
      tips: parseFloat(form.tips) || 0,
      extraPay: parseFloat(form.extraPay) || 0,
      offers: parseInt(form.offers) || 0,
      deliveries: parseInt(form.deliveries) || 0,
      gasPrice: parseFloat(form.gasPrice) || 0,
      vehicleId: form.vehicleId,
    });
    setEditing(false);
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete session',
      'This session will be permanently removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteSession(sessionId);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const selectedFormVehicle = vehicles.find((v) => v.id === form.vehicleId);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content}>
      {/* Edit / Save / Cancel */}
      <View style={s.editHeader}>
        {editing ? (
          <View style={s.btnRow}>
            <TouchableOpacity style={s.saveBtn} onPress={handleSave}>
              <Text style={s.saveBtnText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.cancelBtn} onPress={() => setEditing(false)}>
              <Text style={s.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={s.saveBtn} onPress={() => setEditing(true)}>
            <Text style={s.saveBtnText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Date & Time */}
      <View style={s.card}>
        <Text style={s.cardTitle}>Date & Time</Text>

        <View style={s.detailRow}>
          <Text style={s.detailLabel}>Date</Text>
          {editing ? (
            <TouchableOpacity onPress={() => setActivePicker('date')}>
              <Text style={[s.detailValue, { color: colors.primary }]}>
                {new Date(form.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={s.detailValue}>
              {new Date(session.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </Text>
          )}
        </View>

        <View style={s.detailRow}>
          <Text style={s.detailLabel}>Start</Text>
          {editing ? (
            <TouchableOpacity onPress={() => setActivePicker('start')}>
              <Text style={[s.detailValue, { color: colors.primary }]}>{displayTime12(form.startTime)}</Text>
            </TouchableOpacity>
          ) : (
            <Text style={s.detailValue}>
              {new Date(session.startTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </Text>
          )}
        </View>

        <View style={s.detailRow}>
          <Text style={s.detailLabel}>End</Text>
          {editing ? (
            <TouchableOpacity onPress={() => setActivePicker('end')}>
              <Text style={[s.detailValue, { color: colors.primary }]}>{displayTime12(form.endTime)}</Text>
            </TouchableOpacity>
          ) : (
            <Text style={s.detailValue}>
              {new Date(session.endTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </Text>
          )}
        </View>

        <View style={s.detailRow}>
          <Text style={s.detailLabel}>Duration</Text>
          <Text style={s.detailValue}>{durationH}h {durationM}m</Text>
        </View>
      </View>

      {/* Earnings */}
      <View style={s.card}>
        <Text style={s.cardTitle}>Earnings</Text>
        <DetailRow label="Base Pay" value={`$${session.basePay.toFixed(2)}`} editing={editing} inputValue={form.basePay} onChangeText={upd('basePay')} />
        <DetailRow label="Tips" value={`$${session.tips.toFixed(2)}`} editing={editing} inputValue={form.tips} onChangeText={upd('tips')} />
        <DetailRow label="Extra Pay" value={`$${session.extraPay.toFixed(2)}`} editing={editing} inputValue={form.extraPay} onChangeText={upd('extraPay')} />
        <View style={[s.detailRow, s.divider]}>
          <Text style={[s.detailLabel, { color: colors.foreground }]}>Total Earnings</Text>
          <Text style={[s.detailValue, { color: colors.primary, fontSize: typography.size.lg }]}>
            ${totalEarnings.toFixed(2)}
          </Text>
        </View>
      </View>

      {/* Delivery Stats */}
      <View style={s.card}>
        <Text style={s.cardTitle}>Delivery Stats</Text>
        <DetailRow label="Offers" value={session.offers.toString()} editing={editing} inputValue={form.offers} onChangeText={upd('offers')} keyboard="number-pad" />
        <DetailRow label="Deliveries" value={session.deliveries.toString()} editing={editing} inputValue={form.deliveries} onChangeText={upd('deliveries')} keyboard="number-pad" />
        {session.deliveries > 0 && (
          <View style={s.detailRow}>
            <Text style={s.detailLabel}>Avg per Delivery</Text>
            <Text style={s.detailValue}>${(totalEarnings / session.deliveries).toFixed(2)}</Text>
          </View>
        )}
      </View>

      {/* Vehicle & Expenses */}
      <View style={s.card}>
        <Text style={s.cardTitle}>Vehicle & Expenses</Text>
        <View style={s.detailRow}>
          <Text style={s.detailLabel}>Vehicle</Text>
          {editing ? (
            <TouchableOpacity onPress={() => setShowVehiclePicker(true)}>
              <Text style={[s.detailValue, { color: colors.primary }]}>
                {selectedFormVehicle?.name ?? 'Select...'}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={s.detailValue}>{vehicle?.name ?? '—'}</Text>
          )}
        </View>
        <DetailRow label="Miles Driven" value={`${session.miles.toFixed(2)} mi`} editing={editing} inputValue={form.miles} onChangeText={upd('miles')} />
        <View style={s.detailRow}>
          <Text style={s.detailLabel}>MPG</Text>
          <Text style={s.detailValue}>{vehicle?.mpg ?? '—'}</Text>
        </View>
        <DetailRow label="Gas Price" value={`$${session.gasPrice.toFixed(2)}/gal`} editing={editing} inputValue={form.gasPrice} onChangeText={upd('gasPrice')} />
        <View style={s.detailRow}>
          <Text style={s.detailLabel}>Gas Cost</Text>
          <Text style={[s.detailValue, { color: colors.destructive }]}>-${gasCost.toFixed(2)}</Text>
        </View>
      </View>

      {/* Net Summary */}
      <View style={s.card}>
        <Text style={s.cardTitle}>Net Summary</Text>
        <View style={s.detailRow}>
          <Text style={s.detailLabel}>Net Earnings</Text>
          <Text style={[s.detailValue, { color: colors.primary, fontSize: typography.size.lg }]}>
            ${netEarnings.toFixed(2)}
          </Text>
        </View>
        <View style={s.detailRow}>
          <Text style={s.detailLabel}>Net Hourly Rate</Text>
          <Text style={[s.detailValue, { color: colors.primary, fontSize: typography.size.lg }]}>
            ${hourlyRate.toFixed(2)}/hr
          </Text>
        </View>
      </View>

      {!editing && (
        <TouchableOpacity style={s.deleteBtn} onPress={handleDelete}>
          <Text style={s.deleteBtnText}>Delete Session</Text>
        </TouchableOpacity>
      )}

      <VehiclePickerSheet
        visible={showVehiclePicker}
        vehicles={vehicles}
        selectedId={form.vehicleId}
        onSelect={(id) => setForm((f) => ({ ...f, vehicleId: id }))}
        onClose={() => setShowVehiclePicker(false)}
      />

      <WheelPicker
        visible={activePicker === 'date'}
        title="Date"
        columns={[
          { items: MONTHS, selectedIndex: parseDate(form.date, years).mIndex,
            onSelect: (i) => setForm((f) => ({ ...f, date: buildDate(i, parseDate(f.date, years).dIndex, parseDate(f.date, years).yIndex, years) })) },
          { items: daysForMonth(parseDate(form.date, years).mIndex, parseInt(years[parseDate(form.date, years).yIndex])), selectedIndex: parseDate(form.date, years).dIndex,
            onSelect: (i) => setForm((f) => ({ ...f, date: buildDate(parseDate(f.date, years).mIndex, i, parseDate(f.date, years).yIndex, years) })) },
          { items: years, selectedIndex: Math.max(0, parseDate(form.date, years).yIndex),
            onSelect: (i) => setForm((f) => ({ ...f, date: buildDate(parseDate(f.date, years).mIndex, parseDate(f.date, years).dIndex, i, years) })) },
        ]}
        onDone={() => setActivePicker(null)}
      />

      <WheelPicker
        visible={activePicker === 'start'}
        title="Start Time"
        columns={[
          { items: HOURS_12, selectedIndex: parseTime12(form.startTime).hIndex,
            onSelect: (i) => setForm((f) => ({ ...f, startTime: buildTime24(i, parseTime12(f.startTime).mIndex, parseTime12(f.startTime).periodIndex) })) },
          { items: MINUTES, selectedIndex: parseTime12(form.startTime).mIndex,
            onSelect: (i) => setForm((f) => ({ ...f, startTime: buildTime24(parseTime12(f.startTime).hIndex, i, parseTime12(f.startTime).periodIndex) })) },
          { items: PERIODS, selectedIndex: parseTime12(form.startTime).periodIndex,
            onSelect: (i) => setForm((f) => ({ ...f, startTime: buildTime24(parseTime12(f.startTime).hIndex, parseTime12(f.startTime).mIndex, i) })) },
        ]}
        onDone={() => setActivePicker(null)}
      />

      <WheelPicker
        visible={activePicker === 'end'}
        title="End Time"
        columns={[
          { items: HOURS_12, selectedIndex: parseTime12(form.endTime).hIndex,
            onSelect: (i) => setForm((f) => ({ ...f, endTime: buildTime24(i, parseTime12(f.endTime).mIndex, parseTime12(f.endTime).periodIndex) })) },
          { items: MINUTES, selectedIndex: parseTime12(form.endTime).mIndex,
            onSelect: (i) => setForm((f) => ({ ...f, endTime: buildTime24(parseTime12(f.endTime).hIndex, i, parseTime12(f.endTime).periodIndex) })) },
          { items: PERIODS, selectedIndex: parseTime12(form.endTime).periodIndex,
            onSelect: (i) => setForm((f) => ({ ...f, endTime: buildTime24(parseTime12(f.endTime).hIndex, parseTime12(f.endTime).mIndex, i) })) },
        ]}
        onDone={() => setActivePicker(null)}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing['2xl'] },
  notFound: { color: colors.mutedForeground, textAlign: 'center', marginTop: 80 },
  editHeader: { alignItems: 'flex-end', marginBottom: spacing.xs },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 6,
  },
  saveBtnText: {
    color: colors.primaryForeground, fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm,
  },
  cancelBtn: {
    backgroundColor: colors.destructive, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 6,
  },
  cancelBtnText: { color: colors.destructiveForeground, fontSize: typography.size.sm },
  deleteBtn: {
    backgroundColor: colors.destructive, borderRadius: radius.md,
    padding: spacing.md, alignItems: 'center', marginTop: spacing.sm,
  },
  deleteBtnText: {
    color: colors.destructiveForeground, fontWeight: typography.weight.semibold,
    fontSize: typography.size.sm,
  },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  cardTitle: { color: colors.mutedForeground, fontSize: typography.size.sm, marginBottom: spacing.xs },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { color: colors.mutedForeground, fontSize: typography.size.sm },
  detailValue: { color: colors.foreground, fontSize: typography.size.sm },
  divider: {
    borderTopWidth: 1, borderTopColor: colors.border,
    paddingTop: spacing.sm, marginTop: spacing.xs,
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing['2xl'],
  },
  modalTitle: {
    color: colors.foreground, fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold, marginBottom: spacing.xs,
  },
  modalOption: {
    backgroundColor: colors.inputBackground, borderRadius: radius.md, padding: spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  modalOptionName: { color: colors.foreground, fontSize: typography.size.sm },
  modalOptionMpg: { color: colors.mutedForeground, fontSize: typography.size.xs },
});