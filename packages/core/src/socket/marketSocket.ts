import type { ClientMessage, Tick } from '../contracts';
import { HEARTBEAT_INTERVAL_MS, MAX_SYMBOLS_PER_MESSAGE, serverMessageSchema } from '../contracts';

export type ConnectionStatus = 'idle' | 'connecting' | 'live' | 'reconnecting';

export interface SocketLike {
    readyState: number;
    send(data: string): void;
    close(): void;
    onopen: ((event: never) => void) | null;
    onmessage: ((event: { data: unknown }) => void) | null;
    onclose: ((event: never) => void) | null;
    onerror: ((event: never) => void) | null;
}

export interface MarketSocketOptions {
    url: string;
    onTick(tick: Tick): void;
    createSocket?: (url: string) => SocketLike;
    silenceTimeoutMs?: number;
    backoffBaseMs?: number;
    backoffMaxMs?: number;
    random?: () => number;
}

const OPEN = 1;

function chunk<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let start = 0; start < items.length; start += size) {
        chunks.push(items.slice(start, start + size));
    }
    return chunks;
}

export function createMarketSocket(options: MarketSocketOptions) {
    const {
        url,
        onTick,
        createSocket = (target) => new WebSocket(target) as unknown as SocketLike,
        silenceTimeoutMs = HEARTBEAT_INTERVAL_MS * 2.5,
        backoffBaseMs = 500,
        backoffMaxMs = 15_000,
        random = Math.random
    } = options;

    const counts = new Map<string, number>();
    const sent = new Set<string>();
    const statusListeners = new Set<() => void>();

    let socket: SocketLike | null = null;
    let status: ConnectionStatus = 'idle';
    let attempt = 0;
    let syncQueued = false;
    let awaitingHeartbeat = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;

    function setStatus(next: ConnectionStatus) {
        if (status === next) return;
        status = next;
        statusListeners.forEach((listener) => listener());
    }

    function send(type: ClientMessage['type'], symbols: string[]) {
        for (const batch of chunk(symbols, MAX_SYMBOLS_PER_MESSAGE)) {
            socket?.send(JSON.stringify({ type, symbols: batch } satisfies ClientMessage));
        }
    }

    function sync() {
        syncQueued = false;
        if (!socket || socket.readyState !== OPEN) return;
        const added = [...counts.keys()].filter((symbol) => !sent.has(symbol));
        const removed = [...sent].filter((symbol) => !counts.has(symbol));
        send('subscribe', added);
        send('unsubscribe', removed);
        added.forEach((symbol) => sent.add(symbol));
        removed.forEach((symbol) => sent.delete(symbol));
    }

    function queueSync() {
        if (syncQueued) return;
        syncQueued = true;
        queueMicrotask(sync);
    }

    function abandon(current: SocketLike) {
        if (socket !== current) return;
        clearTimeout(silenceTimer);
        current.onopen = current.onmessage = current.onclose = current.onerror = null;
        current.close();
        socket = null;
        if (counts.size === 0) {
            setStatus('idle');
            return;
        }
        setStatus('reconnecting');
        const ceiling = Math.min(backoffMaxMs, backoffBaseMs * 2 ** attempt);
        attempt += 1;
        reconnectTimer = setTimeout(connect, random() * ceiling);
    }

    function expectActivity(current: SocketLike) {
        clearTimeout(silenceTimer);
        silenceTimer = setTimeout(() => {
            awaitingHeartbeat = true;
            abandon(current);
        }, silenceTimeoutMs);
    }

    function connect() {
        clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
        if (socket) return;
        setStatus(status === 'idle' ? 'connecting' : 'reconnecting');

        const current = createSocket(url);
        socket = current;
        expectActivity(current);

        current.onopen = () => {
            sent.clear();
            if (!awaitingHeartbeat) setStatus('live');
            expectActivity(current);
            sync();
        };

        current.onmessage = (event) => {
            expectActivity(current);
            if (typeof event.data !== 'string') return;
            let payload: unknown;
            try {
                payload = JSON.parse(event.data);
            } catch {
                return;
            }
            const parsed = serverMessageSchema.safeParse(payload);
            if (!parsed.success) return;
            if (parsed.data.type === 'heartbeat') {
                attempt = 0;
                awaitingHeartbeat = false;
                setStatus('live');
            }
            if (parsed.data.type === 'tick') onTick(parsed.data);
        };

        current.onerror = () => abandon(current);
        current.onclose = () => abandon(current);
    }

    return {
        subscribe(symbol: string): () => void {
            counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
            queueSync();
            if (!socket && reconnectTimer === undefined) connect();

            let active = true;
            return () => {
                if (!active) return;
                active = false;
                const remaining = (counts.get(symbol) ?? 1) - 1;
                if (remaining > 0) counts.set(symbol, remaining);
                else counts.delete(symbol);
                queueSync();
            };
        },
        retryNow() {
            if (counts.size === 0 || socket?.readyState === OPEN) return;
            if (socket) abandon(socket);
            attempt = 0;
            connect();
        },
        getStatus: () => status,
        subscribeStatus(listener: () => void): () => void {
            statusListeners.add(listener);
            return () => {
                statusListeners.delete(listener);
            };
        }
    };
}

export type MarketSocket = ReturnType<typeof createMarketSocket>;
