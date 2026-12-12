import { describe, expect, it } from 'vitest';
import { anniversaryOf, currentHawlStart, hawlAfterNisabDrop } from './hawl';
import { gregorianToHijri } from './hijri-calendar';

describe('hawl (app copy of the backend rules)', () => {
    it('continuous rule restarts the year on the recovery date', () => {
        const d = hawlAfterNisabDrop({ madhab: 'Shafi', hawlStart: '2026-03-01', today: '2026-12-01', backAbove: 'yes', backAboveOn: '2026-08-20' });
        expect(d).toMatchObject({ status: 'restarts', hawlStart: '2026-08-20' });
    });
    it('Hanafi keeps the year running', () => {
        expect(hawlAfterNisabDrop({ madhab: 'Hanafi', hawlStart: '2026-03-01', today: '2026-12-01', backAbove: 'no' }).status).toBe('continues');
    });
});

describe('anniversary helpers', () => {
    it('anniversaryOf gives the Hijri month-day of a date', () => {
        const h = gregorianToHijri(new Date(2026, 7, 20));
        expect(anniversaryOf('2026-08-20')).toBe(`${h.month}-${h.day}`);
    });
    it('currentHawlStart is the last anniversary on or before today', () => {
        const today = new Date(2026, 11, 12);
        const ann = anniversaryOf('2026-08-20');
        expect(currentHawlStart(ann, today)).toBe('2026-08-20');
        // An anniversary later in the Hijri year than today falls in the previous Hijri year.
        const later = anniversaryOf('2027-01-10');
        const start = currentHawlStart(later, today)!;
        expect(start < '2026-12-12').toBe(true);
        expect(start > '2025-12-01').toBe(true);
        expect(currentHawlStart(undefined)).toBeNull();
    });
});
