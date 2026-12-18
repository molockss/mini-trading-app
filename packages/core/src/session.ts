import type { MarketStatus } from './contracts';

const MINUTE_MS = 60_000;
const SESSION_CHECK_MAX_MS = MINUTE_MS;
const SESSION_CHECK_MIN_MS = 5_000;

export interface MarketCountdown {
    until: 'open' | 'close';
    hours: number;
    minutes: number;
}

function nextBoundary(market: MarketStatus): number {
    return Date.parse(market.status === 'open' ? market.closesAt : market.opensAt);
}

export function marketCountdown(market: MarketStatus, now: number): MarketCountdown {
    const until = market.status === 'open' ? 'close' : 'open';
    const totalMinutes = Math.max(0, Math.ceil((nextBoundary(market) - now) / MINUTE_MS));
    return { until, hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

export function nextSessionCheckIn(market: MarketStatus | undefined, now: number): number {
    if (!market) return SESSION_CHECK_MAX_MS;
    const untilBoundary = nextBoundary(market) - now;
    return Math.min(SESSION_CHECK_MAX_MS, Math.max(SESSION_CHECK_MIN_MS, untilBoundary));
}
