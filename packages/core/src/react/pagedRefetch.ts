import type { InfiniteData } from '@tanstack/react-query';
import { ApiError } from '../api';

export const MAX_REFETCH_PAGES = 4;
const EXPIRED_CURSOR_STATUS = 400;

interface CachedQuery {
    state: { data: unknown };
}

export function isDeeplyPaged({ state }: CachedQuery): boolean {
    const pages = (state.data as { pages?: unknown } | undefined)?.pages;
    return Array.isArray(pages) && pages.length > MAX_REFETCH_PAGES;
}

export function isShallow(query: CachedQuery): boolean {
    return !isDeeplyPaged(query);
}

export function isExpiredCursor(error: unknown): boolean {
    return error instanceof ApiError && error.status === EXPIRED_CURSOR_STATUS;
}

function firstPages<Page, Param>(
    data: InfiniteData<Page, Param> | undefined,
    count: number
): InfiniteData<Page, Param> | undefined {
    return (
        data && { pages: data.pages.slice(0, count), pageParams: data.pageParams.slice(0, count) }
    );
}

export function refetchablePages<Page, Param>(data: InfiniteData<Page, Param> | undefined) {
    return firstPages(data, MAX_REFETCH_PAGES);
}

export function firstPageOnly<Page, Param>(data: InfiniteData<Page, Param> | undefined) {
    return firstPages(data, 1);
}
