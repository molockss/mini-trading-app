import { act, render } from '@testing-library/react';
import type { MarketClient, SocketLike, WatchlistStorage } from '@trading/core';
import {
    createMarketApi,
    createMarketSocket,
    createQuoteStore,
    createWatchlistStore
} from '@trading/core';
import { LocaleProvider, MarketProvider } from '@trading/core/react';
import type { Locale } from '@trading/translations';
import type { ReactElement } from 'react';

interface Options {
    locale?: Locale;
    watchlist?: string[];
}

const OPEN = 1;

export function renderWithMarket(
    ui: ReactElement,
    { locale = 'en', watchlist = [] }: Options = {}
) {
    const frames: Array<() => void> = [];
    const sockets: SocketLike[] = [];
    let stored = watchlist;

    const quotes = createQuoteStore((flush) => frames.push(flush));
    const socket = createMarketSocket({
        url: 'ws://test',
        onTick: (tick) => quotes.push(tick.symbol, { price: tick.price, ts: tick.ts }),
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
        api: createMarketApi('http://test'),
        socket,
        quotes,
        watchlist: createWatchlistStore(storage)
    };

    const view = render(
        <LocaleProvider locale={locale}>
            <MarketProvider client={client}>{ui}</MarketProvider>
        </LocaleProvider>
    );

    act(() => {
        for (const wire of sockets) {
            wire.readyState = OPEN;
            wire.onopen?.(undefined as never);
        }
    });

    function tick(symbol: string, price: number, ts: number) {
        const wire = sockets.at(-1);
        if (!wire) throw new Error('No component subscribed to the market socket');
        act(() => {
            wire.onmessage?.({ data: JSON.stringify({ type: 'tick', symbol, price, ts }) });
            frames.splice(0).forEach((flush) => flush());
        });
    }

    return { ...view, client, tick };
}
