import type { MarketStatus } from './contracts';

const MINUTE_MS = 60_000;

export interface MarketCountdown {
    until: 'open' | 'close';
    hours: number;
    minutes: number;
}

export function marketCountdown(market: MarketStatus, now: number): MarketCountdown {
    const until = market.status === 'open' ? 'close' : 'open';
    const target = Date.parse(until === 'close' ? market.closesAt : market.opensAt);
    const totalMinutes = Math.max(0, Math.ceil((target - now) / MINUTE_MS));
    return { until, hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}
