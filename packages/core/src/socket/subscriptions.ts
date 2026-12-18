import type { ServerError } from '../contracts';
import { MAX_SUBSCRIPTIONS } from '../contracts';

export function createSubscriptions() {
    const counts = new Map<string, number>();
    const sent = new Set<string>();
    const rejected = new Set<string>();

    return {
        isEmpty: () => counts.size === 0,
        add(symbol: string) {
            counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
        },
        release(symbol: string) {
            const remaining = (counts.get(symbol) ?? 1) - 1;
            if (remaining > 0) counts.set(symbol, remaining);
            else {
                counts.delete(symbol);
                rejected.delete(symbol);
            }
        },
        takeRemoved(): string[] {
            const removed = [...sent].filter((symbol) => !counts.has(symbol));
            removed.forEach((symbol) => sent.delete(symbol));
            return removed;
        },
        takeAdded(): string[] {
            const added = [...counts.keys()]
                .filter((symbol) => !sent.has(symbol) && !rejected.has(symbol))
                .slice(0, MAX_SUBSCRIPTIONS - sent.size);
            added.forEach((symbol) => sent.add(symbol));
            return added;
        },
        forgetSent() {
            sent.clear();
        },
        forgetRejected() {
            rejected.clear();
        },
        refuse(error: ServerError) {
            if (error.code === 'unknown_symbol' && error.symbol !== undefined) {
                sent.delete(error.symbol);
                rejected.add(error.symbol);
            }
            if (error.code === 'too_many_symbols') {
                error.symbols?.forEach((symbol) => sent.delete(symbol));
            }
        }
    };
}
