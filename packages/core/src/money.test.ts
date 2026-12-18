import { describe, expect, it } from 'vitest';
import {
    describeChange,
    formatAed,
    usdToAed,
    formatChangeAmount,
    formatCompactCurrency,
    formatCompactNumber,
    formatCount,
    formatPercent,
    formatPrice,
    priceChange
} from './money';
import { createTranslator } from '@trading/translations';

describe('formatPrice', () => {
    it('formats minor units with two decimals', () => {
        expect(formatPrice(25473)).toBe('$254.73');
        expect(formatPrice(5)).toBe('$0.05');
        expect(formatPrice(123456789)).toBe('$1,234,567.89');
    });
});

describe('priceChange', () => {
    it('returns integer amount and basis points', () => {
        expect(priceChange(10124, 10000)).toEqual({
            amount: 124,
            basisPoints: 124,
            direction: 'up'
        });
        expect(priceChange(9919, 10000)).toEqual({
            amount: -81,
            basisPoints: -81,
            direction: 'down'
        });
    });

    it('is flat when nothing moved and safe when the base is zero', () => {
        expect(priceChange(10000, 10000).direction).toBe('flat');
        expect(priceChange(100, 0).basisPoints).toBe(0);
    });

    it('stays exact where float dollars would drift', () => {
        expect(0.1 + 0.2).not.toBe(0.3);
        expect(priceChange(30, 10).amount).toBe(20);
        expect(priceChange(1999, 1000).amount + priceChange(1000, 1999).amount).toBe(0);
    });
});

describe('change formatting', () => {
    it('always carries a sign so direction never depends on colour', () => {
        expect(formatPercent(124)).toBe('+1.24%');
        expect(formatPercent(-81)).toBe('\u22120.81%');
        expect(formatPercent(0)).toBe('0.00%');
        expect(formatChangeAmount(138)).toBe('+1.38');
        expect(formatChangeAmount(-138)).toBe('\u22121.38');
    });

    it('describes the change in words for assistive tech', () => {
        const t = createTranslator('en');
        expect(describeChange(priceChange(10124, 10000), t)).toBe('up 1.24 percent');
        expect(describeChange(priceChange(9919, 10000), t)).toBe('down 0.81 percent');
        expect(describeChange(priceChange(1, 1), t)).toBe('unchanged');
        expect(describeChange(priceChange(9919, 10000), createTranslator('ar'))).toBe(
            'انخفاض \u20680.81\u2069 بالمئة'
        );
    });
});

describe('compact rounding', () => {
    it('moves to the next unit instead of printing 1000 of the smaller one', () => {
        expect(formatCompactNumber(999_950)).toBe('1M');
        expect(formatCompactNumber(999_949)).toBe('999.9K');
        expect(formatCompactCurrency(99_999_900)).toBe('$1M');
        expect(formatCompactCurrency(99_999)).toBe('$1K');
        expect(formatCompactNumber(999.4)).toBe('999');
        expect(formatCompactNumber(950)).toBe('950');
        expect(formatCompactNumber(1_500)).toBe('1.5K');
    });
});

describe('formatCompactCurrency', () => {
    it('shortens large values', () => {
        expect(formatCompactCurrency(310_000_000_000_000)).toBe('$3.1T');
    });
});

describe('dirham equivalent', () => {
    it('converts at the fixed peg using integers', () => {
        expect(usdToAed(100)).toBe(367);
        expect(usdToAed(2_803_625)).toBe(10_296_313);
    });

    it('formats with the currency code', () => {
        expect(formatAed(2_803_625)).toBe('AED 102,963.13');
    });
});

describe('formatCount', () => {
    it('groups thousands with Latin digits', () => {
        expect(formatCount(0)).toBe('0');
        expect(formatCount(5000)).toBe('5,000');
        expect(formatCount(1234567)).toBe('1,234,567');
    });
});
