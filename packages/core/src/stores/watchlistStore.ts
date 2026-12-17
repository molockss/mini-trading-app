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
    let writes: Promise<void> = Promise.resolve();
    const listeners = new Set<() => void>();

    function set(next: readonly string[]) {
        symbols = [...new Set(next)];
        listeners.forEach((listener) => listener());
    }

    function apply(symbol: string, watched: boolean) {
        const others = symbols.filter((item) => item !== symbol);
        set(watched ? [symbol, ...others] : others);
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
        await hydrate();
        const watched = !symbols.includes(symbol);
        apply(symbol, watched);
        const write = writes.then(() => storage.write(symbols));
        writes = write.catch(() => undefined);
        try {
            await write;
        } catch (error) {
            apply(symbol, !watched);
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
