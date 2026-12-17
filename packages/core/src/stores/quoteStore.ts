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
    let flushScheduled = false;

    function commit(symbol: string, quote: LiveQuote): boolean {
        const current = quotes.get(symbol);
        if (current && current.ts > quote.ts) return false;
        if (current && current.price === quote.price) return false;
        quotes.set(symbol, quote);
        return true;
    }

    function notify(symbol: string) {
        listeners.get(symbol)?.forEach((listener) => listener());
    }

    function flush() {
        flushScheduled = false;
        const batch = [...pending];
        pending.clear();
        for (const [symbol, quote] of batch) {
            if (commit(symbol, quote)) notify(symbol);
        }
    }

    return {
        get(symbol: string): LiveQuote | undefined {
            return quotes.get(symbol);
        },
        push(symbol: string, quote: LiveQuote) {
            pending.set(symbol, quote);
            if (flushScheduled) return;
            flushScheduled = true;
            schedule(flush);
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
