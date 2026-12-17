export type Direction = 'up' | 'down' | 'flat';

export interface PriceChange {
    amount: number;
    basisPoints: number;
    direction: Direction;
}

const MINUS = '\u2212';
const formatters = new Map<string, Intl.NumberFormat>();

function formatter(key: string, locale: string, options: Intl.NumberFormatOptions) {
    const cacheKey = `${locale}:${key}`;
    let cached = formatters.get(cacheKey);
    if (!cached) {
        cached = new Intl.NumberFormat(locale, options);
        formatters.set(cacheKey, cached);
    }
    return cached;
}

export function toDecimal(minorUnits: number): number {
    return minorUnits / 100;
}

export function formatPrice(minorUnits: number, currency = 'USD', locale = 'en-US'): string {
    return formatter(`price:${currency}`, locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(toDecimal(minorUnits));
}

export function formatCompactCurrency(
    minorUnits: number,
    currency = 'USD',
    locale = 'en-US'
): string {
    return formatter(`compact:${currency}`, locale, {
        style: 'currency',
        currency,
        notation: 'compact',
        maximumFractionDigits: 2
    }).format(toDecimal(minorUnits));
}

export function formatCompactNumber(value: number, locale = 'en-US'): string {
    return formatter('compactNumber', locale, {
        notation: 'compact',
        maximumFractionDigits: 1
    }).format(value);
}

export function priceChange(price: number, base: number): PriceChange {
    const amount = price - base;
    const basisPoints = base === 0 ? 0 : Math.round((amount * 10_000) / base);
    const direction: Direction = amount > 0 ? 'up' : amount < 0 ? 'down' : 'flat';
    return { amount, basisPoints, direction };
}

function sign(value: number): string {
    if (value > 0) return '+';
    if (value < 0) return MINUS;
    return '';
}

export function formatChangeAmount(amountMinorUnits: number, locale = 'en-US'): string {
    const absolute = formatter('amount', locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(toDecimal(Math.abs(amountMinorUnits)));
    return `${sign(amountMinorUnits)}${absolute}`;
}

export function formatPercent(basisPoints: number, locale = 'en-US'): string {
    const absolute = formatter('percent', locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Math.abs(basisPoints) / 100);
    return `${sign(basisPoints)}${absolute}%`;
}

export function describeChange(change: PriceChange, locale = 'en-US'): string {
    const percent = formatter('percent', locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(Math.abs(change.basisPoints) / 100);
    if (change.direction === 'flat') return 'unchanged';
    return `${change.direction} ${percent} percent`;
}
