import 'server-only';
import { cookies } from 'next/headers';
import { WATCHLIST_SIZE_COOKIE, parseWatchlistSize } from './watchlistSize';

export async function expectedWatchlistSize(): Promise<number> {
    return parseWatchlistSize((await cookies()).get(WATCHLIST_SIZE_COOKIE)?.value);
}
