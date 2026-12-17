import type { MarketApi } from './api';
import { createMarketApi } from './api';
import type { MarketSocket, MarketSocketOptions } from './socket/marketSocket';
import { createMarketSocket } from './socket/marketSocket';
import type { QuoteStore } from './stores/quoteStore';
import { createQuoteStore } from './stores/quoteStore';
import type { WatchlistStorage, WatchlistStore } from './stores/watchlistStore';
import { createWatchlistStore } from './stores/watchlistStore';

export interface MarketClient {
    api: MarketApi;
    socket: MarketSocket;
    quotes: QuoteStore;
    watchlist: WatchlistStore;
}

export interface MarketClientOptions {
    apiUrl: string;
    wsUrl: string;
    storage: WatchlistStorage;
    createSocket?: MarketSocketOptions['createSocket'];
}

export function createMarketClient(options: MarketClientOptions): MarketClient {
    const quotes = createQuoteStore();
    const socket = createMarketSocket({
        url: options.wsUrl,
        onTick: (tick) => quotes.push(tick.symbol, { price: tick.price, ts: tick.ts }),
        ...(options.createSocket ? { createSocket: options.createSocket } : {})
    });
    return {
        api: createMarketApi(options.apiUrl),
        socket,
        quotes,
        watchlist: createWatchlistStore(options.storage)
    };
}
