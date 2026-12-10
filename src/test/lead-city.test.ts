import { describe, it, expect } from 'vitest';
import { cleanCity, cleanUf, cleanRegion, planCityFill, CITY_RETRY_MS } from '@/lib/lead-city';

const NOW = Date.parse('2026-11-02T22:00:00Z');

describe('Cidade do visitante', () => {
  it('mantém a cidade já conhecida', () => {
    expect(planCityFill({ city: 'São Paulo', hasIp: true, lastCheck: null, now: NOW })).toEqual({ action: 'skip' });
  });

  it('usa a cidade digitada no endereço, com o estado válido', () => {
    expect(planCityFill({ city: null, draftCity: '  São   Paulo ', draftRegion: 'sp', hasIp: true, lastCheck: null, now: NOW }))
      .toEqual({ action: 'typed', city: 'São Paulo', region: 'SP' });
  });

  it('ignora cidade digitada sem sentido e tenta a busca externa', () => {
    const plan = planCityFill({ city: null, draftCity: 'Lloooollooooooooooo', draftRegion: 'Oo', hasIp: true, lastCheck: null, now: NOW });
    expect(plan).toEqual({ action: 'lookup' });
  });

  it('busca de novo quando a cidade falta e nunca foi tentada', () => {
    expect(planCityFill({ city: null, hasIp: true, lastCheck: null, now: NOW })).toEqual({ action: 'lookup' });
  });

  it('não busca de novo menos de 5 minutos depois de uma tentativa', () => {
    expect(planCityFill({ city: null, hasIp: true, lastCheck: NOW - 60_000, now: NOW })).toEqual({ action: 'wait' });
    expect(planCityFill({ city: null, hasIp: true, lastCheck: NOW - CITY_RETRY_MS, now: NOW })).toEqual({ action: 'lookup' });
  });

  it('não busca sem endereço de rede do visitante', () => {
    expect(planCityFill({ city: null, hasIp: false, lastCheck: null, now: NOW })).toEqual({ action: 'wait' });
  });

  it('reconhece cidades reais e rejeita digitados sem sentido', () => {
    expect(cleanCity('Belo Horizonte')).toBe('Belo Horizonte');
    expect(cleanCity('São Francisco')).toBe('São Francisco');
    expect(cleanCity('Sao Paulo')).toBe('Sao Paulo');
    expect(cleanCity('Lloooollooooooooooo')).toBeNull();
    expect(cleanCity('a')).toBeNull();
    expect(cleanCity('')).toBeNull();
    expect(cleanCity(null)).toBeNull();
  });

  it('só aceita estados brasileiros', () => {
    expect(cleanUf('sp')).toBe('SP');
    expect(cleanUf('MG')).toBe('MG');
    expect(cleanUf('Oo')).toBeNull();
    expect(cleanUf('Minas Gerais')).toBeNull();
  });

  it('mostra o estado como sigla quando é sigla, senão o nome completo', () => {
    expect(cleanRegion('mg')).toBe('MG');
    expect(cleanRegion('Minas Gerais')).toBe('Minas Gerais');
  });
});
