import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
    FLUSH_INTERVAL_MS,
    HEARTBEAT_INTERVAL_MS,
    MAX_STOCK_PAGE_SIZE,
    MAX_SUBSCRIPTIONS,
    STOCK_PAGE_SIZE,
    clientMessageSchema,
    periodSchema,
    sectorSchema,
    stockSortSchema,
    symbolSchema
} from '@trading/core';
import { z } from 'zod';
import type { WebSocket } from 'ws';
import { WebSocketServer } from 'ws';
import type { Chaos } from './chaos';
import { chaosSchema, createChaos } from './chaos';
import type { Connection } from './feed';
import { MAX_BUFFERED_BYTES, flushConnection, sendMessage } from './feed';
import type { Market } from './sim/market';

export interface MarketServerOptions {
    market: Market;
    tickIntervalMs?: number;
    flushIntervalMs?: number;
    heartbeatIntervalMs?: number;
    chaos?: boolean;
    maxBufferedBytes?: number;
    random?: () => number;
}

const MAX_MOVERS = 20;

const pageQuerySchema = z.object({
    q: z.string().max(50).optional(),
    cursor: z.string().max(100).optional(),
    sort: stockSortSchema.optional(),
    sector: sectorSchema.optional(),
    limit: z.coerce.number().int().min(1).max(MAX_STOCK_PAGE_SIZE).default(STOCK_PAGE_SIZE),
    symbols: z
        .string()
        .transform((list) => list.split(','))
        .pipe(z.array(symbolSchema).max(MAX_STOCK_PAGE_SIZE))
        .optional()
});

const moversQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(MAX_MOVERS).default(4)
});

const CORS = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type'
};

export function createMarketServer(options: MarketServerOptions) {
    const {
        market,
        tickIntervalMs = 100,
        flushIntervalMs = FLUSH_INTERVAL_MS,
        heartbeatIntervalMs = HEARTBEAT_INTERVAL_MS,
        maxBufferedBytes = MAX_BUFFERED_BYTES,
        random = Math.random
    } = options;
    const chaos: Chaos = createChaos(options.chaos ?? false);
    const connections = new Map<WebSocket, Connection>();
    const moved = new Set<string>();
    let skippedFlushes = 0;

    function json(response: ServerResponse, status: number, body: unknown) {
        response.writeHead(status, { ...CORS, 'content-type': 'application/json' });
        response.end(JSON.stringify(body));
    }

    function flush() {
        const context = {
            moved,
            quote: (symbol: string) => market.quote(symbol)!,
            shouldDrop: () => random() < chaos.dropRate,
            maxBufferedBytes
        };
        connections.forEach((connection, socket) => {
            if (flushConnection(socket, connection, context) === 'skipped') skippedFlushes += 1;
        });
        moved.clear();
    }

    async function readBody(request: IncomingMessage): Promise<unknown> {
        const chunks: Buffer[] = [];
        for await (const chunk of request) chunks.push(chunk as Buffer);
        return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    }

    async function handleChaos(request: IncomingMessage, response: ServerResponse, path: string) {
        if (path === '/api/chaos/drop') {
            if (request.method !== 'POST') return json(response, 404, { error: 'Not found' });
            connections.forEach((_connection, socket) => socket.terminate());
            return json(response, 200, { dropped: true });
        }
        if (path !== '/api/chaos') return json(response, 404, { error: 'Not found' });
        if (request.method === 'POST') {
            const parsed = chaosSchema.safeParse(await readBody(request).catch(() => null));
            if (!parsed.success) return json(response, 400, { error: 'Invalid chaos settings' });
            Object.assign(chaos, parsed.data);
        }
        return json(response, 200, chaos);
    }

    async function injectChaos(response: ServerResponse): Promise<boolean> {
        if (chaos.latencyMs > 0) await new Promise((done) => setTimeout(done, chaos.latencyMs));
        if (random() >= chaos.failureRate) return false;
        json(response, 503, { error: 'Injected failure' });
        return true;
    }

    function handleList(response: ServerResponse, query: URLSearchParams) {
        const parsed = pageQuerySchema.safeParse(Object.fromEntries(query));
        if (!parsed.success) return json(response, 400, { error: 'Invalid list query' });
        const { symbols, ...request } = parsed.data;
        if (symbols) {
            const items = market.bySymbols(symbols);
            return json(response, 200, { items, nextCursor: null, total: items.length });
        }
        const page = market.page(request);
        if (!page) return json(response, 400, { error: 'Unknown cursor' });
        return json(response, 200, page);
    }

    async function handleStocks(
        response: ServerResponse,
        segments: string[],
        query: URLSearchParams
    ) {
        if (await injectChaos(response)) return;

        const [symbol, resource, ...rest] = segments;
        if (symbol === undefined) return handleList(response, query);
        if (!market.has(symbol)) return json(response, 404, { error: `Unknown symbol ${symbol}` });
        if (resource === undefined) return json(response, 200, market.detail(symbol));
        if (resource !== 'history' || rest.length > 0) {
            return json(response, 404, { error: 'Not found' });
        }

        const period = periodSchema.safeParse(query.get('period') ?? '1D');
        if (!period.success) return json(response, 400, { error: 'Unknown period' });
        return json(response, 200, market.history(symbol, period.data));
    }

    const http = createServer((request, response) => {
        const url = new URL(request.url ?? '/', 'http://localhost');
        const path = url.pathname.replace(/\/+$/, '') || '/';
        const route = async () => {
            if (request.method === 'OPTIONS') {
                response.writeHead(204, CORS);
                return response.end();
            }
            if (path === '/health') return json(response, 200, { ok: true });
            if (path === '/api/chaos' || path.startsWith('/api/chaos/')) {
                if (!chaos.enabled) return json(response, 404, { error: 'Not found' });
                return handleChaos(request, response, path);
            }
            if (request.method === 'GET' && path === '/api/portfolio') {
                if (await injectChaos(response)) return;
                return json(response, 200, market.portfolio());
            }
            if (request.method === 'GET' && path === '/api/market') {
                if (await injectChaos(response)) return;
                return json(response, 200, market.session());
            }
            if (request.method === 'GET' && path === '/api/markets/overview') {
                if (await injectChaos(response)) return;
                return json(response, 200, market.overview());
            }
            if (request.method === 'GET' && path === '/api/movers') {
                if (await injectChaos(response)) return;
                const parsed = moversQuerySchema.safeParse(Object.fromEntries(url.searchParams));
                if (!parsed.success) return json(response, 400, { error: 'Invalid limit' });
                return json(response, 200, market.movers(parsed.data.limit));
            }
            if (
                request.method === 'GET' &&
                (path === '/api/stocks' || path.startsWith('/api/stocks/'))
            ) {
                return handleStocks(response, path.split('/').slice(3), url.searchParams);
            }
            return json(response, 404, { error: 'Not found' });
        };
        route().catch(() => json(response, 500, { error: 'Internal error' }));
    });

    const sockets = new WebSocketServer({ server: http, path: '/ws' });

    sockets.on('connection', (socket) => {
        const connection: Connection = { symbols: new Set(), fresh: new Set(), seq: 0 };
        connections.set(socket, connection);

        const reject = (
            code: 'bad_message' | 'unknown_symbol' | 'too_many_symbols',
            text: string,
            symbol?: string
        ) =>
            sendMessage(socket, {
                type: 'error',
                code,
                message: text,
                ...(symbol === undefined ? {} : { symbol })
            });

        socket.on('message', (raw) => {
            let payload: unknown;
            try {
                payload = JSON.parse(raw.toString());
            } catch {
                return reject('bad_message', 'Invalid JSON');
            }
            const parsed = clientMessageSchema.safeParse(payload);
            if (!parsed.success) {
                return reject('bad_message', 'Message does not match the contract');
            }
            for (const symbol of parsed.data.symbols) {
                if (parsed.data.type === 'unsubscribe') {
                    connection.symbols.delete(symbol);
                } else if (!market.has(symbol)) {
                    reject('unknown_symbol', `Unknown symbol ${symbol}`, symbol);
                } else if (
                    !connection.symbols.has(symbol) &&
                    connection.symbols.size >= MAX_SUBSCRIPTIONS
                ) {
                    reject('too_many_symbols', `At most ${MAX_SUBSCRIPTIONS} subscriptions`);
                } else {
                    connection.symbols.add(symbol);
                    connection.fresh.add(symbol);
                }
            }
        });

        socket.on('close', () => connections.delete(socket));
        socket.on('error', () => socket.terminate());
    });

    const tickTimer = setInterval(() => {
        if (chaos.feedPaused) return;
        for (const symbol of market.step()) moved.add(symbol);
    }, tickIntervalMs);

    const flushTimer = setInterval(() => {
        if (!chaos.feedPaused) flush();
    }, flushIntervalMs);

    const heartbeatTimer = setInterval(() => {
        if (chaos.feedPaused) return;
        connections.forEach((connection, socket) =>
            sendMessage(socket, { type: 'heartbeat', seq: connection.seq, ts: Date.now() })
        );
    }, heartbeatIntervalMs);

    return {
        listen(port: number): Promise<number> {
            return new Promise((resolve) => {
                http.listen(port, () => resolve((http.address() as AddressInfo).port));
            });
        },
        stats() {
            return { connections: connections.size, skippedFlushes };
        },
        close(): Promise<void> {
            clearInterval(tickTimer);
            clearInterval(flushTimer);
            clearInterval(heartbeatTimer);
            connections.forEach((_connection, socket) => socket.terminate());
            return new Promise((resolve) => sockets.close(() => http.close(() => resolve())));
        }
    };
}
