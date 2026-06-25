import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Info } from 'lucide-react-native';
import { colors, typography, spacing, radius } from '../theme';

// Tooltip copy lives here rather than in StatsScreen so it stays co-located
// with the component that renders it, and can be updated in one place if
// stat names or calculation methods change.
export const TOOLTIPS: Record<string, { title: string; body: string }> = {
  grossEarnings: {
    title: 'Gross Earnings',
    body: 'Total of base pay + tips + extra delivery pay across all sessions in the selected period. Does not account for fuel or other costs.',
  },
  profit: {
    title: 'Profit',
    body: 'Gross earnings minus estimated fuel cost. Fuel cost per session is calculated as (miles ÷ vehicle MPG) × gas price.',
  },
  fuelCost: {
    title: 'Fuel Cost',
    body: 'Estimated fuel spent across sessions, calculated as (miles ÷ vehicle MPG) × gas price. Requires a vehicle with MPG and a gas price to be set on each session.',
  },
  totalDeliveries: {
    title: 'Total Deliveries',
    body: 'Sum of all completed deliveries across sessions in the selected period.',
  },
  avgHourlyGross: {
    title: 'Avg Hourly Gross',
    body: 'Total gross earnings divided by total dash time in hours. This is a weighted average — longer sessions have proportionally more influence than short ones.',
  },
  avgHourlyProfit: {
    title: 'Avg Hourly Profit',
    body: 'Total profit (gross minus fuel cost) divided by total dash time in hours. A weighted average across all sessions.',
  },
  totalMiles: {
    title: 'Total Miles',
    body: 'Sum of all miles driven across sessions in the selected period.',
  },
  mileageDeduction: {
    title: 'Mileage Deduction',
    body: 'Total miles × the IRS standard mileage rate of $0.725/mile. This is the amount you may be able to deduct from taxable self-employment income. Consult a tax professional for your situation.',
  },
  totalOffers: {
    title: 'Total Offers',
    body: 'Sum of all delivery offers received across sessions. Compare with Total Deliveries to see your acceptance rate.',
  },
  avgNetEarningsPerMile: {
    title: 'Avg Net / Mile',
    body: "Total profit divided by total miles driven. Shows how efficiently you're converting miles into earnings after accounting for fuel cost.",
  },
  avgEarningsPerDelivery: {
    title: 'Avg / Delivery',
    body: 'Total gross earnings divided by total deliveries completed. Shows your average payout per delivery across all sessions.',
  },
  totalSessions: {
    title: 'Total Sessions',
    body: 'Number of dash sessions logged in the selected period.',
  },
};

type Props = {
  label: string;
  value: string;
  tooltipKey: keyof typeof TOOLTIPS;
  // Callback receives the full tooltip object rather than just the key so
  // the parent owns the modal state and a single modal instance can serve
  // all stat cards, rather than each card managing its own modal.
  onTooltip: (tooltip: { title: string; body: string }) => void;
  color?: string;
};

export default function StatCard({ label, value, tooltipKey, onTooltip, color }: Props) {
  return (
    <View style={s.card}>
      <View style={s.header}>
        <Text style={s.label}>{label}</Text>
        <TouchableOpacity
          onPress={() => onTooltip(TOOLTIPS[tooltipKey])}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Info size={13} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>
      <Text style={[s.value, color ? { color } : {}]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.sm, width: '47%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: typography.size.xs, color: colors.mutedForeground, flex: 1 },
  value: { fontSize: typography.size.xl, color: colors.foreground, fontWeight: typography.weight.semibold },
});