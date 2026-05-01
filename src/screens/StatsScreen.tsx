import React, { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Modal,
} from 'react-native';
import { Pencil, Settings, SlidersHorizontal, X } from 'lucide-react-native';
import { useSessionStore } from '../store/sessionStore';
import { useSettingsStore } from '../store/settingsStore';
import { colors, typography, spacing, radius } from '../theme';
import type { SessionLog } from '../types/session';
import StatCard, { TOOLTIPS } from '../components/StatCard';
import ToggleRow from '../components/ToggleRow';
import WheelPicker from '../components/WheelPicker';
import {
  MONTHS, daysForMonth, parseDate, buildDate,
} from '../utils/time';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIMES = ['Morning', 'Afternoon', 'Evening', 'Night'];

// Linearly interpolates between two hex colors by t (0–1). Used to produce
// smooth color transitions across the heatmap's performance bands.
function lerp(c1: string, c2: string, t: number): string {
  const p = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  const r = Math.round(p(c1, 1) + (p(c2, 1) - p(c1, 1)) * t);
  const g = Math.round(p(c1, 3) + (p(c2, 3) - p(c1, 3)) * t);
  const b = Math.round(p(c1, 5) + (p(c2, 5) - p(c1, 5)) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

// Maps an average net hourly rate to a heatmap fill color relative to the
// user's hourly goal. The color bands are:
//   < 50% of goal  → deep red
//   50–75%         → red → amber
//   75–90%         → amber → yellow
//   90–110%        → yellow → muted green (at-goal band)
//   110–150%       → muted → bright green
//   > 150%         → brightest green
function heatColor(value: number, goal: number): string {
  if (value === 0) return colors.surface;
  const r = value / goal;
  if (r < 0.5) return '#a32d2d';
  if (r < 0.75) return lerp('#a32d2d', '#d97706', (r - 0.5) / 0.25);
  if (r < 0.9) return lerp('#d97706', '#eab308', (r - 0.75) / 0.15);
  if (r < 1.1) return lerp('#eab308', '#8ba668', (r - 0.9) / 0.2);
  if (r < 1.5) return lerp('#8ba668', '#639922', (r - 1.1) / 0.4);
  return '#4a7a1a';
}

// Returns a text color that stays legible over the heatmap fill. Mid-range
// fills (amber/yellow) use near-black; high and low extremes use white.
function heatText(value: number, goal: number): string {
  if (value === 0) return colors.mutedForeground;
  const r = value / goal;
  return r >= 0.75 && r < 1.3 ? '#111111' : '#ffffff';
}

export default function StatsScreen() {
  const { sessions, vehicles, load: loadSessions } = useSessionStore();
  const {
    hourlyGoal, dateFilter, customRange, statVisibility,
    load: loadSettings, setHourlyGoal, setDateFilter, setCustomRange, toggleStatVisibility,
  } = useSettingsStore();

  const [showSettings, setShowSettings] = useState(false);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [tempGoal, setTempGoal] = useState(hourlyGoal);
  const [tempCustom, setTempCustom] = useState(customRange);
  const [tooltip, setTooltip] = useState<{ title: string; body: string } | null>(null);
  const [activeCustomPicker, setActiveCustomPicker] = useState<'start' | 'end' | null>(null);

  const years = Array.from({ length: 5 }, (_, i) => String(new Date().getFullYear() - i));
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => { loadSessions(); loadSettings(); }, []);

  const filtered = sessions.filter((s) => {
    const d = new Date(s.date + 'T00:00:00');
    const now = new Date();
    if (dateFilter === 'today') return d.toDateString() === now.toDateString();
    if (dateFilter === 'week') { const w = new Date(now); w.setDate(now.getDate() - 7); return d >= w; }
    if (dateFilter === 'month') { const m = new Date(now); m.setMonth(now.getMonth() - 1); return d >= m; }
    if (dateFilter === 'custom' && customRange.start && customRange.end) {
      const end = new Date(customRange.end + 'T00:00:00'); end.setHours(23, 59, 59, 999);
      return d >= new Date(customRange.start + 'T00:00:00') && d <= end;
    }
    return true;
  });

  const gasCostFor = (s: SessionLog) => {
    const v = vehicles.find((x) => x.id === s.vehicleId);
    const mpg = v?.mpg || 0;
    return s.gasPrice > 0 && mpg > 0 ? (s.miles / mpg) * s.gasPrice : 0;
  };

  const totalEarnings = filtered.reduce((n, s) => n + s.basePay + s.tips + s.extraPay, 0);
  const totalGas = filtered.reduce((n, s) => n + gasCostFor(s), 0);
  const profit = totalEarnings - totalGas;
  const totalMiles = filtered.reduce((n, s) => n + s.miles, 0);
  const totalDeliveries = filtered.reduce((n, s) => n + s.deliveries, 0);
  const totalOffers = filtered.reduce((n, s) => n + s.offers, 0);
  const totalHours = filtered.reduce((n, s) => n + (s.endTime - s.startTime) / 3_600_000, 0);
  const avgHourlyGross = totalHours > 0 ? totalEarnings / totalHours : 0;
  const avgHourlyProfit = totalHours > 0 ? profit / totalHours : 0;
  const mileageDeduction = totalMiles * 0.725;
  const avgNetPerMile = totalMiles > 0 ? profit / totalMiles : 0;
  const avgPerDelivery = totalDeliveries > 0 ? totalEarnings / totalDeliveries : 0;

  // Heatmap: bucket each session into a day-of-week + time-of-day slot, then
  // average the net hourly rate across all sessions in that slot. Slots with no
  // sessions are left at 0 and rendered as empty cells.
  const heatmap: Record<string, Record<string, number>> = {};
  DAYS.forEach((d) => { heatmap[d] = {}; TIMES.forEach((t) => { heatmap[d][t] = 0; }); });
  filtered.forEach((s) => {
    const day = DAYS[new Date(s.startTime).getDay()];
    const h = new Date(s.startTime).getHours();
    const slot = h >= 6 && h < 12 ? 'Morning' : h >= 12 && h < 17 ? 'Afternoon' : h >= 17 && h < 21 ? 'Evening' : 'Night';
    const hrs = (s.endTime - s.startTime) / 3_600_000;
    const net = (s.basePay + s.tips + s.extraPay) - gasCostFor(s);
    const rate = hrs > 0 ? net / hrs : 0;
    heatmap[day][slot] = heatmap[day][slot] === 0 ? rate : (heatmap[day][slot] + rate) / 2;
  });

  const goal = parseFloat(hourlyGoal) || 10;

  const dateLabel = () => {
    if (dateFilter === 'today') return 'Today';
    if (dateFilter === 'week') return 'Last 7 Days';
    if (dateFilter === 'month') return 'Last 30 Days';
    if (dateFilter === 'custom' && customRange.start && customRange.end)
      return `${customRange.start} – ${customRange.end}`;
    return 'All Time';
  };

  const formatDate = (iso: string) =>
    new Date(iso + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    // Closing the date filter modal before opening a wheel picker avoids iOS
    // layout issues caused by two modals being visible at the same time.
    const openCustomPicker = (which: 'start' | 'end') => {
    setShowDateFilter(false);
    setActiveCustomPicker(which);
  };

  // Always reopen the date filter after the wheel picker closes. onDismiss is
  // iOS-only and unreliable, so this is handled explicitly in onDone instead.
  const handleCustomPickerDone = () => {
    setActiveCustomPicker(null);
    setShowDateFilter(true); // always reopen — don't rely on onDismiss (iOS-only)
  };

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content}>
      {/* Header row */}
      <View style={s.headerRow}>
        <TouchableOpacity style={s.filterBtn} onPress={() => setShowDateFilter(true)}>
          <SlidersHorizontal size={16} color={colors.mutedForeground} />
          <Text style={s.filterBtnText}>{dateLabel()}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.iconBtn} onPress={() => setShowSettings(true)}>
          <Settings size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      {/* Stat cards */}
      <View style={s.grid}>
        {statVisibility.grossEarnings && <StatCard tooltipKey="grossEarnings" label="Gross Earnings" value={`$${totalEarnings.toFixed(2)}`} color={colors.primary} onTooltip={setTooltip} />}
        {statVisibility.profit && <StatCard tooltipKey="profit" label="Profit" value={`$${profit.toFixed(2)}`} color="#eab308" onTooltip={setTooltip} />}
        {statVisibility.fuelCost && <StatCard tooltipKey="fuelCost" label="Fuel Cost" value={`$${totalGas.toFixed(2)}`} color={colors.destructive} onTooltip={setTooltip} />}
        {statVisibility.totalDeliveries && <StatCard tooltipKey="totalDeliveries" label="Total Deliveries" value={totalDeliveries.toString()} onTooltip={setTooltip} />}
        {statVisibility.avgHourlyGross && <StatCard tooltipKey="avgHourlyGross" label="Avg Hourly Gross" value={`$${avgHourlyGross.toFixed(2)}`} color={colors.primary} onTooltip={setTooltip} />}
        {statVisibility.avgHourlyProfit && <StatCard tooltipKey="avgHourlyProfit" label="Avg Hourly Profit" value={`$${avgHourlyProfit.toFixed(2)}`} color="#eab308" onTooltip={setTooltip} />}
        {statVisibility.totalMiles && <StatCard tooltipKey="totalMiles" label="Total Miles" value={totalMiles.toFixed(2)} onTooltip={setTooltip} />}
        {statVisibility.mileageDeduction && <StatCard tooltipKey="mileageDeduction" label="Mileage Deduction" value={`$${mileageDeduction.toFixed(2)}`} onTooltip={setTooltip} />}
        {statVisibility.totalOffers && <StatCard tooltipKey="totalOffers" label="Total Offers" value={totalOffers.toString()} onTooltip={setTooltip} />}
        {statVisibility.avgNetEarningsPerMile && <StatCard tooltipKey="avgNetEarningsPerMile" label="Avg Net / Mile" value={`$${avgNetPerMile.toFixed(2)}`} color={colors.primary} onTooltip={setTooltip} />}
        {statVisibility.avgEarningsPerDelivery && <StatCard tooltipKey="avgEarningsPerDelivery" label="Avg / Delivery" value={`$${avgPerDelivery.toFixed(2)}`} color={colors.primary} onTooltip={setTooltip} />}
        {statVisibility.totalSessions && <StatCard tooltipKey="totalSessions" label="Total Sessions" value={filtered.length.toString()} onTooltip={setTooltip} />}
      </View>

      {/* Heatmap */}
      <View style={s.heatmapCard}>
        <View style={s.heatmapHeader}>
          <Text style={s.heatmapTitle}>Hourly Rate Heatmap</Text>
          {editingGoal ? (
            <View style={s.goalEditRow}>
              <TextInput
                style={s.goalInput} value={tempGoal} onChangeText={setTempGoal}
                keyboardType="decimal-pad" autoFocus
              />
              <TouchableOpacity style={[s.goalBtn, { backgroundColor: colors.primary }]}
                onPress={() => { setHourlyGoal(tempGoal); setEditingGoal(false); }}>
                <Text style={s.goalBtnText}>✓</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.goalBtn, { backgroundColor: colors.muted }]}
                onPress={() => { setTempGoal(hourlyGoal); setEditingGoal(false); }}>
                <Text style={[s.goalBtnText, { color: colors.mutedForeground }]}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={s.goalChip} onPress={() => setEditingGoal(true)}>
              <Text style={s.goalChipText}>Goal: ${hourlyGoal}/hr</Text>
              <Pencil size={12} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        {/* Column headers */}
        <View style={s.hmRow}>
          <View style={s.hmDayCell} />
          {TIMES.map((t) => <Text key={t} style={s.hmColHeader}>{t.slice(0, 3)}</Text>)}
        </View>

        {/* Grid */}
        {DAYS.map((day) => (
          <View key={day} style={s.hmRow}>
            <Text style={s.hmDayCell}>{day}</Text>
            {TIMES.map((time) => {
              const val = heatmap[day][time];
              return (
                <View key={time} style={[s.hmCell, { backgroundColor: heatColor(val, goal) }]}>
                  {val !== 0 && (
                    <Text style={[s.hmCellText, { color: heatText(val, goal) }]}>
                      {val < 0 ? `-$${Math.abs(val).toFixed(0)}` : `$${val.toFixed(0)}`}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        ))}

        {/* Legend */}
        <View style={s.legendRow}>
          <Text style={s.legendLabel}>Below Goal</Text>
          {['#a32d2d', '#d97706', '#eab308', '#8ba668', '#639922', '#4a7a1a'].map((c) => (
            <View key={c} style={[s.legendSwatch, { backgroundColor: c }]} />
          ))}
          <Text style={s.legendLabel}>Above Goal</Text>
        </View>
      </View>

      {/* Tooltip modal */}
      <Modal visible={!!tooltip} transparent animationType="fade">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setTooltip(null)}>
          <View style={s.tooltipCard} onStartShouldSetResponder={() => true}>
            <View style={s.tooltipHeader}>
              <Text style={s.tooltipTitle}>{tooltip?.title}</Text>
              <TouchableOpacity onPress={() => setTooltip(null)}>
                <X size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <Text style={s.tooltipBody}>{tooltip?.body}</Text>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Settings modal */}
      <Modal visible={showSettings} transparent animationType="fade">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowSettings(false)}>
          <View style={s.modalCard} onStartShouldSetResponder={() => true}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Visible Stats</Text>
              <TouchableOpacity onPress={() => setShowSettings(false)}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView>
              <ToggleRow label="Gross Earnings" value={statVisibility.grossEarnings} onToggle={() => toggleStatVisibility('grossEarnings')} />
              <ToggleRow label="Profit" value={statVisibility.profit} onToggle={() => toggleStatVisibility('profit')} />
              <ToggleRow label="Fuel Cost" value={statVisibility.fuelCost} onToggle={() => toggleStatVisibility('fuelCost')} />
              <ToggleRow label="Total Deliveries" value={statVisibility.totalDeliveries} onToggle={() => toggleStatVisibility('totalDeliveries')} />
              <ToggleRow label="Avg Hourly Gross" value={statVisibility.avgHourlyGross} onToggle={() => toggleStatVisibility('avgHourlyGross')} />
              <ToggleRow label="Avg Hourly Profit" value={statVisibility.avgHourlyProfit} onToggle={() => toggleStatVisibility('avgHourlyProfit')} />
              <ToggleRow label="Total Miles" value={statVisibility.totalMiles} onToggle={() => toggleStatVisibility('totalMiles')} />
              <ToggleRow label="Mileage Deduction" value={statVisibility.mileageDeduction} onToggle={() => toggleStatVisibility('mileageDeduction')} />
              <ToggleRow label="Total Offers" value={statVisibility.totalOffers} onToggle={() => toggleStatVisibility('totalOffers')} />
              <ToggleRow label="Avg Net / Mile" value={statVisibility.avgNetEarningsPerMile} onToggle={() => toggleStatVisibility('avgNetEarningsPerMile')} />
              <ToggleRow label="Avg / Delivery" value={statVisibility.avgEarningsPerDelivery} onToggle={() => toggleStatVisibility('avgEarningsPerDelivery')} />
              <ToggleRow label="Total Sessions" value={statVisibility.totalSessions} onToggle={() => toggleStatVisibility('totalSessions')} />
            </ScrollView>
            <TouchableOpacity style={s.doneBtn} onPress={() => setShowSettings(false)}>
              <Text style={s.doneBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Date filter modal */}
      <Modal visible={showDateFilter} transparent animationType="fade">
        <TouchableOpacity style={s.modalOverlay} activeOpacity={1} onPress={() => setShowDateFilter(false)}>
          <View style={s.modalCard} onStartShouldSetResponder={() => true}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>Filter by Date</Text>
              <TouchableOpacity onPress={() => setShowDateFilter(false)}>
                <Text style={s.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            {(['all', 'today', 'week', 'month'] as const).map((f) => (
              <TouchableOpacity
                key={f}
                style={[s.dateOption, dateFilter === f && { backgroundColor: colors.primary }]}
                onPress={() => { setDateFilter(f); setShowDateFilter(false); }}
              >
                <Text style={[s.dateOptionText, dateFilter === f && { color: colors.foreground }]}>
                  {{ all: 'All Time', today: 'Today', week: 'Last 7 Days', month: 'Last 30 Days' }[f]}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[s.dateOption, dateFilter === 'custom' && { backgroundColor: colors.primary }]}
              onPress={() => setDateFilter('custom')}
            >
              <Text style={[s.dateOptionText, dateFilter === 'custom' && { color: colors.foreground }]}>
                Custom Range
              </Text>
            </TouchableOpacity>
            {dateFilter === 'custom' && (
              <View style={s.customBox}>
                <Text style={s.customLabel}>Start Date</Text>
                <TouchableOpacity style={s.customDateBtn} onPress={() => openCustomPicker('start')}>
                  <Text style={{ color: tempCustom.start ? colors.foreground : colors.mutedForeground, fontSize: typography.size.sm }}>
                    {tempCustom.start ? formatDate(tempCustom.start) : 'Select start date'}
                  </Text>
                </TouchableOpacity>
                <Text style={s.customLabel}>End Date</Text>
                <TouchableOpacity style={s.customDateBtn} onPress={() => openCustomPicker('end')}>
                  <Text style={{ color: tempCustom.end ? colors.foreground : colors.mutedForeground, fontSize: typography.size.sm }}>
                    {tempCustom.end ? formatDate(tempCustom.end) : 'Select end date'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[s.doneBtn, (!tempCustom.start || !tempCustom.end) && { opacity: 0.5 }]}
                  onPress={() => { setCustomRange(tempCustom); setShowDateFilter(false); }}
                  disabled={!tempCustom.start || !tempCustom.end}
                >
                  <Text style={s.doneBtnText}>Apply Range</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Custom range date pickers */}
      <WheelPicker
        visible={activeCustomPicker === 'start'}
        title="Start Date"
        columns={[
          {
            items: MONTHS,
            selectedIndex: parseDate(tempCustom.start || today, years).mIndex,
            onSelect: (i) => setTempCustom((c) => {
              const newStart = buildDate(i, parseDate(c.start || today, years).dIndex, parseDate(c.start || today, years).yIndex, years);
              return { start: newStart, end: c.end && newStart > c.end ? newStart : c.end };
            }),
          },
          {
            items: daysForMonth(parseDate(tempCustom.start || today, years).mIndex, parseInt(years[parseDate(tempCustom.start || today, years).yIndex])),
            selectedIndex: parseDate(tempCustom.start || today, years).dIndex,
            onSelect: (i) => setTempCustom((c) => {
              const newStart = buildDate(parseDate(c.start || today, years).mIndex, i, parseDate(c.start || today, years).yIndex, years);
              return { start: newStart, end: c.end && newStart > c.end ? newStart : c.end };
            }),
          },
          {
            items: years,
            selectedIndex: parseDate(tempCustom.start || today, years).yIndex,
            onSelect: (i) => setTempCustom((c) => {
              const newStart = buildDate(parseDate(c.start || today, years).mIndex, parseDate(c.start || today, years).dIndex, i, years);
              return { start: newStart, end: c.end && newStart > c.end ? newStart : c.end };
            }),
          },
        ]}
        onDone={handleCustomPickerDone}
      />

      <WheelPicker
        visible={activeCustomPicker === 'end'}
        title="End Date"
        columns={[
          {
            items: MONTHS,
            selectedIndex: parseDate(tempCustom.end || today, years).mIndex,
            onSelect: (i) => setTempCustom((c) => {
              const newEnd = buildDate(i, parseDate(c.end || today, years).dIndex, parseDate(c.end || today, years).yIndex, years);
              return { start: c.start && newEnd < c.start ? newEnd : c.start, end: newEnd };
            }),
          },
          {
            items: daysForMonth(parseDate(tempCustom.end || today, years).mIndex, parseInt(years[parseDate(tempCustom.end || today, years).yIndex])),
            selectedIndex: parseDate(tempCustom.end || today, years).dIndex,
            onSelect: (i) => setTempCustom((c) => {
              const newEnd = buildDate(parseDate(c.end || today, years).mIndex, i, parseDate(c.end || today, years).yIndex, years);
              return { start: c.start && newEnd < c.start ? newEnd : c.start, end: newEnd };
            }),
          },
          {
            items: years,
            selectedIndex: parseDate(tempCustom.end || today, years).yIndex,
            onSelect: (i) => setTempCustom((c) => {
              const newEnd = buildDate(parseDate(c.end || today, years).mIndex, parseDate(c.end || today, years).dIndex, i, years);
              return { start: c.start && newEnd < c.start ? newEnd : c.start, end: newEnd };
            }),
          },
        ]}
        onDone={handleCustomPickerDone}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['2xl'] },
  headerRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  filterBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    backgroundColor: colors.surface, borderRadius: radius.md,
    paddingHorizontal: spacing.sm, paddingVertical: 8,
  },
  filterBtnText: { color: colors.mutedForeground, fontSize: typography.size.sm },
  iconBtn: { backgroundColor: colors.surface, borderRadius: radius.md, padding: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  heatmapCard: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: 6 },
  heatmapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  heatmapTitle: { color: colors.foreground, fontSize: typography.size.base, fontWeight: typography.weight.medium },
  goalChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.muted, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: 4,
  },
  goalChipText: { fontSize: typography.size.xs, color: colors.mutedForeground },
  goalEditRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  goalInput: {
    backgroundColor: colors.background, color: colors.foreground,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: spacing.xs, paddingVertical: 2, fontSize: typography.size.xs, width: 60,
  },
  goalBtn: { borderRadius: radius.sm, paddingHorizontal: 6, paddingVertical: 4 },
  goalBtnText: { fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.primaryForeground },
  hmRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  hmDayCell: { width: 30, fontSize: typography.size.xs, color: colors.mutedForeground },
  hmColHeader: { flex: 1, textAlign: 'center', fontSize: 9, color: colors.mutedForeground },
  hmCell: { flex: 1, height: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  hmCellText: { fontSize: 9, fontWeight: typography.weight.medium },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.xs },
  legendLabel: { fontSize: 9, color: colors.mutedForeground },
  legendSwatch: { width: 16, height: 10, borderRadius: 2 },
  tooltipCard: {
    backgroundColor: colors.surface, borderRadius: radius.xl,
    padding: spacing.lg, width: '85%', gap: spacing.sm,
  },
  tooltipHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tooltipTitle: { color: colors.foreground, fontSize: typography.size.base, fontWeight: typography.weight.semibold, flex: 1 },
  tooltipBody: { color: colors.mutedForeground, fontSize: typography.size.sm, lineHeight: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  modalCard: {
    backgroundColor: colors.surface, borderRadius: radius.xl,
    padding: spacing.lg, width: '88%', maxHeight: '80%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { color: colors.foreground, fontSize: typography.size.lg, fontWeight: typography.weight.semibold },
  modalClose: { color: colors.mutedForeground, fontSize: typography.size.lg },
  doneBtn: {
    backgroundColor: colors.primary, borderRadius: radius.md,
    paddingVertical: spacing.sm, alignItems: 'center', marginTop: spacing.md,
  },
  doneBtnText: { color: colors.primaryForeground, fontWeight: typography.weight.semibold },
  dateOption: {
    backgroundColor: colors.inputBackground, borderRadius: radius.md,
    padding: spacing.md, marginBottom: 6,
  },
  dateOptionText: { color: colors.mutedForeground, fontSize: typography.size.sm },
  customBox: { backgroundColor: colors.inputBackground, borderRadius: radius.md, padding: spacing.sm, gap: spacing.xs },
  customLabel: { fontSize: typography.size.xs, color: colors.mutedForeground },
  customDateBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm,
    paddingHorizontal: spacing.sm, paddingVertical: 10,
  },
});