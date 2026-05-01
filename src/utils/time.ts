// All date/time utilities exist because React Native has no built-in date/time
// picker that works reliably cross-platform. The WheelPicker component takes
// arrays of string items and selected indices, so every date/time value must
// be decomposed into per-column indices and reassembled on change.

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const HOURS_12 = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
export const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
export const PERIODS = ['AM', 'PM'];

// Uses the "day 0 of the next month" trick to get the actual last day of any
// month, correctly handling leap years and varying month lengths.
export const daysInMonth = (month: number, year: number): number =>
  new Date(year, month + 1, 0).getDate();

// Returns a display array of zero-padded day strings (e.g. ['01', '02', ...])
// for the given month/year. Rebuilt whenever the month or year column changes
// so the day column always reflects the correct number of days.
export const daysForMonth = (month: number, year: number): string[] =>
  Array.from({ length: daysInMonth(month, year) }, (_, i) => String(i + 1).padStart(2, '0'));

// Converts an ISO date string ('YYYY-MM-DD') into the three picker column
// indices needed to position the WheelPicker. The `years` array is passed in
// so the year index stays relative to whatever range the caller constructed.
export const parseDate = (d: string, years: string[]) => {
  const date = new Date(d + 'T00:00:00');
  const yIndex = years.indexOf(String(date.getFullYear()));
  return {
    mIndex: date.getMonth(),
    dIndex: date.getDate() - 1,
    // Clamp to 0 if the year isn't in the picker range (avoids NaN date strings)
    yIndex: yIndex >= 0 ? yIndex : 0,
  };
};

// Reassembles an ISO date string from picker column indices. The day is
// clamped to the actual last day of the target month so that, e.g., scrolling
// from Jan 31 to Feb produces Feb 28 rather than an invalid date.
export const buildDate = (mIndex: number, dIndex: number, yIndex: number, years: string[]): string => {
  const y = parseInt(years[yIndex]);
  const m = mIndex + 1;
  const d = Math.min(dIndex + 1, daysInMonth(mIndex, y));
  return `${y}-${String(m).padStart(2, '00')}-${String(d).padStart(2, '00')}`;
};

// Converts a 24-hour 'HH:MM' string into the three picker column indices
// for hours (12h), minutes, and AM/PM.
export const parseTime12 = (t: string) => {
  const h24 = parseInt(t.split(':')[0]);
  const m = parseInt(t.split(':')[1]);
  return {
    hIndex: h24 % 12,   // 0–11 maps to HOURS_12 indices
    mIndex: m,
    periodIndex: h24 >= 12 ? 1 : 0,
  };
};

// Converts 12h picker indices back to a 24-hour 'HH:MM' string for storage.
// 12 AM → 00:xx and 12 PM → 12:xx are the edge cases handled explicitly.
export const buildTime24 = (hIndex: number, mIndex: number, periodIndex: number): string => {
  const h12 = parseInt(HOURS_12[hIndex]);
  const h24 = periodIndex === 0 ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
  return `${String(h24).padStart(2, '0')}:${MINUTES[mIndex]}`;
};

// Formats a stored 24-hour 'HH:MM' string for display in the UI (e.g. '6:30 PM').
export const displayTime12 = (t: string): string => {
  const { hIndex, mIndex, periodIndex } = parseTime12(t);
  return `${HOURS_12[hIndex]}:${MINUTES[mIndex]} ${PERIODS[periodIndex]}`;
};