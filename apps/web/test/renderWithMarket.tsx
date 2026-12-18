import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import type { MarketClient, MarketStatus, SocketLike, WatchlistStorage } from '@trading/core';
import {
    createMarketApi,
    createMarketSocket,
    createQuoteStore,
    createRecentSearchesStore,
    createWatchlistStore
} from '@trading/core';
import { LocaleProvider, MarketProvider, marketStatusQuery } from '@trading/core/react';
import type { Locale } from '@trading/translations';
import type { ReactElement } from 'react';

interface Options {
    locale?: Locale;
    watchlist?: string[];
    recent?: string[];
    market?: MarketStatus;
    respond?: (path: string) => unknown;
    silentFeed?: boolean;
}

const OPEN = 1;

export function renderWithMarket(
    ui: ReactElement,
    {
        locale = 'en',
        watchlist = [],
        recent = [],
        market,
        respond,
        silentFeed = false
    }: Options = {}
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
    if (market) queryClient.setQueryData(marketStatusQuery(api).queryKey, market);

    const frames: Array<() => void> = [];
    const sockets: SocketLike[] = [];
    const resyncListeners = new Set<() => void>();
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
            return fake;
        }
    });
    const storage: WatchlistStorage = {
        read: async () => stored,
        write: async (symbols) => {
            stored = [...symbols];
        }
    };
    const client: MarketClient = {
        api,
        socket,
        quotes,
        watchlist: createWatchlistStore(storage),
        recentSearches: createRecentSearchesStore({
            read: async () => recentlyOpened,
            write: async (symbols) => {
                recentlyOpened = [...symbols];
            }
        }),
        onResync: (listener) => {
            resyncListeners.add(listener);
            return () => resyncListeners.delete(listener);
        },
        close: socket.close
    };

    const provided = (node: ReactElement) => (
        <QueryClientProvider client={queryClient}>
            <LocaleProvider locale={locale}>
                <MarketProvider client={client}>{node}</MarketProvider>
            </LocaleProvider>
        </QueryClientProvider>
    );
    const view = render(provided(ui));
    const rerender = (node: ReactElement) => view.rerender(provided(node));

    act(() => {
        for (const wire of silentFeed ? [] : sockets) {
            wire.readyState = OPEN;
            wire.onopen?.(undefined as never);
            wire.onmessage?.({ data: JSON.stringify({ type: 'heartbeat', seq: 0, ts: 0 }) });
        }
    });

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

    function drop() {
        act(() => sockets.at(-1)?.onclose?.(undefined as never));
    }

    function restore() {
        act(() => {
            const wire = sockets.at(-1);
            if (!wire) return;
            wire.readyState = OPEN;
            wire.onopen?.(undefined as never);
            wire.onmessage?.({ data: JSON.stringify({ type: 'heartbeat', seq: 0, ts: 0 }) });
        });
    }

    function resync() {
        act(() => resyncListeners.forEach((listener) => listener()));
    }

    return { ...view, rerender, client, queryClient, requests, tick, drop, restore, resync };
}
