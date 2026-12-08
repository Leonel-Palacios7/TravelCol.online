import { bucketKeys, bucketLabel, bucketStart, delta, mergeSeries } from '../../src/modules/dashboards/time-buckets';

describe('cubetas de tiempo de los paneles (hora de Colombia)', () => {
  // 2026-12-08 02:00 UTC = 2026-12-07 21:00 en Bogotá (lunes)
  const now = Date.parse('2026-12-08T02:00:00Z');

  it('usa el día de Bogotá, no el de UTC', () => {
    expect(bucketKeys('day', 2, now)).toEqual(['2026-12-06', '2026-12-07']);
  });

  it('las semanas empiezan el lunes y los meses el día 1', () => {
    expect(bucketKeys('week', 2, now)).toEqual(['2026-11-30', '2026-12-07']);
    expect(bucketKeys('month', 3, now)).toEqual(['2026-10-01', '2026-11-01', '2026-12-01']);
    expect(bucketKeys('month', 13, now)[0]).toEqual('2025-12-01');
  });

  it('el inicio de cubeta es medianoche en Bogotá', () => {
    expect(bucketStart('2026-12-01').toISOString()).toBe('2026-12-01T05:00:00.000Z');
  });

  it('etiqueta y rellena con cero', () => {
    expect(bucketLabel('month', '2027-01-01')).toBe('ene 27');
    expect(bucketLabel('week', '2026-12-07')).toBe('7 dic');
    const s = mergeSeries('month', ['2026-11-01', '2026-12-01'], { a: new Map([['2026-12-01', 5]]) });
    expect(s.map((p) => p.values.a)).toEqual([0, 5]);
  });

  it('variación porcentual', () => {
    expect(delta(150, 100)).toBe(50);
    expect(delta(0, 0)).toBe(0);
    expect(delta(10, 0)).toBeNull();
  });
});
