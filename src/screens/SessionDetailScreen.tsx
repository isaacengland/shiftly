import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Modal, Alert,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSessionStore } from '../store/sessionStore';
import { colors, typography, spacing, radius } from '../theme';
import type { LogStackParamList } from '../types/navigation';
import WheelPicker from '../components/WheelPicker';

type Props = NativeStackScreenProps<LogStackParamList, 'SessionDetail'>;

export default function SessionDetailScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const { sessions, vehicles, updateSession, deleteSession } = useSessionStore();

  const session = sessions.find((s) => s.id === sessionId);
  const vehicle = vehicles.find((v) => v.id === session?.vehicleId);

  const [editing, setEditing] = useState(false);
  const [showVehiclePicker, setShowVehiclePicker] = useState(false);
  const [form, setForm] = useState({
    date: '', startTime: '', endTime: '', miles: '',
    basePay: '', tips: '', extraPay: '',
    offers: '', deliveries: '', gasPrice: '', vehicleId: '',
  });
  const [activePicker, setActivePicker] = useState<'date' | 'start' | 'end' | null>(null);

  useEffect(() => {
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

  type FormKey = keyof typeof form;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const years = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i));
  const hours12 = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
  const periods = ['AM', 'PM'];

  const daysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate();
  const days = (month: number, year: number) =>
    Array.from({ length: daysInMonth(month, year) }, (_, i) => String(i + 1).padStart(2, '0'));

  const parseDate = (d: string) => {
    const date = new Date(d + 'T00:00:00');
    return { mIndex: date.getMonth(), dIndex: date.getDate() - 1, yIndex: years.indexOf(String(date.getFullYear())) };
  };
  const buildDate = (mIndex: number, dIndex: number, yIndex: number) => {
    const y = parseInt(years[yIndex]);
    const m = mIndex + 1;
    const d = Math.min(dIndex + 1, daysInMonth(mIndex, y));
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };
  const parseTime12 = (t: string) => {
    const h24 = parseInt(t.split(':')[0]);
    const m = parseInt(t.split(':')[1]);
    return { hIndex: h24 % 12, mIndex: m, periodIndex: h24 >= 12 ? 1 : 0 };
  };
  const buildTime24 = (hIndex: number, mIndex: number, periodIndex: number) => {
    const h12 = parseInt(hours12[hIndex]);
    const h24 = periodIndex === 0 ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
    return `${String(h24).padStart(2, '0')}:${minutes[mIndex]}`;
  };

  const displayTime12 = (t: string): string => {
    const { hIndex, mIndex, periodIndex } = parseTime12(t);
    return `${hours12[hIndex]}:${minutes[mIndex]} ${periods[periodIndex]}`;
  };

  const Row = ({
    label, value, editKey, keyboard, valueStyle,
  }: {
    label: string; value: string; editKey: FormKey;
    keyboard?: 'decimal-pad' | 'number-pad' | 'default';
    valueStyle?: object;
  }) => (
    <View style={s.detailRow}>
      <Text style={s.detailLabel}>{label}</Text>
      {editing ? (
        <TextInput
          style={s.editInput}
          value={form[editKey]}
          onChangeText={(v) => setForm((f) => ({ ...f, [editKey]: v }))}
          keyboardType={keyboard ?? 'decimal-pad'}
          placeholderTextColor={colors.mutedForeground}
        />
      ) : (
        <Text style={[s.detailValue, valueStyle]}>{value}</Text>
      )}
    </View>
  );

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
        {/* Date */}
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
              {new Date(session.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </Text>
          )}
        </View>

        {/* Start */}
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

        {/* End */}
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
        <Row label="Base Pay" value={`$${session.basePay.toFixed(2)}`} editKey="basePay" />
        <Row label="Tips" value={`$${session.tips.toFixed(2)}`} editKey="tips" />
        <Row label="Extra Pay" value={`$${session.extraPay.toFixed(2)}`} editKey="extraPay" />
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
        <Row label="Offers" value={session.offers.toString()} editKey="offers" keyboard="number-pad" />
        <Row label="Deliveries" value={session.deliveries.toString()} editKey="deliveries" keyboard="number-pad" />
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
        <Row label="Miles Driven" value={`${session.miles.toFixed(2)} mi`} editKey="miles" />
        <View style={s.detailRow}>
          <Text style={s.detailLabel}>MPG</Text>
          <Text style={s.detailValue}>{vehicle?.mpg ?? '—'}</Text>
        </View>
        <Row label="Gas Price" value={`$${session.gasPrice.toFixed(2)}/gal`} editKey="gasPrice" />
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

      <WheelPicker
        visible={activePicker === 'date'}
        title="Date"
        columns={[
          { items: months, selectedIndex: parseDate(form.date).mIndex,
            onSelect: (i) => setForm((f) => ({ ...f, date: buildDate(i, parseDate(f.date).dIndex, parseDate(f.date).yIndex) })) },
          { items: days(parseDate(form.date).mIndex, parseInt(years[parseDate(form.date).yIndex])), selectedIndex: parseDate(form.date).dIndex,
            onSelect: (i) => setForm((f) => ({ ...f, date: buildDate(parseDate(f.date).mIndex, i, parseDate(f.date).yIndex) })) },
          { items: years, selectedIndex: Math.max(0, parseDate(form.date).yIndex),
            onSelect: (i) => setForm((f) => ({ ...f, date: buildDate(parseDate(f.date).mIndex, parseDate(f.date).dIndex, i) })) },
        ]}
        onDone={() => setActivePicker(null)}
      />

      <WheelPicker
        visible={activePicker === 'start'}
        title="Start Time"
        columns={[
          { items: hours12, selectedIndex: parseTime12(form.startTime).hIndex,
            onSelect: (i) => setForm((f) => ({ ...f, startTime: buildTime24(i, parseTime12(f.startTime).mIndex, parseTime12(f.startTime).periodIndex) })) },
          { items: minutes, selectedIndex: parseTime12(form.startTime).mIndex,
            onSelect: (i) => setForm((f) => ({ ...f, startTime: buildTime24(parseTime12(f.startTime).hIndex, i, parseTime12(f.startTime).periodIndex) })) },
          { items: periods, selectedIndex: parseTime12(form.startTime).periodIndex,
            onSelect: (i) => setForm((f) => ({ ...f, startTime: buildTime24(parseTime12(f.startTime).hIndex, parseTime12(f.startTime).mIndex, i) })) },
        ]}
        onDone={() => setActivePicker(null)}
      />

      <WheelPicker
        visible={activePicker === 'end'}
        title="End Time"
        columns={[
          { items: hours12, selectedIndex: parseTime12(form.endTime).hIndex,
            onSelect: (i) => setForm((f) => ({ ...f, endTime: buildTime24(i, parseTime12(f.endTime).mIndex, parseTime12(f.endTime).periodIndex) })) },
          { items: minutes, selectedIndex: parseTime12(form.endTime).mIndex,
            onSelect: (i) => setForm((f) => ({ ...f, endTime: buildTime24(parseTime12(f.endTime).hIndex, i, parseTime12(f.endTime).periodIndex) })) },
          { items: periods, selectedIndex: parseTime12(form.endTime).periodIndex,
            onSelect: (i) => setForm((f) => ({ ...f, endTime: buildTime24(parseTime12(f.endTime).hIndex, parseTime12(f.endTime).mIndex, i) })) },
        ]}
        onDone={() => setActivePicker(null)}
      />

      {/* Vehicle picker modal */}
      <Modal visible={showVehiclePicker} transparent animationType="slide">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowVehiclePicker(false)}>
          <View style={s.modalSheet}>
            <Text style={s.modalTitle}>Select Vehicle</Text>
            {vehicles.map((v) => (
              <TouchableOpacity
                key={v.id}
                style={[s.modalOption, form.vehicleId === v.id && { backgroundColor: colors.primary }]}
                onPress={() => { setForm((f) => ({ ...f, vehicleId: v.id })); setShowVehiclePicker(false); }}
              >
                <Text style={s.modalOptionName}>{v.name}</Text>
                <Text style={s.modalOptionMpg}>{v.mpg} MPG</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
    backgroundColor: colors.destructive,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  deleteBtnText: {
    color: colors.destructiveForeground,
    fontWeight: typography.weight.semibold,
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
  editInput: {
    backgroundColor: colors.inputBackground, color: colors.foreground,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: spacing.sm, paddingVertical: 4,
    fontSize: typography.size.sm, width: 120, textAlign: 'right',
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
