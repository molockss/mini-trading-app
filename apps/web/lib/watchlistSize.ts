import { PREFERENCE_COOKIE } from './cookieOptions';

export const WATCHLIST_SIZE_COOKIE = 'watchlist-size';

export function parseWatchlistSize(value: string | undefined): number {
    const size = Number(value);
    return Number.isInteger(size) && size > 0 ? size : 0;
}

export function rememberWatchlistSize(size: number) {
    const { path, maxAge, sameSite, secure } = PREFERENCE_COOKIE;
    document.cookie = `${WATCHLIST_SIZE_COOKIE}=${size}; path=${path}; max-age=${maxAge}; samesite=${sameSite}${secure ? '; secure' : ''}`;
}
