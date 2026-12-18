import type { Translate } from '@trading/translations';

export type Direction = 'up' | 'down' | 'flat';

export interface PriceChange {
    amount: number;
    basisPoints: number;
    direction: Direction;
}

const MINUS = '\u2212';
const LOCALE = 'en-US';
const CURRENCY = 'USD';

const price = new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});
const UNITS = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K']
] as const;

function compact(value: number, digits: number): string {
    const trim = (text: string) => (text.includes('.') ? text.replace(/\.?0+$/, '') : text);
    const index = UNITS.findIndex(([size]) => Math.abs(value) >= size);
    if (index === -1) {
        const rounded = Math.round(value);
        return Math.abs(rounded) >= 1e3 ? `${rounded / 1e3}K` : String(rounded);
    }
    const [size, suffix] = UNITS[index]!;
    const scaled = (value / size).toFixed(digits);
    const larger = UNITS[index - 1];
    if (larger && Math.abs(Number(scaled)) >= 1000) {
        return `${trim((value / larger[0]).toFixed(digits))}${larger[1]}`;
    }
    return `${trim(scaled)}${suffix}`;
}

const twoDecimals = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

export function toDecimal(minorUnits: number): number {
    return minorUnits / 100;
}

export function toMinorUnits(decimal: number): number {
    return Math.round(decimal * 100);
}

export function formatPrice(minorUnits: number): string {
    return price.format(toDecimal(minorUnits));
}

export function formatCompactCurrency(minorUnits: number): string {
    return `$${compact(toDecimal(minorUnits), 2)}`;
}

export function formatCompactNumber(value: number): string {
    return compact(value, 1);
}

const wholeNumber = new Intl.NumberFormat(LOCALE);

export function formatCount(count: number): string {
    return wholeNumber.format(count);
}

export function priceChange(current: number, base: number): PriceChange {
    const amount = current - base;
    const basisPoints = base === 0 ? 0 : Math.round((amount * 10_000) / base);
    const direction: Direction = amount > 0 ? 'up' : amount < 0 ? 'down' : 'flat';
    return { amount, basisPoints, direction };
}

function sign(value: number): string {
    if (value > 0) return '+';
    if (value < 0) return MINUS;
    return '';
}

function absolutePercent(basisPoints: number): string {
    return twoDecimals.format(Math.abs(basisPoints) / 100);
}

export function formatChangeAmount(amountMinorUnits: number): string {
    return `${sign(amountMinorUnits)}${twoDecimals.format(toDecimal(Math.abs(amountMinorUnits)))}`;
}

export function formatPercent(basisPoints: number): string {
    return `${sign(basisPoints)}${absolutePercent(basisPoints)}%`;
}

export function describeChange(change: PriceChange, t: Translate): string {
    return t(`change.${change.direction}`, { percent: absolutePercent(change.basisPoints) });
}

const AED_PER_USD_SCALED = 36_725;
const AED_RATE_SCALE = 10_000;

const aedFormat = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

export function usdToAed(usdMinorUnits: number): number {
    return Math.round((usdMinorUnits * AED_PER_USD_SCALED) / AED_RATE_SCALE);
}

export function formatAed(usdMinorUnits: number): string {
    return `AED ${aedFormat.format(toDecimal(usdToAed(usdMinorUnits)))}`;
}
