import type { ServerMessage } from '@trading/core';
import {
    MAX_SUBSCRIPTIONS,
    marketOverviewSchema,
    marketStatusSchema,
    portfolioSchema,
    serverMessageSchema,
    stockListSchema,
    stockPageSchema
} from '@trading/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createMarketServer } from './server';
import { Market } from './sim/market';
import { STOCKS } from './stocks';
import { createStocks } from './syntheticStocks';

const FLUSH_MS = 30;

type Frame<T extends ServerMessage['type']> = Extract<ServerMessage, { type: T }>;

let server: ReturnType<typeof createMarketServer>;
let port: number;

beforeEach(async () => {
    server = createMarketServer({
        market: new Market({ stocks: createStocks(700, 'test'), seed: 'test', alwaysOpen: true }),
        tickIntervalMs: 2,
        flushIntervalMs: FLUSH_MS,
        heartbeatIntervalMs: 20,
        chaos: true
    });
    port = await server.listen(0);
});

afterEach(() => server.close());

const http = (path: string, init?: RequestInit) => fetch(`http://localhost:${port}${path}`, init);

async function connect() {
    const socket = new WebSocket(`ws://localhost:${port}/ws`);
    const messages: ServerMessage[] = [];
    const arrivals: number[] = [];
    socket.on('message', (raw) => {
        messages.push(serverMessageSchema.parse(JSON.parse(raw.toString())));
        arrivals.push(performance.now());
    });
    await new Promise((resolve) => socket.once('open', resolve));
    const until = async (predicate: (message: ServerMessage) => boolean) => {
        const deadline = Date.now() + 2_000;
        while (Date.now() < deadline) {
            const match = messages.find(predicate);
            if (match) return match;
            await new Promise((resolve) => setTimeout(resolve, 5));
        }
        throw new Error('Timed out waiting for message');
    };
    const frames = <T extends ServerMessage['type']>(type: T) =>
        messages.filter((message): message is Frame<T> => message.type === type);
    const subscribe = (symbols: string[]) =>
        socket.send(JSON.stringify({ type: 'subscribe', symbols }));
    return { socket, messages, arrivals, until, frames, subscribe };
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('REST', () => {
    it('serves the first page of the list with a cursor to the next', async () => {
        const response = await http('/api/stocks');
        expect(response.status).toBe(200);
        const page = stockPageSchema.parse(await response.json());
        expect(page.items).toHaveLength(50);
        expect(page.total).toBe(700);

        const next = stockPageSchema.parse(
            await (await http(`/api/stocks?limit=100&cursor=${page.nextCursor}`)).json()
        );
        expect(next.items).toHaveLength(100);
        expect(next.items[0]!.symbol).not.toBe(page.items.at(-1)!.symbol);
    });

    it('searches on the server', async () => {
        const page = stockPageSchema.parse(await (await http('/api/stocks?q=%20apple%20')).json());
        expect(page.items.map((item) => item.symbol)).toEqual(['AAPL']);
        expect(page).toMatchObject({ total: 1, nextCursor: null });
    });

    it('sorts and filters by sector, and pages with the cursor alone', async () => {
        const first = stockPageSchema.parse(
            await (await http('/api/stocks?sort=marketCap&sector=technology&limit=10')).json()
        );
        const second = stockPageSchema.parse(
            await (await http(`/api/stocks?limit=10&cursor=${first.nextCursor}`)).json()
        );
        const rows = [...first.items, ...second.items];
        const caps = rows.map((item) => item.marketCap);

        expect(first.items[0]!.symbol).toBe('NVDA');
        expect(rows.every((item) => item.sector === 'technology')).toBe(true);
        expect(new Set(rows.map((item) => item.symbol)).size).toBe(20);
        expect(second.total).toBe(first.total);
        expect(caps.slice(0, 10)).toEqual([...caps.slice(0, 10)].sort((a, b) => b - a));
    });

    it('ranks search results on the server', async () => {
        const page = stockPageSchema.parse(await (await http('/api/stocks?q=a&limit=3')).json());
        expect(page.items.slice(0, 2).map((item) => item.symbol)).toEqual(['GOOGL', 'AAPL']);
    });

    it('serves the markets overview', async () => {
        const response = await http('/api/markets/overview');
        const overview = marketOverviewSchema.parse(await response.json());

        expect(response.status).toBe(200);
        expect(overview.total).toBe(700);
        expect(overview.mostActive).toHaveLength(5);
        expect(overview.sectors.reduce((sum, sector) => sum + sector.count, 0)).toBe(700);
        expect(Date.now() - Date.parse(overview.asOf)).toBeLessThan(5_000);
    });

    it('fetches specific symbols', async () => {
        const page = stockPageSchema.parse(
            await (await http('/api/stocks?symbols=KO,AAPL,ZZZZZ')).json()
        );
        expect(page.items.map((item) => item.symbol)).toEqual(['KO', 'AAPL']);
    });

    it.each([
        '/api/stocks?limit=101',
        '/api/stocks?limit=0',
        '/api/stocks?limit=abc',
        '/api/stocks?cursor=NOPE',
        '/api/stocks?sort=biggest',
        '/api/stocks?sector=crypto',
        '/api/stocks?symbols=aapl',
        `/api/stocks?symbols=${Array.from({ length: 101 }, () => 'AAPL').join(',')}`,
        '/api/movers?limit=21'
    ])('answers 400 for %s', async (path) => {
        expect((await http(path)).status).toBe(400);
    });

    it('serves top movers and the market session', async () => {
        const movers = stockListSchema.parse(await (await http('/api/movers?limit=4')).json());
        expect(movers).toHaveLength(4);

        const session = marketStatusSchema.parse(await (await http('/api/market')).json());
        expect(session.status).toBe('open');
    });

    it('serves a portfolio whose holdings are all listed stocks', async () => {
        const response = await http('/api/portfolio');
        const { holdings } = portfolioSchema.parse(await response.json());
        const listed = new Set(STOCKS.map((stock) => stock.symbol));
        expect(holdings.length).toBeGreaterThan(0);
        expect(holdings.every((holding) => listed.has(holding.symbol))).toBe(true);
    });

    it('returns 404 for an unknown symbol and 400 for an unknown period', async () => {
        expect((await http('/api/stocks/NOPE')).status).toBe(404);
        expect((await http('/api/stocks/AAPL/history?period=2D')).status).toBe(400);
        expect((await http('/api/stocks/AAPL/history?period=1W')).status).toBe(200);
    });

    it.each(['/api/stocks/AAPL/history/extra', '/api/stocks//AAPL', '/api/stocks/AAPL/news'])(
        'answers 404 for %s',
        async (path) => {
            expect((await http(path)).status).toBe(404);
        }
    );

    it('injects failures when chaos is switched on at runtime', async () => {
        await http('/api/chaos', { method: 'POST', body: JSON.stringify({ failureRate: 1 }) });
        expect((await http('/api/stocks')).status).toBe(503);
        await http('/api/chaos', { method: 'POST', body: JSON.stringify({ failureRate: 0 }) });
        expect((await http('/api/stocks')).status).toBe(200);
    });
});

describe('chaos on REST', () => {
    const DATA_ROUTES = [
        '/api/market',
        '/api/movers',
        '/api/portfolio',
        '/api/stocks',
        '/api/stocks?limit=10&sort=gain&sector=technology',
        '/api/stocks?q=apple',
        '/api/markets/overview',
        '/api/stocks?symbols=AAPL',
        '/api/stocks/AAPL',
        '/api/stocks/AAPL/history?period=1W'
    ];
    const setChaos = (settings: object) =>
        http('/api/chaos', { method: 'POST', body: JSON.stringify(settings) });

    it.each(DATA_ROUTES)('fails %s when asked, with the same CORS headers', async (path) => {
        const healthy = await http(path);
        expect(healthy.status).toBe(200);

        await setChaos({ failureRate: 1 });
        const failed = await http(path);

        expect(failed.status).toBe(503);
        expect(await failed.json()).toEqual({ error: 'Injected failure' });
        for (const header of [
            'access-control-allow-origin',
            'access-control-allow-methods',
            'access-control-allow-headers',
            'content-type'
        ]) {
            expect(failed.headers.get(header)).toBe(healthy.headers.get(header));
        }
        expect(failed.headers.get('access-control-allow-origin')).toBe('*');
    });

    it.each(DATA_ROUTES)('delays %s when asked', async (path) => {
        await setChaos({ latencyMs: 80 });
        const started = performance.now();
        const response = await http(path);

        expect(response.status).toBe(200);
        expect(performance.now() - started).toBeGreaterThanOrEqual(75);
    });

    it('leaves health, preflight and the chaos controls alone', async () => {
        await setChaos({ failureRate: 1, latencyMs: 80 });
        const started = performance.now();

        expect((await http('/health')).status).toBe(200);
        const preflight = await http('/api/stocks', { method: 'OPTIONS' });
        expect(preflight.status).toBe(204);
        expect(preflight.headers.get('access-control-allow-origin')).toBe('*');
        expect(preflight.headers.get('access-control-allow-methods')).toBe('GET,POST,OPTIONS');
        expect((await http('/api/chaos')).status).toBe(200);
        expect(performance.now() - started).toBeLessThan(75);
    });
});

describe('WebSocket', () => {
    it('sends the current price after subscribe, then quotes only for subscribed symbols', async () => {
        const { socket, frames, until, subscribe } = await connect();
        subscribe(['AAPL', 'MSFT']);

        const first = await until((message) => message.type === 'ticks');
        expect(first).toMatchObject({ seq: 1 });
        expect(frames('ticks')[0]!.quotes.map((quote) => quote.symbol)).toEqual(['AAPL', 'MSFT']);

        await until(() => frames('ticks').length > 3);
        const symbols = new Set(
            frames('ticks')
                .flatMap((frame) => frame.quotes)
                .map((q) => q.symbol)
        );
        expect([...symbols].sort()).toEqual(['AAPL', 'MSFT']);
        socket.close();
    });

    it('conflates to one frame per flush window with one price per symbol', async () => {
        const { socket, frames, arrivals, until, subscribe } = await connect();
        const symbols = createStocks(700, 'test')
            .slice(0, 100)
            .map((stock) => stock.symbol);
        subscribe(symbols);

        await until(() => frames('ticks').length >= 6);
        const sent = frames('ticks');

        for (const frame of sent) {
            const inFrame = frame.quotes.map((quote) => quote.symbol);
            expect(new Set(inFrame).size).toBe(inFrame.length);
        }
        expect(sent.slice(1).some((frame) => frame.quotes.length > 1)).toBe(true);
        expect(sent.map((frame) => frame.seq)).toEqual(sent.map((_frame, index) => index + 1));
        const elapsed = arrivals.at(-1)! - arrivals[0]!;
        expect(sent.length).toBeLessThanOrEqual(Math.ceil(elapsed / FLUSH_MS) + 2);
        socket.close();
    });

    it('sends heartbeats that carry the last sequence number', async () => {
        const { socket, messages, until, subscribe } = await connect();
        const idle = await until((message) => message.type === 'heartbeat');
        expect(idle).toMatchObject({ seq: 0 });

        subscribe(['AAPL']);
        const beat = await until((message) => message.type === 'heartbeat' && message.seq > 0);
        const earlier = messages.slice(0, messages.indexOf(beat));
        expect(earlier.filter((message) => message.type === 'ticks').at(-1)).toMatchObject({
            seq: (beat as Frame<'heartbeat'>).seq
        });
        socket.close();
    });

    it('drops data frames when chaos asks, leaving a gap the heartbeat reveals', async () => {
        const { socket, frames, until, subscribe } = await connect();
        await http('/api/chaos', { method: 'POST', body: JSON.stringify({ dropRate: 1 }) });
        subscribe(['AAPL', 'TSLA', 'NVDA']);

        await until((message) => message.type === 'heartbeat' && message.seq > 0);
        expect(frames('ticks')).toEqual([]);

        await http('/api/chaos', { method: 'POST', body: JSON.stringify({ dropRate: 0 }) });
        const resumed = await until((message) => message.type === 'ticks');
        expect((resumed as Frame<'ticks'>).seq).toBeGreaterThan(1);
        socket.close();
    });

    it('answers malformed and unknown input with an error frame instead of closing', async () => {
        const { socket, until } = await connect();
        socket.send('not json');
        socket.send(JSON.stringify({ type: 'subscribe', symbols: [] }));
        socket.send(JSON.stringify({ type: 'subscribe', symbols: ['NOPE'] }));

        await until((message) => message.type === 'error' && message.code === 'bad_message');
        const unknown = await until(
            (message) => message.type === 'error' && message.code === 'unknown_symbol'
        );
        expect(unknown).toMatchObject({ symbol: 'NOPE' });
        expect(socket.readyState).toBe(WebSocket.OPEN);
        socket.close();
    });

    it('caps the subscriptions one connection can hold', async () => {
        const { socket, frames, until, subscribe } = await connect();
        const symbols = createStocks(700, 'test').map((stock) => stock.symbol);
        for (let start = 0; start < 600; start += 100) subscribe(symbols.slice(start, start + 100));

        await until((message) => message.type === 'error' && message.code === 'too_many_symbols');
        await until((message) => message.type === 'ticks');
        expect(frames('ticks')[0]!.quotes).toHaveLength(MAX_SUBSCRIPTIONS);
        socket.close();
    });

    it('stops sending a symbol after unsubscribe', async () => {
        const { socket, frames, until, subscribe } = await connect();
        subscribe(['TSLA', 'AAPL']);
        await until((message) => message.type === 'ticks');
        socket.send(JSON.stringify({ type: 'unsubscribe', symbols: ['TSLA'] }));
        await pause(FLUSH_MS * 2);
        const seen = frames('ticks').length;
        await until(() => frames('ticks').length > seen + 2);

        const later = frames('ticks')
            .slice(seen)
            .flatMap((frame) => frame.quotes.map((quote) => quote.symbol));
        expect(later).not.toContain('TSLA');
        expect(later).toContain('AAPL');
        socket.close();
    });

    it('counts no skipped flushes for a client that keeps up', async () => {
        const { socket, until, subscribe } = await connect();
        subscribe(['AAPL']);
        await until((message) => message.type === 'ticks');

        expect(server.stats()).toEqual({ connections: 1, skippedFlushes: 0 });
        socket.close();
    });

    it('drops every connection when chaos asks for it', async () => {
        const { socket } = await connect();
        const closed = new Promise((resolve) => socket.once('close', resolve));
        await http('/api/chaos/drop', { method: 'POST' });
        await closed;
    });
});
