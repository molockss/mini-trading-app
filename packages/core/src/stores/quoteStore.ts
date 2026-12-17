export interface LiveQuote {
    price: number;
    ts: number;
}

export type Schedule = (flush: () => void) => void;

const defaultSchedule: Schedule = (flush) => {
    const { requestAnimationFrame: nextFrame } = globalThis as {
        requestAnimationFrame?: (callback: () => void) => unknown;
    };
    if (nextFrame) {
        nextFrame(() => flush());
        return;
    }
    setTimeout(flush, 16);
};

export function createQuoteStore(schedule: Schedule = defaultSchedule) {
    const quotes = new Map<string, LiveQuote>();
    const pending = new Map<string, LiveQuote>();
    const listeners = new Map<string, Set<() => void>>();
    const anyListeners = new Set<() => void>();
    let flushScheduled = false;

    function commit(symbol: string, quote: LiveQuote): boolean {
        const current = quotes.get(symbol);
        if (current && current.ts > quote.ts) return false;
        quotes.set(symbol, quote);
        return current?.price !== quote.price;
    }

    function notify(symbol: string) {
        listeners.get(symbol)?.forEach((listener) => listener());
    }

    function flush() {
        flushScheduled = false;
        const batch = [...pending];
        pending.clear();
        let changed = false;
        for (const [symbol, quote] of batch) {
            if (!commit(symbol, quote)) continue;
            changed = true;
            notify(symbol);
        }
        if (changed) anyListeners.forEach((listener) => listener());
    }

    return {
        get(symbol: string): LiveQuote | undefined {
            return quotes.get(symbol);
        },
        push(symbol: string, quote: LiveQuote) {
            const queued = pending.get(symbol);
            if (queued && queued.ts > quote.ts) return;
            pending.set(symbol, quote);
            if (flushScheduled) return;
            flushScheduled = true;
            schedule(flush);
        },
        subscribeAny(listener: () => void): () => void {
            anyListeners.add(listener);
            return () => {
                anyListeners.delete(listener);
            };
        },
        subscribe(symbol: string, listener: () => void): () => void {
            let set = listeners.get(symbol);
            if (!set) {
                set = new Set();
                listeners.set(symbol, set);
            }
            set.add(listener);
            return () => {
                set.delete(listener);
                if (set.size === 0) listeners.delete(symbol);
            };
        }
    };
}

export type QuoteStore = ReturnType<typeof createQuoteStore>;

export function latestQuote(
    live: LiveQuote | undefined,
    initial: LiveQuote | undefined
): LiveQuote | undefined {
    if (!live) return initial;
    if (!initial) return live;
    return initial.ts > live.ts ? initial : live;
}
