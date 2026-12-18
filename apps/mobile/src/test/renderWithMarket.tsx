import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import type { MarketClient, SocketLike, WatchlistStorage } from '@trading/core';
import {
    createMarketApi,
    createMarketSocket,
    createQuoteStore,
    createRecentSearchesStore,
    createWatchlistStore
} from '@trading/core';
import { LocaleProvider, MarketProvider } from '@trading/core/react';
import type { Locale } from '@trading/translations';
import type { ReactElement } from 'react';

interface Options {
    locale?: Locale;
    watchlist?: string[];
    recent?: string[];
    respond?: (path: string) => unknown;
    feedDown?: boolean;
}

const OPEN = 1;

export function renderWithMarket(
    ui: ReactElement,
    { locale = 'en', watchlist = [], recent = [], respond, feedDown = false }: Options = {}
) {
    const requests: string[] = [];
    const api = createMarketApi('http://test', async (url) => {
        const path = url.replace('http://test', '');
        requests.push(path);
        const body = await respond?.(path);
        if (body instanceof Response) return body;
        return body === undefined
            ? new Response('{}', { status: 404 })
            : new Response(JSON.stringify(body));
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const frames: Array<() => void> = [];
    const sockets: SocketLike[] = [];
    let stored = watchlist;
    let recentlyOpened = recent;

    const quotes = createQuoteStore((flush) => frames.push(flush));
    const socket = createMarketSocket({
        url: 'ws://test',
        onQuotes: (batch) =>
            batch.forEach((quote) =>
                quotes.push(quote.symbol, { price: quote.price, ts: quote.ts })
            ),
        createSocket: () => {
            const fake: SocketLike = {
                readyState: 0,
                send: () => undefined,
                close: () => undefined,
                onopen: null,
                onmessage: null,
                onclose: null,
                onerror: null
            };
            sockets.push(fake);
            queueMicrotask(() => openSockets());
            return fake;
        }
    });
    const storage: WatchlistStorage = {
        read: async () => stored,
        write: async (symbols) => {
            stored = [...symbols];
        }
    };
    const held = new Map<string, number>();
    const counts = { subscribed: 0, released: 0 };
    const countedSocket: MarketClient['socket'] = {
        ...socket,
        subscribe: (symbol) => {
            counts.subscribed += 1;
            held.set(symbol, (held.get(symbol) ?? 0) + 1);
            const release = socket.subscribe(symbol);
            return () => {
                counts.released += 1;
                held.set(symbol, held.get(symbol)! - 1);
                release();
            };
        }
    };
    const client: MarketClient = {
        api,
        socket: countedSocket,
        quotes,
        watchlist: createWatchlistStore(storage),
        recentSearches: createRecentSearchesStore({
            read: async () => recentlyOpened,
            write: async (symbols) => {
                recentlyOpened = [...symbols];
            }
        }),
        onResync: () => () => undefined,
        close: socket.close
    };

    const view = render(
        <QueryClientProvider client={queryClient}>
            <LocaleProvider locale={locale}>
                <MarketProvider client={client}>{ui}</MarketProvider>
            </LocaleProvider>
        </QueryClientProvider>
    );

    function openSockets() {
        act(() => {
            for (const wire of sockets) {
                if (wire.readyState === OPEN) continue;
                wire.readyState = OPEN;
                wire.onopen?.(undefined as never);
                if (feedDown) continue;
                wire.onmessage?.({ data: JSON.stringify({ type: 'heartbeat', seq: 0, ts: 0 }) });
            }
        });
    }

    openSockets();

    let seq = 0;

    function tick(symbol: string, price: number, ts: number) {
        const wire = sockets.at(-1);
        if (!wire) throw new Error('No component subscribed to the market socket');
        act(() => {
            seq += 1;
            const frame = { type: 'ticks', seq, quotes: [{ symbol, price, ts }] };
            wire.onmessage?.({ data: JSON.stringify(frame) });
            frames.splice(0).forEach((flush) => flush());
        });
    }

    function dropConnection() {
        act(() => {
            const wire = sockets.at(-1);
            if (!wire) throw new Error('No component subscribed to the market socket');
            wire.readyState = 3;
            wire.onclose?.(undefined as never);
        });
    }

    function heldSymbols() {
        return [...held].flatMap(([symbol, count]) => (count > 0 ? [symbol] : [])).sort();
    }

    return {
        ...view,
        requests,
        tick,
        queryClient,
        counts,
        heldSymbols,
        dropConnection,
        restoreConnection: openSockets
    };
}
