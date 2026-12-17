import { symbolSchema } from '../contracts';

export const MAX_RECENT_SEARCHES = 5;

export interface RecentSearchesStorage {
    read(): Promise<unknown>;
    write(symbols: readonly string[]): Promise<void>;
}

const EMPTY: readonly string[] = Object.freeze([]);

function memoryStorage(): RecentSearchesStorage {
    let saved: readonly string[] = EMPTY;
    return {
        read: async () => saved,
        write: async (symbols) => {
            saved = symbols;
        }
    };
}

function isSymbol(value: unknown): value is string {
    return symbolSchema.safeParse(value).success;
}

export function createRecentSearchesStore(storage: RecentSearchesStorage = memoryStorage()) {
    let symbols: readonly string[] = EMPTY;
    let hydration: Promise<void> | undefined;
    let writes: Promise<void> = Promise.resolve();
    const listeners = new Set<() => void>();

    function set(next: readonly string[]) {
        symbols = [...new Set(next)].slice(0, MAX_RECENT_SEARCHES);
        listeners.forEach((listener) => listener());
    }

    function save() {
        const snapshot = symbols;
        writes = writes.then(() => storage.write(snapshot)).catch(() => undefined);
        return writes;
    }

    function hydrate(): Promise<void> {
        hydration ??= Promise.resolve()
            .then(() => storage.read())
            .catch(() => undefined)
            .then((stored) => set(Array.isArray(stored) ? stored.filter(isSymbol) : []));
        return hydration;
    }

    async function add(symbol: string): Promise<void> {
        if (!isSymbol(symbol)) return;
        await hydrate();
        set([symbol, ...symbols]);
        await save();
    }

    async function clear(): Promise<void> {
        await hydrate();
        set(EMPTY);
        await save();
    }

    return {
        hydrate,
        add,
        clear,
        getSnapshot: () => symbols,
        getServerSnapshot: () => EMPTY,
        subscribe(listener: () => void): () => void {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        }
    };
}

export type RecentSearchesStore = ReturnType<typeof createRecentSearchesStore>;
