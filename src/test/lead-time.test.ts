import { describe, expect, it } from 'vitest';
import { elapsedLeadSeconds, formatLeadDuration, isLeadOnline, leadSeenAt } from '@/lib/lead-time';

const start = '2026-11-02T22:48:00Z';
const time = Date.parse(start);

describe('tempos dos visitantes ao vivo', () => {
  it('conta somente segundos completos', () => {
    expect(elapsedLeadSeconds(start, time + 1999)).toBe(1);
    expect(elapsedLeadSeconds(start, time + 2000)).toBe(2);
  });
  it('tempo desde entrada não reinicia com uma interação nova', () => {
    const now = time + 75_000;
    expect(elapsedLeadSeconds(start, now)).toBe(75);
    expect(elapsedLeadSeconds(new Date(now - 1000).toISOString(), now)).toBe(1);
  });
  it('separa minutos e horas de segundos', () => {
    expect(formatLeadDuration(59)).toBe('59s');
    expect(formatLeadDuration(75)).toBe('1min 15s');
    expect(formatLeadDuration(3661)).toBe('1h 1min 1s');
  });
  it('deixa de estar online ao completar 30 segundos sem interação', () => {
    expect(isLeadOnline(start, time + 44999)).toBe(true);
    expect(isLeadOnline(start, time + 45000)).toBe(false);
  });
  it('ignora horários inválidos e futuros', () => {
    expect(elapsedLeadSeconds('invalid', time)).toBe(0);
    expect(elapsedLeadSeconds(start, time - 1000)).toBe(0);
    expect(isLeadOnline('invalid', time)).toBe(false);
    expect(isLeadOnline(start, time - 5000)).toBe(true);
  });
  it('usa o horário de presença e cai para a última interação quando não existe', () => {
    const seen = new Date(time + 20_000).toISOString();
    expect(leadSeenAt({ seen_at: seen, last_activity: start })).toBe(seen);
    expect(leadSeenAt({ seen_at: null, last_activity: start })).toBe(start);
    expect(leadSeenAt({ last_activity: start })).toBe(start);
    expect(isLeadOnline(leadSeenAt({ seen_at: seen, last_activity: start }), time + 44_000)).toBe(true);
    expect(isLeadOnline(leadSeenAt({ seen_at: seen, last_activity: start }), time + 65_000)).toBe(false);
  });
});