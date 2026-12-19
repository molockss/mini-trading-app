import type { Quote, ServerError, ServerMessage, SocketLike } from '@trading/core';
import {
    MAX_SUBSCRIPTIONS,
    createMarketSocket,
    marketOverviewSchema,
    marketStatusSchema,
    portfolioSchema,
    priceChange,
    serverMessageSchema,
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
        '/api/stocks?paged=no'
    ])('answers 400 for %s', async (path) => {
        expect((await http(path)).status).toBe(400);
    });

    it('serves the first page alone for typeahead and suggests a name for a typo', async () => {
        const scroll = stockPageSchema.parse(await (await http('/api/stocks?limit=10')).json());

        for (let keystroke = 0; keystroke < 40; keystroke += 1) {
            const response = await http('/api/stocks?q=a&limit=5&paged=0');
            const results = stockPageSchema.parse(await response.json());
            expect(results.items).toHaveLength(5);
            expect(results.total).toBeGreaterThan(5);
            expect(results.nextCursor).toBeNull();
        }

        expect((await http(`/api/stocks?limit=10&cursor=${scroll.nextCursor}`)).status).toBe(200);
        const typo = stockPageSchema.parse(await (await http('/api/stocks?q=microsfot')).json());
        expect(typo).toMatchObject({ items: [], total: 0, suggestion: 'Microsoft' });
    });

    it('no longer serves the movers route the overview replaced', async () => {
        expect((await http('/api/movers')).status).toBe(404);
    });

    it('serves the market session', async () => {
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

    it('greets a new connection with a heartbeat, and says nothing while the feed is paused', async () => {
        const greeted = await connect();
        await greeted.until((message) => message.type === 'heartbeat');
        expect(greeted.messages[0]).toMatchObject({ type: 'heartbeat', seq: 0 });
        greeted.socket.close();

        await http('/api/chaos', { method: 'POST', body: JSON.stringify({ feedPaused: true }) });
        const paused = await connect();
        paused.subscribe(['AAPL']);
        await new Promise((resolve) => setTimeout(resolve, 150));
        expect(paused.messages).toEqual([]);

        await http('/api/chaos', { method: 'POST', body: JSON.stringify({ feedPaused: false }) });
        await paused.until((message) => message.type === 'heartbeat');
        paused.socket.close();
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

        const refusal = await until(
            (message) => message.type === 'error' && message.code === 'too_many_symbols'
        );
        await until((message) => message.type === 'ticks');
        expect(frames('ticks')[0]!.quotes).toHaveLength(MAX_SUBSCRIPTIONS);
        expect(frames('error')).toHaveLength(1);
        expect((refusal as ServerError).symbols).toEqual(symbols.slice(500, 600));
        socket.close();
    });

    it('lets a refused symbol in once an unsubscribe has made room', async () => {
        const { socket, frames, until, subscribe } = await connect();
        const symbols = createStocks(700, 'test').map((stock) => stock.symbol);
        for (let start = 0; start < 500; start += 100) subscribe(symbols.slice(start, start + 100));
        subscribe(['ZZZZZ', symbols[500]!]);
        const refusal = await until(
            (message) => message.type === 'error' && message.code === 'too_many_symbols'
        );
        expect((refusal as ServerError).symbols).toEqual([symbols[500]]);

        socket.send(JSON.stringify({ type: 'unsubscribe', symbols: symbols.slice(0, 1) }));
        subscribe([symbols[500]!]);

        await until(
            (message) =>
                message.type === 'ticks' &&
                message.quotes.some((quote) => quote.symbol === symbols[500])
        );
        expect(frames('error').filter((error) => error.code === 'too_many_symbols')).toHaveLength(
            1
        );
        socket.close();
    });

    it('feeds the rows the shared client held back at the cap once others are released', async () => {
        const quoted = new Set<string>();
        const errors: ServerError[] = [];
        const client = createMarketSocket({
            url: `ws://localhost:${port}/ws`,
            createSocket: (url) => new WebSocket(url) as unknown as SocketLike,
            onQuotes: (quotes: Quote[]) => quotes.forEach((quote) => quoted.add(quote.symbol)),
            onServerError: (error) => errors.push(error)
        });
        const symbols = createStocks(700, 'test')
            .slice(0, 510)
            .map((stock) => stock.symbol);
        const releases = symbols.map((symbol) => client.subscribe(symbol));
        const heldBack = symbols.slice(500);
        const settled = async (count: number) => {
            const deadline = Date.now() + 2_000;
            while (quoted.size < count && Date.now() < deadline) await pause(5);
            await pause(FLUSH_MS * 3);
        };

        await settled(500);
        expect(quoted.size).toBe(500);
        expect(heldBack.some((symbol) => quoted.has(symbol))).toBe(false);

        releases.slice(0, 100).forEach((release) => release());
        await settled(510);

        expect(heldBack.every((symbol) => quoted.has(symbol))).toBe(true);
        expect(errors).toEqual([]);
        expect(client.getStatus()).toBe('live');
        client.close();
    });

    it('drops a connection that stops answering pings and keeps one that answers', async () => {
        await server.close();
        server = createMarketServer({
            market: new Market({ stocks: STOCKS, seed: 'test', alwaysOpen: true }),
            pingIntervalMs: 20
        });
        port = await server.listen(0);
        const alive = new WebSocket(`ws://localhost:${port}/ws`);
        const dead = new WebSocket(`ws://localhost:${port}/ws`, { autoPong: false });
        const dropped = new Promise((resolve) => dead.once('close', resolve));
        await Promise.all(
            [alive, dead].map((socket) => new Promise((resolve) => socket.once('open', resolve)))
        );
        expect(server.stats().connections).toBe(2);

        await dropped;
        await pause(100);

        expect(alive.readyState).toBe(WebSocket.OPEN);
        expect(server.stats().connections).toBe(1);
        alive.close();
    });

    it('refuses a frame far larger than any subscribe message and keeps serving everyone else', async () => {
        const bystander = await connect();
        const { socket } = await connect();
        const closed = new Promise<number>((resolve) => socket.once('close', resolve));

        socket.send(
            JSON.stringify({ type: 'subscribe', symbols: ['AAPL'], pad: 'x'.repeat(20_000) })
        );

        expect([1006, 1009]).toContain(await closed);
        expect((await http('/health')).status).toBe(200);
        bystander.subscribe(['AAPL']);
        await bystander.until((message) => message.type === 'ticks');
        const largest = JSON.stringify({
            type: 'subscribe',
            symbols: Array.from({ length: 100 }, () => 'ZZZZZ')
        });
        expect(largest.length).toBeLessThan((16 * 1024) / 10);
        expect(server.stats().connections).toBe(1);
        bystander.socket.close();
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

describe('a paused feed', () => {
    const FRIDAY_BEFORE_CLOSE = Date.UTC(2026, 0, 16, 20, 30);
    let now = FRIDAY_BEFORE_CLOSE;

    beforeEach(async () => {
        await server.close();
        now = FRIDAY_BEFORE_CLOSE;
        server = createMarketServer({
            market: new Market({
                stocks: STOCKS,
                seed: 'test',
                alwaysOpen: true,
                now: () => now
            }),
            tickIntervalMs: 2,
            chaos: true
        });
        port = await server.listen(0);
    });

    it('still starts the next session while prices are paused', async () => {
        const stocks = async () =>
            stockPageSchema.parse(await (await http('/api/stocks?limit=100')).json()).items;
        const rolled = async () =>
            (await stocks()).every((stock) => stock.price === stock.previousClose);

        await http('/api/chaos', { method: 'POST', body: JSON.stringify({ feedPaused: true }) });
        await pause(20);
        expect(await rolled()).toBe(false);

        now = Date.UTC(2026, 0, 16, 21, 30);
        const deadline = Date.now() + 2_000;
        while (!(await rolled()) && Date.now() < deadline) await pause(5);

        expect(await rolled()).toBe(true);
    });
});

describe('a closed market', () => {
    const SATURDAY = Date.UTC(2026, 0, 17, 10);

    beforeEach(async () => {
        await server.close();
        server = createMarketServer({
            market: new Market({
                stocks: createStocks(700, 'test'),
                seed: 'test',
                now: () => SATURDAY
            })
        });
        port = await server.listen(0);
    });

    it('still shows what the last session did, in the list, the sorts and the overview', async () => {
        const session = marketStatusSchema.parse(await (await http('/api/market')).json());
        const list = stockPageSchema.parse(await (await http('/api/stocks?limit=100')).json());
        const gain = stockPageSchema.parse(
            await (await http('/api/stocks?sort=gain&limit=5')).json()
        );
        const overview = marketOverviewSchema.parse(
            await (await http('/api/markets/overview')).json()
        );
        const moved = list.items.filter((stock) => stock.price !== stock.previousClose);

        expect(session).toMatchObject({ status: 'closed', sessionDate: '2026-01-16' });
        expect(moved.length).toBeGreaterThan(90);
        expect(overview.gainers).toHaveLength(5);
        expect(overview.losers).toHaveLength(5);
        expect(gain.items.map((stock) => stock.symbol)).toEqual(
            overview.gainers.map((stock) => stock.symbol)
        );
        expect(
            priceChange(gain.items[0]!.price, gain.items[0]!.previousClose).amount
        ).toBeGreaterThan(0);
    });
});
