import type { MarketStatus } from '@trading/core';
import { DAY_MS } from './series';

const MINUTE_MS = 60_000;
const OPEN_OFFSET_MS = (14 * 60 + 30) * MINUTE_MS;
const CLOSE_OFFSET_MS = 21 * 60 * MINUTE_MS;

function startOfDay(time: number): number {
    return Math.floor(time / DAY_MS) * DAY_MS;
}

function isWeekday(dayStart: number): boolean {
    const weekday = new Date(dayStart).getUTCDay();
    return weekday >= 1 && weekday <= 5;
}

export function isSessionTime(time: number): boolean {
    const day = startOfDay(time);
    return isWeekday(day) && time >= day + OPEN_OFFSET_MS && time <= day + CLOSE_OFFSET_MS;
}

export function lastCloseAt(now: number): number {
    let day = startOfDay(now);
    while (!isWeekday(day) || day + CLOSE_OFFSET_MS > now) day -= DAY_MS;
    return day + CLOSE_OFFSET_MS;
}

export function lastOpenAt(now: number): number {
    let day = startOfDay(now);
    while (!isWeekday(day) || day + OPEN_OFFSET_MS > now) day -= DAY_MS;
    return day + OPEN_OFFSET_MS;
}

export function sessionStartAt(now: number, alwaysOpen = false): number {
    return alwaysOpen ? lastCloseAt(now) : lastOpenAt(now);
}

export function sessionAt(now: number, alwaysOpen = false): MarketStatus {
    let day = startOfDay(now);
    while (!isWeekday(day) || day + CLOSE_OFFSET_MS <= now) day += DAY_MS;
    const opensAt = day + OPEN_OFFSET_MS;
    const open = now >= opensAt;
    const quotedDay = open || alwaysOpen ? day : startOfDay(lastOpenAt(now));
    return {
        status: open || alwaysOpen ? 'open' : 'closed',
        opensAt: new Date(opensAt).toISOString(),
        closesAt: new Date(day + CLOSE_OFFSET_MS).toISOString(),
        sessionDate: new Date(quotedDay).toISOString().slice(0, 10),
        simulated: alwaysOpen && !open
    };
}
