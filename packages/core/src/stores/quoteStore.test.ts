import { describe, expect, it, vi } from 'vitest';
import { createQuoteStore, latestQuote } from './quoteStore';

function manualSchedule() {
    const queue: Array<() => void> = [];
    return {
        schedule: (flush: () => void) => queue.push(flush),
        runFrame: () => queue.splice(0).forEach((flush) => flush()),
        pendingFrames: () => queue.length
    };
}

describe('quote store', () => {
    it('collapses a burst of ticks into one notification per frame', () => {
        const frame = manualSchedule();
        const store = createQuoteStore(frame.schedule);
        const listener = vi.fn();
        store.subscribe('AAPL', listener);

        store.push('AAPL', { price: 100, ts: 1 });
        store.push('AAPL', { price: 101, ts: 2 });
        store.push('AAPL', { price: 102, ts: 3 });

        expect(frame.pendingFrames()).toBe(1);
        expect(listener).not.toHaveBeenCalled();

        frame.runFrame();

        expect(listener).toHaveBeenCalledTimes(1);
        expect(store.get('AAPL')).toEqual({ price: 102, ts: 3 });
    });

    it('notifies only the subscribers of the symbol that moved', () => {
        const frame = manualSchedule();
        const store = createQuoteStore(frame.schedule);
        const apple = vi.fn();
        const microsoft = vi.fn();
        store.subscribe('AAPL', apple);
        store.subscribe('MSFT', microsoft);

        store.push('AAPL', { price: 100, ts: 1 });
        frame.runFrame();

        expect(apple).toHaveBeenCalledTimes(1);
        expect(microsoft).not.toHaveBeenCalled();
    });

    it('ignores ticks that are older than what it already holds', () => {
        const frame = manualSchedule();
        const store = createQuoteStore(frame.schedule);
        store.push('AAPL', { price: 100, ts: 10 });
        frame.runFrame();
        store.push('AAPL', { price: 90, ts: 5 });
        frame.runFrame();

        expect(store.get('AAPL')).toEqual({ price: 100, ts: 10 });
    });

    it('keeps the newest tick when two arrive out of order in one frame', () => {
        const frame = manualSchedule();
        const store = createQuoteStore(frame.schedule);
        store.push('AAPL', { price: 101, ts: 3 });
        store.push('AAPL', { price: 100, ts: 2 });
        frame.runFrame();

        expect(store.get('AAPL')).toEqual({ price: 101, ts: 3 });
    });

    it('does not notify when the price did not change, but keeps the newer timestamp', () => {
        const frame = manualSchedule();
        const store = createQuoteStore(frame.schedule);
        const listener = vi.fn();
        store.push('AAPL', { price: 100, ts: 1 });
        frame.runFrame();
        store.subscribe('AAPL', listener);
        store.push('AAPL', { price: 100, ts: 2 });
        frame.runFrame();

        expect(listener).not.toHaveBeenCalled();
        expect(store.get('AAPL')).toEqual({ price: 100, ts: 2 });
    });

    it('notifies whole-market listeners once per frame, however many symbols moved', () => {
        const frame = manualSchedule();
        const store = createQuoteStore(frame.schedule);
        const listener = vi.fn();
        store.subscribeAny(listener);

        store.push('AAPL', { price: 100, ts: 1 });
        store.push('MSFT', { price: 200, ts: 1 });
        store.push('NVDA', { price: 300, ts: 1 });
        frame.runFrame();

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('stops notifying after unsubscribe', () => {
        const frame = manualSchedule();
        const store = createQuoteStore(frame.schedule);
        const listener = vi.fn();
        const unsubscribe = store.subscribe('AAPL', listener);
        unsubscribe();
        store.push('AAPL', { price: 100, ts: 1 });
        frame.runFrame();

        expect(listener).not.toHaveBeenCalled();
    });
});

describe('latestQuote', () => {
    it('prefers whichever of the live and initial quotes is newer', () => {
        expect(latestQuote({ price: 1, ts: 5 }, { price: 2, ts: 9 })).toEqual({ price: 2, ts: 9 });
        expect(latestQuote({ price: 1, ts: 9 }, { price: 2, ts: 5 })).toEqual({ price: 1, ts: 9 });
        expect(latestQuote(undefined, { price: 2, ts: 5 })).toEqual({ price: 2, ts: 5 });
        expect(latestQuote(undefined, undefined)).toBeUndefined();
    });
});
