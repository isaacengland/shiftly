import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Modal, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useDashStore } from '../store/dashStore';
import { useSessionStore } from '../store/sessionStore';
import { colors, typography, spacing, radius } from '../theme';
import type { LogStackParamList } from '../types/navigation';
import type { SessionLog } from '../types/session';
import { useSettingsStore } from '../store/settingsStore';
import WheelPicker from '../components/WheelPicker';

type NavProp = NativeStackNavigationProp<LogStackParamList, 'LogForm'>;

export default function LogFormScreen() {
  const navigation = useNavigation<NavProp>();
  const { pendingSession, clearPending } = useDashStore();
  const { gasPrice } = useSettingsStore();
  const { addSession, vehicles, load } = useSessionStore();
  const [showVehiclePicker, setShowVehiclePicker] = useState(false);

  useEffect(() => { load(); }, []);

  const fmt = (ts: number) => new Date(ts).toTimeString().slice(0, 5);

  const [form, setForm] = useState({
    date: pendingSession?.date ?? new Date().toISOString().split('T')[0],
    startTime: pendingSession ? fmt(pendingSession.startTime) : '18:00',
    endTime: pendingSession ? fmt(pendingSession.endTime) : '21:00',
    miles: pendingSession ? pendingSession.miles.toFixed(2) : '0.00',
    basePay: '', tips: '', extraPay: '',
    offers: '', deliveries: '',
    gasPrice: pendingSession ? pendingSession.gasPrice.toString() : gasPrice,
    vehicleId: vehicles.length === 1 ? vehicles[0].id : '',
  });

  const upd = (key: keyof typeof form, val: string) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleSave = () => {
    const session: SessionLog = {
      id: Date.now().toString(),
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
    };
    addSession(session);
    clearPending();
    navigation.navigate('SessionHistory');
  };

  const selectedVehicle = vehicles.find((v) => v.id === form.vehicleId);

  const [activePicker, setActivePicker] = useState<'date' | 'start' | 'end' | null>(null);

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const years = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i));

  const daysInMonth = (month: number, year: number) =>
    new Date(year, month + 1, 0).getDate();

  const days = (month: number, year: number) =>
    Array.from({ length: daysInMonth(month, year) }, (_, i) => String(i + 1).padStart(2, '0'));

  const parseDate = (d: string) => {
    const date = new Date(d + 'T00:00:00');
    return {
      mIndex: date.getMonth(),
      dIndex: date.getDate() - 1,
      yIndex: years.indexOf(String(date.getFullYear())),
    };
  };

  const buildDate = (mIndex: number, dIndex: number, yIndex: number) => {
    const y = parseInt(years[yIndex]);
    const m = mIndex + 1;
    const maxD = daysInMonth(mIndex, y);
    const d = Math.min(dIndex + 1, maxD);
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };

  const hours12 = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
  const periods = ['AM', 'PM'];

  const parseTime12 = (t: string) => {
    const h24 = parseInt(t.split(':')[0]);
    const m = parseInt(t.split(':')[1]);
    return {
      hIndex: h24 % 12,       // 0→'12', 1→'1', ..., 11→'11'
      mIndex: m,
      periodIndex: h24 >= 12 ? 1 : 0,
    };
  };

  const buildTime24 = (hIndex: number, mIndex: number, periodIndex: number) => {
    const h12 = parseInt(hours12[hIndex]);
    const h24 = periodIndex === 0
      ? (h12 === 12 ? 0 : h12)
      : (h12 === 12 ? 12 : h12 + 12);
    return `${String(h24).padStart(2, '0')}:${minutes[mIndex]}`;
  };

  const displayTime12 = (t: string): string => {
    const { hIndex, mIndex, periodIndex } = parseTime12(t);
    return `${hours12[hIndex]}:${minutes[mIndex]} ${periods[periodIndex]}`;
  };

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {/* Date */}
      <View style={s.fieldCard}>
        <Text style={s.label}>Date</Text>
        <TouchableOpacity style={s.input} onPress={() => setActivePicker('date')}>
          <Text style={{ color: colors.foreground, fontSize: typography.size.sm }}>
            {new Date(form.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Start / End time */}
      <View style={[s.fieldCard, s.flex1]}>
        <Text style={s.label}>Start Time</Text>
        <TouchableOpacity style={s.input} onPress={() => setActivePicker('start')}>
          <Text style={{ color: colors.foreground, fontSize: typography.size.sm }}>{displayTime12(form.startTime)}</Text>
        </TouchableOpacity>
      </View>
      <View style={[s.fieldCard, s.flex1]}>
        <Text style={s.label}>End Time</Text>
        <TouchableOpacity style={s.input} onPress={() => setActivePicker('end')}>
          <Text style={{ color: colors.foreground, fontSize: typography.size.sm }}>{displayTime12(form.endTime)}</Text>
        </TouchableOpacity>
      </View>

      {/* Miles */}
      <View style={s.fieldCard}>
        <Text style={s.label}>Miles Driven</Text>
        <TextInput style={s.input} value={form.miles} onChangeText={(v) => upd('miles', v)}
          keyboardType="decimal-pad" placeholderTextColor={colors.mutedForeground} />
      </View>

      {/* Base pay / Tips */}
      <View style={s.row2}>
        <View style={[s.fieldCard, s.flex1]}>
          <Text style={s.label}>Base Pay</Text>
          <TextInput style={s.input} value={form.basePay} onChangeText={(v) => upd('basePay', v)}
            keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.mutedForeground} />
        </View>
        <View style={[s.fieldCard, s.flex1]}>
          <Text style={s.label}>Tips</Text>
          <TextInput style={s.input} value={form.tips} onChangeText={(v) => upd('tips', v)}
            keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.mutedForeground} />
        </View>
      </View>

      {/* Extra pay */}
      <View style={s.fieldCard}>
        <Text style={s.label}>Extra Delivery Pay</Text>
        <TextInput style={s.input} value={form.extraPay} onChangeText={(v) => upd('extraPay', v)}
          keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.mutedForeground} />
      </View>

      {/* Offers / Deliveries */}
      <View style={s.row2}>
        <View style={[s.fieldCard, s.flex1]}>
          <Text style={s.label}>Offers</Text>
          <TextInput style={s.input} value={form.offers} onChangeText={(v) => upd('offers', v)}
            keyboardType="number-pad" placeholder="0" placeholderTextColor={colors.mutedForeground} />
        </View>
        <View style={[s.fieldCard, s.flex1]}>
          <Text style={s.label}>Deliveries</Text>
          <TextInput style={s.input} value={form.deliveries} onChangeText={(v) => upd('deliveries', v)}
            keyboardType="number-pad" placeholder="0" placeholderTextColor={colors.mutedForeground} />
        </View>
      </View>

      {/* Gas price / Vehicle */}
      <View style={s.row2}>
        <View style={[s.fieldCard, s.flex1]}>
          <Text style={s.label}>Gas Price</Text>
          <TextInput style={s.input} value={form.gasPrice} onChangeText={(v) => upd('gasPrice', v)}
            keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.mutedForeground} />
        </View>
        <View style={[s.fieldCard, s.flex1]}>
          <Text style={s.label}>Vehicle</Text>
          <TouchableOpacity onPress={() => setShowVehiclePicker(true)}>
            <Text style={[s.input, { paddingVertical: 10 }, !form.vehicleId && { color: colors.mutedForeground }]}>
              {selectedVehicle ? selectedVehicle.name : 'Select...'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={s.saveBtn} onPress={handleSave}>
        <Text style={s.saveBtnText}>Save Session</Text>
      </TouchableOpacity>

      <TouchableOpacity style={s.cancelBtn}
        onPress={() => { clearPending(); navigation.navigate('SessionHistory'); }}>
        <Text style={s.cancelBtnText}>Cancel</Text>
      </TouchableOpacity>

      {/* Vehicle picker bottom sheet */}
      <Modal visible={showVehiclePicker} transparent animationType="slide">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowVehiclePicker(false)}>
          <View style={s.modalSheet}>
            <Text style={s.modalTitle}>Select Vehicle</Text>
            {vehicles.length === 0 ? (
              <Text style={s.modalEmpty}>No vehicles — add one in Profile</Text>
            ) : (
              vehicles.map((v) => (
                <TouchableOpacity
                  key={v.id}
                  style={[s.modalOption, form.vehicleId === v.id && { backgroundColor: colors.primary }]}
                  onPress={() => { setForm((f) => ({ ...f, vehicleId: v.id })); setShowVehiclePicker(false); }}
                >
                  <Text style={s.modalOptionName}>{v.name}</Text>
                  <Text style={s.modalOptionMpg}>{v.mpg} MPG</Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        </TouchableOpacity>
      </Modal>
      
      <WheelPicker
        visible={activePicker === 'date'}
        title="Date"
        columns={[
          {
            items: months,
            selectedIndex: parseDate(form.date).mIndex,
            onSelect: (i) => upd('date', buildDate(i, parseDate(form.date).dIndex, parseDate(form.date).yIndex)),
          },
          {
            items: days(parseDate(form.date).mIndex, parseInt(years[parseDate(form.date).yIndex])),
            selectedIndex: parseDate(form.date).dIndex,
            onSelect: (i) => upd('date', buildDate(parseDate(form.date).mIndex, i, parseDate(form.date).yIndex)),
          },
          {
            items: years,
            selectedIndex: parseDate(form.date).yIndex,
            onSelect: (i) => upd('date', buildDate(parseDate(form.date).mIndex, parseDate(form.date).dIndex, i)),
          },
        ]}
        onDone={() => setActivePicker(null)}
      />

      <WheelPicker
        visible={activePicker === 'start'}
        title="Start Time"
        columns={[
          { items: hours12, selectedIndex: parseTime12(form.startTime).hIndex,
            onSelect: (i) => upd('startTime', buildTime24(i, parseTime12(form.startTime).mIndex, parseTime12(form.startTime).periodIndex)) },
          { items: minutes, selectedIndex: parseTime12(form.startTime).mIndex,
            onSelect: (i) => upd('startTime', buildTime24(parseTime12(form.startTime).hIndex, i, parseTime12(form.startTime).periodIndex)) },
          { items: periods, selectedIndex: parseTime12(form.startTime).periodIndex,
            onSelect: (i) => upd('startTime', buildTime24(parseTime12(form.startTime).hIndex, parseTime12(form.startTime).mIndex, i)) },
        ]}
        onDone={() => setActivePicker(null)}
      />

      <WheelPicker
        visible={activePicker === 'end'}
        title="End Time"
        columns={[
          { items: hours12, selectedIndex: parseTime12(form.endTime).hIndex,
            onSelect: (i) => upd('endTime', buildTime24(i, parseTime12(form.endTime).mIndex, parseTime12(form.endTime).periodIndex)) },
          { items: minutes, selectedIndex: parseTime12(form.endTime).mIndex,
            onSelect: (i) => upd('endTime', buildTime24(parseTime12(form.endTime).hIndex, i, parseTime12(form.endTime).periodIndex)) },
          { items: periods, selectedIndex: parseTime12(form.endTime).periodIndex,
            onSelect: (i) => upd('endTime', buildTime24(parseTime12(form.endTime).hIndex, parseTime12(form.endTime).mIndex, i)) },
        ]}
        onDone={() => setActivePicker(null)}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing['2xl'] },
  row2: { flexDirection: 'row', gap: spacing.sm },
  flex1: { flex: 1 },
  fieldCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm },
  label: { fontSize: typography.size.xs, color: colors.mutedForeground, marginBottom: 6 },
  input: {
    backgroundColor: colors.inputBackground, color: colors.foreground,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.sm, paddingVertical: 8, fontSize: typography.size.sm,
  },
  saveBtn: {
    backgroundColor: colors.primary, borderRadius: radius.lg,
    paddingVertical: spacing.md, alignItems: 'center', marginTop: spacing.sm,
  },
  saveBtnText: {
    color: colors.primaryForeground, fontWeight: typography.weight.semibold,
    fontSize: typography.size.base,
  },
  cancelBtn: {
    backgroundColor: colors.surface, borderRadius: radius.lg,
    paddingVertical: spacing.sm, alignItems: 'center',
  },
  cancelBtnText: { color: colors.mutedForeground, fontSize: typography.size.sm },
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
  modalEmpty: { color: colors.mutedForeground, fontSize: typography.size.sm },
  modalOption: {
    backgroundColor: colors.inputBackground, borderRadius: radius.md, padding: spacing.md,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  modalOptionName: { color: colors.foreground, fontSize: typography.size.sm },
  modalOptionMpg: { color: colors.mutedForeground, fontSize: typography.size.xs },
});
