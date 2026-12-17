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
    const unit = UNITS.find(([size]) => Math.abs(value) >= size);
    if (!unit) return String(Math.round(value));
    const scaled = (value / unit[0]).toFixed(digits);
    return `${scaled.includes('.') ? scaled.replace(/\.?0+$/, '') : scaled}${unit[1]}`;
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
