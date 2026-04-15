/**
 * One-time migration script: NocoDB → Supabase
 * Run from the repo root: node scripts/migrate-from-nocodb.mjs
 *
 * Requires EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config();

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

// Raw NocoDB records — times stored as "1999-01-01 HH:MM:SS-06:00"
const nocoRecords = [
  { id: 3,  date: '2026-03-24', startTime: '1999-01-01 11:30:00-06:00', endTime: '1999-01-01 12:46:00-06:00', miles: 6,     basePay: 2.65,  tips: 3,     extraPay: 12.55, offers: 1,  deliveries: 1,  gasPrice: 3.85 },
  { id: 4,  date: '2026-03-24', startTime: '1999-01-01 12:47:00-06:00', endTime: '1999-01-01 14:34:00-06:00', miles: 25,    basePay: 10.85, tips: 11.25, extraPay: 0,     offers: 3,  deliveries: 4,  gasPrice: 3.85 },
  { id: 1,  date: '2026-03-27', startTime: '1999-01-01 11:43:00-06:00', endTime: '1999-01-01 12:33:00-06:00', miles: 14.97, basePay: 6.3,   tips: 6.5,   extraPay: 0,     offers: 1,  deliveries: 2,  gasPrice: 3.85 },
  { id: 2,  date: '2026-03-29', startTime: '1999-01-01 13:07:00-06:00', endTime: '1999-01-01 14:32:00-06:00', miles: 33.03, basePay: 2.7,   tips: 2.5,   extraPay: 0,     offers: 1,  deliveries: 1,  gasPrice: 3.85 },
  { id: 5,  date: '2026-04-01', startTime: '1999-01-01 19:10:00-06:00', endTime: '1999-01-01 22:25:00-06:00', miles: 62.73, basePay: 28.35, tips: 44.5,  extraPay: 0,     offers: 8,  deliveries: 11, gasPrice: 3.85 },
  { id: 6,  date: '2026-04-05', startTime: '1999-01-01 22:20:00-06:00', endTime: '1999-01-01 23:04:00-06:00', miles: 7.84,  basePay: 3.1,   tips: 6,     extraPay: 0,     offers: 1,  deliveries: 2,  gasPrice: 3.85 },
  { id: 7,  date: '2026-04-08', startTime: '1999-01-01 16:56:00-06:00', endTime: '1999-01-01 18:01:00-06:00', miles: 14.66, basePay: 7,     tips: 6.5,   extraPay: 0,     offers: 2,  deliveries: 3,  gasPrice: 3.85 },
  { id: 8,  date: '2026-04-09', startTime: '1999-01-01 12:12:00-06:00', endTime: '1999-01-01 13:25:00-06:00', miles: 19.48, basePay: 4.3,   tips: 5.25,  extraPay: 0,     offers: 1,  deliveries: 1,  gasPrice: 3.52 },
  { id: 9,  date: '2026-04-09', startTime: '1999-01-01 18:33:00-06:00', endTime: '1999-01-01 19:29:00-06:00', miles: 9.5,   basePay: 10.05, tips: 5.71,  extraPay: 0,     offers: 3,  deliveries: 3,  gasPrice: 3.52 },
  { id: 10, date: '2026-04-12', startTime: '1999-01-01 00:09:00-06:00', endTime: '1999-01-01 01:35:00-06:00', miles: 10.82, basePay: 16.35, tips: 6.5,   extraPay: 0,     offers: 3,  deliveries: 4,  gasPrice: 3.52 },
];

// Extract HH:MM:SS from the NocoDB fake-date time string and combine with real date
function toTimestamp(date, nocoTime) {
  const timePart = nocoTime.slice(11, 19); // "HH:MM:SS"
  const offset = nocoTime.slice(19);       // "-06:00"
  return new Date(`${date}T${timePart}${offset}`).getTime();
}

async function migrate() {
  console.log(`Migrating ${nocoRecords.length} sessions to Supabase...`);

  const rows = nocoRecords.map((r) => ({
    id: `nocodb-${r.id}`,
    date: r.date,
    start_time: toTimestamp(r.date, r.startTime),
    end_time: toTimestamp(r.date, r.endTime),
    miles: r.miles,
    base_pay: r.basePay,
    tips: r.tips,
    extra_pay: r.extraPay,
    offers: r.offers,
    deliveries: r.deliveries,
    gas_price: r.gasPrice,
    vehicle_id: null, // link to a vehicle in the app after migration
  }));

  const { data, error } = await supabase.from('sessions').insert(rows).select();

  if (error) {
    console.error('Migration failed:', error.message);
    process.exit(1);
  }

  console.log(`✅ Migrated ${data.length} sessions successfully.`);
  console.log('Note: sessions have no vehicle linked — open the app, add your vehicle, then edit each session to assign it.');
}

migrate();
