export type SortKeys = readonly (number | string)[];

const WORD_BREAK = /[^a-z0-9]+/;

export const SEARCH_RANKS = {
    exactTicker: 0,
    prefix: 1,
    wordPrefix: 2,
    substring: 3
} as const;

export function searchRank(needle: string, symbol: string, name: string): number | undefined {
    if (symbol === needle) return SEARCH_RANKS.exactTicker;
    if (symbol.startsWith(needle) || name.startsWith(needle)) return SEARCH_RANKS.prefix;
    if (name.split(WORD_BREAK).some((word) => word.startsWith(needle))) {
        return SEARCH_RANKS.wordPrefix;
    }
    if (symbol.includes(needle) || name.includes(needle)) return SEARCH_RANKS.substring;
    return undefined;
}

function compareKeys(a: SortKeys, b: SortKeys): number {
    for (let index = 0; index < a.length; index += 1) {
        const left = a[index]!;
        const right = b[index]!;
        if (left < right) return -1;
        if (left > right) return 1;
    }
    return 0;
}

export function sortByKeys<T>(items: readonly T[], keysOf: (item: T) => SortKeys): T[] {
    return items
        .map((item) => ({ item, keys: keysOf(item) }))
        .sort((a, b) => compareKeys(a.keys, b.keys))
        .map(({ item }) => item);
}
