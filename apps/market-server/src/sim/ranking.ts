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

export function editDistance(from: string, to: string): number {
    let previous = Array.from({ length: to.length + 1 }, (_, column) => column);
    for (let row = 1; row <= from.length; row += 1) {
        const current = [row];
        for (let column = 1; column <= to.length; column += 1) {
            const substitution = from[row - 1] === to[column - 1] ? 0 : 1;
            current.push(
                Math.min(
                    previous[column]! + 1,
                    current[column - 1]! + 1,
                    previous[column - 1]! + substitution
                )
            );
        }
        previous = current;
    }
    return previous[to.length]!;
}

export function typoBudget(needle: string): number {
    if (needle.length < 3) return 0;
    return needle.length < 5 ? 1 : 2;
}

export function typoDistance(needle: string, symbol: string, name: string): number | undefined {
    const budget = typoBudget(needle);
    const distances = [symbol, name, ...name.split(WORD_BREAK)]
        .filter(
            (candidate) =>
                candidate[0] === needle[0] && Math.abs(candidate.length - needle.length) <= budget
        )
        .map((candidate) => editDistance(needle, candidate))
        .filter((distance) => distance <= budget);
    return distances.length > 0 ? Math.min(...distances) : undefined;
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
