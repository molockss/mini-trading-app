import type { ClientMessage, Quote, ServerError } from '../contracts';
import {
    HEARTBEAT_INTERVAL_MS,
    MAX_SUBSCRIPTIONS,
    MAX_SYMBOLS_PER_MESSAGE,
    serverMessageSchema
} from '../contracts';

export type ConnectionStatus = 'idle' | 'connecting' | 'live' | 'reconnecting';

export function connectionNotice(
    status: ConnectionStatus
): 'connecting' | 'reconnecting' | undefined {
    return status === 'connecting' || status === 'reconnecting' ? status : undefined;
}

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
    onQuotes(quotes: Quote[]): void;
    onServerError?: (error: ServerError) => void;
    createSocket?: (url: string) => SocketLike;
    silenceTimeoutMs?: number;
    backoffBaseMs?: number;
    backoffMaxMs?: number;
    resyncThrottleMs?: number;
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
        onQuotes,
        createSocket = (target) => new WebSocket(target) as unknown as SocketLike,
        silenceTimeoutMs = HEARTBEAT_INTERVAL_MS * 2.5,
        backoffBaseMs = 500,
        backoffMaxMs = 15_000,
        resyncThrottleMs = 2_000,
        random = Math.random
    } = options;

    const counts = new Map<string, number>();
    const sent = new Set<string>();
    const rejected = new Set<string>();
    const statusListeners = new Set<() => void>();
    const resyncListeners = new Set<() => void>();
    const errorListeners = new Set<(error: ServerError) => void>();
    if (options.onServerError) errorListeners.add(options.onServerError);

    let socket: SocketLike | null = null;
    let lastSeq = 0;
    let hasBeenOpen = false;
    let status: ConnectionStatus = 'idle';
    let attempt = 0;
    let syncQueued = false;
    let awaitingHeartbeat = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;
    let resyncTimer: ReturnType<typeof setTimeout> | undefined;
    let lastResyncAt = -Infinity;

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
        const removed = [...sent].filter((symbol) => !counts.has(symbol));
        send('unsubscribe', removed);
        removed.forEach((symbol) => sent.delete(symbol));
        const added = [...counts.keys()]
            .filter((symbol) => !sent.has(symbol) && !rejected.has(symbol))
            .slice(0, MAX_SUBSCRIPTIONS - sent.size);
        send('subscribe', added);
        added.forEach((symbol) => sent.add(symbol));
    }

    function queueSync() {
        if (syncQueued) return;
        syncQueued = true;
        queueMicrotask(sync);
    }

    function resubscribe() {
        sent.clear();
        sync();
    }

    function fireResync() {
        resyncTimer = undefined;
        lastResyncAt = Date.now();
        resyncListeners.forEach((listener) => listener());
    }

    function announceResync() {
        if (resyncTimer !== undefined) return;
        const wait = lastResyncAt + resyncThrottleMs - Date.now();
        if (wait > 0) resyncTimer = setTimeout(fireResync, wait);
        else fireResync();
    }

    function handleServerError(error: ServerError) {
        if (error.code === 'unknown_symbol' && error.symbol !== undefined) {
            sent.delete(error.symbol);
            rejected.add(error.symbol);
        }
        if (error.code === 'too_many_symbols') {
            error.symbols?.forEach((symbol) => sent.delete(symbol));
        }
        errorListeners.forEach((listener) => listener(error));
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
            lastSeq = 0;
            if (!awaitingHeartbeat) setStatus('live');
            expectActivity(current);
            rejected.clear();
            resubscribe();
            if (hasBeenOpen) announceResync();
            hasBeenOpen = true;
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
            const message = parsed.data;
            if (message.type === 'error') return handleServerError(message);
            if (message.type === 'heartbeat') {
                attempt = 0;
                awaitingHeartbeat = false;
                setStatus('live');
            }
            const expected = message.type === 'ticks' ? lastSeq + 1 : lastSeq;
            const gap = message.seq !== expected;
            lastSeq = message.seq;
            if (message.type === 'ticks') onQuotes(message.quotes);
            if (!gap) return;
            resubscribe();
            announceResync();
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
                else {
                    counts.delete(symbol);
                    rejected.delete(symbol);
                }
                queueSync();
            };
        },
        retryNow() {
            if (counts.size === 0 || socket?.readyState === OPEN) return;
            if (socket) abandon(socket);
            attempt = 0;
            connect();
        },
        close() {
            clearTimeout(reconnectTimer);
            clearTimeout(resyncTimer);
            clearTimeout(silenceTimer);
            reconnectTimer = undefined;
            resyncTimer = undefined;
            if (socket) {
                const current = socket;
                socket = null;
                current.onopen = current.onmessage = current.onclose = current.onerror = null;
                current.close();
            }
            sent.clear();
            attempt = 0;
            awaitingHeartbeat = false;
            setStatus('idle');
        },
        onResync(listener: () => void): () => void {
            resyncListeners.add(listener);
            return () => {
                resyncListeners.delete(listener);
            };
        },
        onServerError(listener: (error: ServerError) => void): () => void {
            errorListeners.add(listener);
            return () => {
                errorListeners.delete(listener);
            };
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
