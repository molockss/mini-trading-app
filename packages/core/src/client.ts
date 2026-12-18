import type { MarketApi } from './api';
import { createMarketApi } from './api';
import type { ServerError } from './contracts';
import type { MarketSocket } from './socket/marketSocket';
import { createMarketSocket } from './socket/marketSocket';
import type { QuoteStore } from './stores/quoteStore';
import { createQuoteStore } from './stores/quoteStore';
import type { RecentSearchesStorage, RecentSearchesStore } from './stores/recentSearchesStore';
import { createRecentSearchesStore } from './stores/recentSearchesStore';
import type { WatchlistStorage, WatchlistStore } from './stores/watchlistStore';
import { createWatchlistStore } from './stores/watchlistStore';

export interface MarketClient {
    api: MarketApi;
    socket: MarketSocket;
    quotes: QuoteStore;
    watchlist: WatchlistStore;
    recentSearches: RecentSearchesStore;
    onResync(listener: () => void): () => void;
    onServerError?(listener: (error: ServerError) => void): () => void;
    close?(): void;
}

export interface MarketClientOptions {
    apiUrl: string;
    wsUrl: string;
    storage: WatchlistStorage;
    recentSearchesStorage?: RecentSearchesStorage;
}

export function createMarketClient(
    options: MarketClientOptions
): MarketClient & Required<Pick<MarketClient, 'onServerError' | 'close'>> {
    const quotes = createQuoteStore();
    const socket = createMarketSocket({
        url: options.wsUrl,
        onQuotes: (batch) =>
            batch.forEach((quote) =>
                quotes.push(quote.symbol, { price: quote.price, ts: quote.ts })
            )
    });
    return {
        api: createMarketApi(options.apiUrl),
        socket,
        quotes,
        watchlist: createWatchlistStore(options.storage),
        recentSearches: createRecentSearchesStore(options.recentSearchesStorage),
        onResync: socket.onResync,
        onServerError: socket.onServerError,
        close: socket.close
    };
}
