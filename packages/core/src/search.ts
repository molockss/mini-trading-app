export const SEARCH_DEBOUNCE_MS = 200;
export const MAX_SEARCH_RESULTS = 20;

export function hasMoreResults(total: number): boolean {
    return total > MAX_SEARCH_RESULTS;
}
