const DAY = 86400000;
export const brasiliaDate = (time: number | string) => new Date(time).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
export const brasiliaMidnight = (now: number) => Math.floor((now - 10800000) / DAY) * DAY + 10800000;
export const periodStart = (now: number, days = 1) => brasiliaMidnight(now) - (days - 1) * DAY;
export const isInPeriod = (date: string, start: number, end: number) => {
  const time = Date.parse(date);
  return time >= start && time < end;
};