export interface WatchlistStorage {
    read(): Promise<string[]>;
    write(symbols: readonly string[]): Promise<void>;
    subscribe?(listener: (symbols: string[]) => void): () => void;
}

const EMPTY: readonly string[] = Object.freeze([]);

export function createWatchlistStore(storage: WatchlistStorage) {
    let symbols: readonly string[] = EMPTY;
    let hydrated = false;
    let hydration: Promise<void> | undefined;
    const listeners = new Set<() => void>();

    function set(next: readonly string[]) {
        symbols = next;
        listeners.forEach((listener) => listener());
    }

    function hydrate(): Promise<void> {
        hydration ??= storage
            .read()
            .catch(() => [] as string[])
            .then((stored) => {
                hydrated = true;
                set(stored);
                storage.subscribe?.((external) => set(external));
            });
        return hydration;
    }

    async function toggle(symbol: string): Promise<boolean> {
        const previous = symbols;
        const watched = !previous.includes(symbol);
        set(watched ? [symbol, ...previous] : previous.filter((item) => item !== symbol));
        try {
            await storage.write(symbols);
        } catch (error) {
            set(previous);
            throw error;
        }
        return watched;
    }

    return {
        hydrate,
        toggle,
        getSnapshot: () => symbols,
        getServerSnapshot: () => EMPTY,
        isHydrated: () => hydrated,
        subscribe(listener: () => void): () => void {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        }
    };
}

export type WatchlistStore = ReturnType<typeof createWatchlistStore>;
