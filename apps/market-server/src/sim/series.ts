import { createRandom, gaussian } from './prng';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const HISTORY_DAYS = 5 * 365;
export const INTRADAY_STEPS = 256;

const DAILY_DRIFT = 0.0003;
const DAILY_REVERSION = 0.02;

export type Anchors = (day: number) => number;

export function createAnchors(seed: string, latestPrice: number, volatility: number): Anchors {
    const random = createRandom(`${seed}:daily`);
    const deviations = [0];
    return (day) => {
        const age = HISTORY_DAYS - day;
        while (deviations.length <= age) {
            const pulledBack = deviations.at(-1)! * (1 - DAILY_REVERSION);
            deviations.push(pulledBack + volatility * gaussian(random));
        }
        return latestPrice * Math.exp(deviations[age]! - DAILY_DRIFT * age);
    };
}

export function intradayPath(
    seed: string,
    day: number,
    from: number,
    to: number,
    volatility: number
): number[] {
    const random = createRandom(`${seed}:intraday:${day}`);
    const path = new Array<number>(INTRADAY_STEPS + 1).fill(0);
    path[0] = Math.log(from);
    path[INTRADAY_STEPS] = Math.log(to);
    for (let span = INTRADAY_STEPS; span > 1; span /= 2) {
        const deviation = (volatility * Math.sqrt(span / INTRADAY_STEPS)) / 2;
        for (let start = 0; start < INTRADAY_STEPS; start += span) {
            const middle = start + span / 2;
            const average = (path[start]! + path[start + span]!) / 2;
            path[middle] = average + deviation * gaussian(random);
        }
    }
    return path.map(Math.exp);
}

export function toPositiveMinorUnits(price: number): number {
    return Math.max(1, Math.round(price * 100));
}
