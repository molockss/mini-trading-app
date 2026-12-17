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
const compactCurrency = new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: CURRENCY,
    notation: 'compact',
    maximumFractionDigits: 2
});
const compactNumber = new Intl.NumberFormat(LOCALE, {
    notation: 'compact',
    maximumFractionDigits: 1
});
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
    return compactCurrency.format(toDecimal(minorUnits));
}

export function formatCompactNumber(value: number): string {
    return compactNumber.format(value);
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

export function describeChange(change: PriceChange): string {
    if (change.direction === 'flat') return 'unchanged';
    return `${change.direction} ${absolutePercent(change.basisPoints)} percent`;
}
