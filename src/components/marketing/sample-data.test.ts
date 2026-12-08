import { describe, expect, it } from 'vitest';
import { buildFolio, madhabResult } from './sample-data';

describe('landing sample figures (worked out by the real engine)', () => {
    it('the folio adds up', () => {
        const f = buildFolio();
        expect(f.total).toBe(500000);
        expect(f.zakatable).toBeCloseTo(452000, 2);
        expect(f.exempt).toBeCloseTo(48000, 2);
        expect(f.zakat).toBeCloseTo(11300, 2);
        expect(f.nisab).toBeCloseTo(10880, 0);
        const sum = f.rows.reduce((s, r) => s + r.zakat, 0);
        expect(sum).toBeCloseTo(f.zakat, 2);
    });

    it('worn jewellery counts only for Hanafi, and debts differ', () => {
        const hanafi = madhabResult('Hanafi');
        const shafi = madhabResult('Shafi');
        expect(hanafi.lines.find((l) => l.id === 'm-jewel')!.counted).toBeGreaterThan(0);
        expect(shafi.lines.find((l) => l.id === 'm-jewel')!.counted).toBe(0);
        expect(hanafi.summary.liabilityDeduction).toBe(1500 * 12 + 2400);
        expect(shafi.summary.liabilityDeduction).toBe(2400);
        expect(madhabResult('Maliki').summary.zakatDue).toBeCloseTo(shafi.summary.zakatDue, 2);
    });
});
