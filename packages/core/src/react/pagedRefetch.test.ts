import { ApiError } from '../api';
import { describe, expect, it } from 'vitest';
import {
    MAX_REFETCH_PAGES,
    firstPageOnly,
    isDeeplyPaged,
    isExpiredCursor,
    isShallow
} from './pagedRefetch';

function cached(pages: number) {
    return {
        state: {
            data: {
                pages: Array.from({ length: pages }, (_, index) => index),
                pageParams: Array.from({ length: pages }, (_, index) => `cursor:${index}`)
            }
        }
    };
}

describe('isDeeplyPaged', () => {
    it('is false for anything a resync can afford to fetch again', () => {
        expect(isDeeplyPaged({ state: { data: undefined } })).toBe(false);
        expect(isDeeplyPaged({ state: { data: [1, 2, 3] } })).toBe(false);
        expect(isDeeplyPaged(cached(MAX_REFETCH_PAGES))).toBe(false);
        expect(isShallow(cached(1))).toBe(true);
    });

    it('is true once more pages are loaded than a refetch may cost', () => {
        expect(isDeeplyPaged(cached(MAX_REFETCH_PAGES + 1))).toBe(true);
        expect(isShallow(cached(100))).toBe(false);
    });
});

describe('isExpiredCursor', () => {
    it('recognises only the status the server sends for an unknown cursor', () => {
        expect(isExpiredCursor(new ApiError(400, 'Unknown cursor'))).toBe(true);
        expect(isExpiredCursor(new ApiError(503, 'Injected failure'))).toBe(false);
        expect(isExpiredCursor(new Error('Network request failed'))).toBe(false);
    });
});

describe('firstPageOnly', () => {
    it('keeps the first page and its cursor', () => {
        expect(firstPageOnly(cached(3).state.data)).toEqual({
            pages: [0],
            pageParams: ['cursor:0']
        });
    });

    it('leaves an empty cache empty', () => {
        expect(firstPageOnly(undefined)).toBeUndefined();
    });
});
