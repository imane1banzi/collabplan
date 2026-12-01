import { addDays, addMonths, diffDays, formatDay, formatLong, formatMonth, formatNumeric, formatShort, isISODate, monthGrid } from '../dates';

describe('dates', () => {
  it('addDays et diffDays traversent les mois et les années', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(diffDays('2026-12-01', '2026-12-12')).toBe(11);
    expect(diffDays('2026-03-28', '2026-04-02')).toBe(5); // passage à l'heure d'été
  });

  it('isISODate refuse les dates impossibles', () => {
    expect(isISODate('2026-02-28')).toBe(true);
    expect(isISODate('2026-02-30')).toBe(false);
    expect(isISODate('30/11/2026')).toBe(false);
  });

  it('formats français', () => {
    expect(formatShort('2026-11-30')).toBe('30 nov.');
    expect(formatDay('2026-11-30')).toBe('lun. 30 nov.');
    expect(formatLong('2026-12-01')).toBe('mardi 1 décembre');
    expect(formatNumeric('2026-11-30')).toBe('30/11/2026');
    expect(formatMonth('2026-12')).toBe('Décembre 2026');
  });

  it('addMonths', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });

  it('monthGrid commence le lundi et complète les semaines', () => {
    const g = monthGrid('2026-12'); // 1er décembre 2026 = mardi
    expect(g[0]).toBeNull();
    expect(g[1]).toBe('2026-12-01');
    expect(g.length % 7).toBe(0);
    expect(g.filter(Boolean)).toHaveLength(31);
  });
});
