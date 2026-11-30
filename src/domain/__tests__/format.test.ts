import { formatDH, formatDuration, formatLongDate, formatTime, toISODate } from '../format';

describe('formatDH', () => {
  it('sépare les milliers et ajoute DH', () => {
    expect(formatDH(8000)).toBe('8 000 DH');
    expect(formatDH(1250000)).toBe('1 250 000 DH');
    expect(formatDH(0)).toBe('0 DH');
  });
  it('arrondit sans décimales', () => {
    expect(formatDH(999.6)).toBe('1 000 DH');
  });
});

describe('formatDuration', () => {
  it.each([
    [45, '45 s'],
    [90, '1 min 30 s'],
    [120, '2 min'],
    [0, '0 s'],
  ])('%i s → %s', (input, expected) => {
    expect(formatDuration(input)).toBe(expected);
  });
});

describe('formatTime', () => {
  it('affiche 19 h 00', () => {
    expect(formatTime('19:00')).toBe('19 h 00');
    expect(formatTime('09:30')).toBe('9 h 30');
  });
});

describe('dates', () => {
  it('formatLongDate affiche le jour en toutes lettres', () => {
    expect(formatLongDate(new Date(2026, 10, 30))).toBe('lundi 30 novembre');
    expect(formatLongDate(new Date(2026, 7, 1))).toBe('samedi 1 août');
  });
  it('toISODate utilise la date locale', () => {
    expect(toISODate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
