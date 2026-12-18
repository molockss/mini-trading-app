import { createTranslator } from '@trading/translations';
import { describe, expect, it } from 'vitest';
import { listCountLabel, listEndLabel, stockRowHeight } from './listLabels';

const en = createTranslator('en');
const ar = createTranslator('ar');

describe('listCountLabel', () => {
    it('shows the whole market with a thousands separator', () => {
        expect(listCountLabel(5000, undefined, en)).toBe('5,000 stocks');
    });

    it('shows matches out of the whole market while searching', () => {
        expect(listCountLabel(12, 5000, en)).toBe('12 of 5,000 stocks');
        expect(listCountLabel(0, 5000, en)).toBe('0 of 5,000 stocks');
    });

    it('keeps Latin digits in Arabic', () => {
        expect(listCountLabel(12, 5000, ar)).toContain('5,000');
        expect(listCountLabel(12, 5000, ar)).toContain('12');
    });
});

describe('listEndLabel', () => {
    it('names how many stocks were shown', () => {
        expect(listEndLabel(5000, en)).toBe('All 5,000 stocks shown');
    });
});

describe('stockRowHeight', () => {
    it('is 68 at the default text size and grows with larger text', () => {
        expect(stockRowHeight(1)).toBe(68);
        expect(stockRowHeight(1.2)).toBe(77);
    });

    it('stops growing at the largest text size the rows allow', () => {
        expect(stockRowHeight(1.4)).toBe(86);
        expect(stockRowHeight(3.1)).toBe(86);
    });
});
