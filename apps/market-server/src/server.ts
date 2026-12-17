import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { ServerMessage } from '@trading/core';
import { HEARTBEAT_INTERVAL_MS, clientMessageSchema, periodSchema } from '@trading/core';
import type { WebSocket } from 'ws';
import { WebSocketServer } from 'ws';
import type { Chaos } from './chaos';
import { chaosSchema, createChaos } from './chaos';
import type { Market } from './sim/market';

export interface MarketServerOptions {
    market: Market;
    tickIntervalMs?: number;
    heartbeatIntervalMs?: number;
    chaos?: boolean;
}

const CORS = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type'
};

export function createMarketServer(options: MarketServerOptions) {
    const { market, tickIntervalMs = 400, heartbeatIntervalMs = HEARTBEAT_INTERVAL_MS } = options;
    const chaos: Chaos = createChaos(options.chaos ?? false);
    const subscriptions = new Map<WebSocket, Set<string>>();

    function json(response: ServerResponse, status: number, body: unknown) {
        response.writeHead(status, { ...CORS, 'content-type': 'application/json' });
        response.end(JSON.stringify(body));
    }

    function send(socket: WebSocket, message: ServerMessage) {
        if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
    }

    async function readBody(request: IncomingMessage): Promise<unknown> {
        const chunks: Buffer[] = [];
        for await (const chunk of request) chunks.push(chunk as Buffer);
        return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    }

    async function handleChaos(request: IncomingMessage, response: ServerResponse, path: string) {
        if (path === '/api/chaos/drop') {
            if (request.method !== 'POST') return json(response, 404, { error: 'Not found' });
            subscriptions.forEach((_symbols, socket) => socket.terminate());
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
        if (Math.random() >= chaos.failureRate) return false;
        json(response, 503, { error: 'Injected failure' });
        return true;
    }

    async function handleMarket(
        response: ServerResponse,
        segments: string[],
        query: URLSearchParams
    ) {
        if (await injectChaos(response)) return;

        const [symbol, resource, ...rest] = segments;
        if (symbol === undefined) return json(response, 200, market.summaries());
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
            if (
                request.method === 'GET' &&
                (path === '/api/stocks' || path.startsWith('/api/stocks/'))
            ) {
                return handleMarket(response, path.split('/').slice(3), url.searchParams);
            }
            return json(response, 404, { error: 'Not found' });
        };
        route().catch(() => json(response, 500, { error: 'Internal error' }));
    });

    const sockets = new WebSocketServer({ server: http, path: '/ws' });

    sockets.on('connection', (socket) => {
        const symbols = new Set<string>();
        subscriptions.set(socket, symbols);

        socket.on('message', (raw) => {
            let payload: unknown;
            try {
                payload = JSON.parse(raw.toString());
            } catch {
                return send(socket, {
                    type: 'error',
                    code: 'bad_message',
                    message: 'Invalid JSON'
                });
            }
            const parsed = clientMessageSchema.safeParse(payload);
            if (!parsed.success) {
                return send(socket, {
                    type: 'error',
                    code: 'bad_message',
                    message: 'Message does not match the contract'
                });
            }
            for (const symbol of parsed.data.symbols) {
                if (parsed.data.type === 'unsubscribe') {
                    symbols.delete(symbol);
                    continue;
                }
                const quote = market.quote(symbol);
                if (!quote) {
                    send(socket, {
                        type: 'error',
                        code: 'unknown_symbol',
                        message: `Unknown symbol ${symbol}`
                    });
                    continue;
                }
                symbols.add(symbol);
                send(socket, quote);
            }
        });

        socket.on('close', () => subscriptions.delete(socket));
        socket.on('error', () => socket.terminate());
    });

    const tickTimer = setInterval(() => {
        if (chaos.feedPaused) return;
        for (const tick of market.step()) {
            subscriptions.forEach((symbols, socket) => {
                if (symbols.has(tick.symbol)) send(socket, tick);
            });
        }
    }, tickIntervalMs);

    const heartbeatTimer = setInterval(() => {
        if (chaos.feedPaused) return;
        const heartbeat: ServerMessage = { type: 'heartbeat', ts: Date.now() };
        subscriptions.forEach((_symbols, socket) => send(socket, heartbeat));
    }, heartbeatIntervalMs);

    return {
        listen(port: number): Promise<number> {
            return new Promise((resolve) => {
                http.listen(port, () => resolve((http.address() as AddressInfo).port));
            });
        },
        close(): Promise<void> {
            clearInterval(tickTimer);
            clearInterval(heartbeatTimer);
            subscriptions.forEach((_symbols, socket) => socket.terminate());
            return new Promise((resolve) => sockets.close(() => http.close(() => resolve())));
        }
    };
}
