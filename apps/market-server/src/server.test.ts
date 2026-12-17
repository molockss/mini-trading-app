import type { ServerMessage } from '@trading/core';
import { portfolioSchema, serverMessageSchema, stockListSchema } from '@trading/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createMarketServer } from './server';
import { Market } from './sim/market';
import { STOCKS } from './stocks';

let server: ReturnType<typeof createMarketServer>;
let port: number;

beforeEach(async () => {
    server = createMarketServer({
        market: new Market({ stocks: STOCKS, seed: 'test' }),
        tickIntervalMs: 5,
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
    socket.on('message', (raw) =>
        messages.push(serverMessageSchema.parse(JSON.parse(raw.toString())))
    );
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
    return { socket, messages, until };
}

describe('REST', () => {
    it('serves the stock list in the shared contract', async () => {
        const response = await http('/api/stocks');
        expect(response.status).toBe(200);
        expect(stockListSchema.parse(await response.json())).toHaveLength(STOCKS.length);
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

describe('WebSocket', () => {
    it('sends the current price on subscribe, then ticks only for subscribed symbols', async () => {
        const { socket, messages, until } = await connect();
        socket.send(JSON.stringify({ type: 'subscribe', symbols: ['AAPL'] }));

        await until((message) => message.type === 'tick');
        await new Promise((resolve) => setTimeout(resolve, 150));

        const symbols = new Set(
            messages.flatMap((message) => (message.type === 'tick' ? [message.symbol] : []))
        );
        expect([...symbols]).toEqual(['AAPL']);
        expect(messages.filter((message) => message.type === 'tick').length).toBeGreaterThan(1);
        socket.close();
    });

    it('sends heartbeats', async () => {
        const { socket, until } = await connect();
        await until((message) => message.type === 'heartbeat');
        socket.close();
    });

    it('answers malformed and unknown input with an error frame instead of closing', async () => {
        const { socket, until } = await connect();
        socket.send('not json');
        socket.send(JSON.stringify({ type: 'subscribe', symbols: [] }));
        socket.send(JSON.stringify({ type: 'subscribe', symbols: ['NOPE'] }));

        await until((message) => message.type === 'error' && message.code === 'bad_message');
        await until((message) => message.type === 'error' && message.code === 'unknown_symbol');
        expect(socket.readyState).toBe(WebSocket.OPEN);
        socket.close();
    });

    it('stops sending ticks after unsubscribe', async () => {
        const { socket, messages, until } = await connect();
        socket.send(JSON.stringify({ type: 'subscribe', symbols: ['TSLA'] }));
        await until((message) => message.type === 'tick');
        socket.send(JSON.stringify({ type: 'unsubscribe', symbols: ['TSLA'] }));
        await new Promise((resolve) => setTimeout(resolve, 50));
        const count = messages.filter((message) => message.type === 'tick').length;
        await new Promise((resolve) => setTimeout(resolve, 100));

        expect(messages.filter((message) => message.type === 'tick').length).toBe(count);
        socket.close();
    });

    it('drops every connection when chaos asks for it', async () => {
        const { socket } = await connect();
        const closed = new Promise((resolve) => socket.once('close', resolve));
        await http('/api/chaos/drop', { method: 'POST' });
        await closed;
    });
});
