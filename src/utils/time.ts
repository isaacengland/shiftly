export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const HOURS_12 = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
export const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
export const PERIODS = ['AM', 'PM'];

export const daysInMonth = (month: number, year: number): number =>
  new Date(year, month + 1, 0).getDate();

export const daysForMonth = (month: number, year: number): string[] =>
  Array.from({ length: daysInMonth(month, year) }, (_, i) => String(i + 1).padStart(2, '0'));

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

export const buildDate = (mIndex: number, dIndex: number, yIndex: number, years: string[]): string => {
  const y = parseInt(years[yIndex]);
  const m = mIndex + 1;
  const d = Math.min(dIndex + 1, daysInMonth(mIndex, y));
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
};

export const parseTime12 = (t: string) => {
  const h24 = parseInt(t.split(':')[0]);
  const m = parseInt(t.split(':')[1]);
  return {
    hIndex: h24 % 12,
    mIndex: m,
    periodIndex: h24 >= 12 ? 1 : 0,
  };
};

export const buildTime24 = (hIndex: number, mIndex: number, periodIndex: number): string => {
  const h12 = parseInt(HOURS_12[hIndex]);
  const h24 = periodIndex === 0 ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
  return `${String(h24).padStart(2, '0')}:${MINUTES[mIndex]}`;
};

export const displayTime12 = (t: string): string => {
  const { hIndex, mIndex, periodIndex } = parseTime12(t);
  return `${HOURS_12[hIndex]}:${MINUTES[mIndex]} ${PERIODS[periodIndex]}`;
};