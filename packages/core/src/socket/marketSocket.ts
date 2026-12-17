import type { ClientMessage, Tick } from '../contracts';
import { HEARTBEAT_INTERVAL_MS, serverMessageSchema } from '../contracts';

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
    heartbeatTimeoutMs?: number;
    backoffBaseMs?: number;
    backoffMaxMs?: number;
    random?: () => number;
}

const OPEN = 1;

export function createMarketSocket(options: MarketSocketOptions) {
    const {
        url,
        onTick,
        createSocket = (target) => new WebSocket(target) as unknown as SocketLike,
        heartbeatTimeoutMs = HEARTBEAT_INTERVAL_MS * 2.5,
        backoffBaseMs = 500,
        backoffMaxMs = 15_000,
        random = Math.random
    } = options;

    const counts = new Map<string, number>();
    const acknowledged = new Set<string>();
    const statusListeners = new Set<() => void>();

    let socket: SocketLike | null = null;
    let status: ConnectionStatus = 'idle';
    let attempt = 0;
    let syncQueued = false;
    let destroyed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let heartbeatTimer: ReturnType<typeof setTimeout> | undefined;

    function setStatus(next: ConnectionStatus) {
        if (status === next) return;
        status = next;
        statusListeners.forEach((listener) => listener());
    }

    function send(message: ClientMessage) {
        socket?.send(JSON.stringify(message));
    }

    function sync() {
        syncQueued = false;
        if (!socket || socket.readyState !== OPEN) return;
        const added = [...counts.keys()].filter((symbol) => !acknowledged.has(symbol));
        const removed = [...acknowledged].filter((symbol) => !counts.has(symbol));
        if (added.length > 0) send({ type: 'subscribe', symbols: added });
        if (removed.length > 0) send({ type: 'unsubscribe', symbols: removed });
        added.forEach((symbol) => acknowledged.add(symbol));
        removed.forEach((symbol) => acknowledged.delete(symbol));
    }

    function queueSync() {
        if (syncQueued) return;
        syncQueued = true;
        queueMicrotask(sync);
    }

    function armHeartbeat() {
        clearTimeout(heartbeatTimer);
        heartbeatTimer = setTimeout(() => socket?.close(), heartbeatTimeoutMs);
    }

    function scheduleReconnect() {
        const ceiling = Math.min(backoffMaxMs, backoffBaseMs * 2 ** attempt);
        attempt += 1;
        reconnectTimer = setTimeout(connect, random() * ceiling);
    }

    function connect() {
        clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
        if (destroyed || socket) return;
        setStatus(attempt === 0 && status === 'idle' ? 'connecting' : 'reconnecting');

        const current = createSocket(url);
        socket = current;

        current.onopen = () => {
            attempt = 0;
            acknowledged.clear();
            setStatus('live');
            armHeartbeat();
            sync();
        };

        current.onmessage = (event) => {
            armHeartbeat();
            if (typeof event.data !== 'string') return;
            let payload: unknown;
            try {
                payload = JSON.parse(event.data);
            } catch {
                return;
            }
            const parsed = serverMessageSchema.safeParse(payload);
            if (parsed.success && parsed.data.type === 'tick') onTick(parsed.data);
        };

        current.onerror = () => current.close();

        current.onclose = () => {
            if (socket !== current) return;
            clearTimeout(heartbeatTimer);
            socket = null;
            if (destroyed) return;
            if (counts.size === 0) {
                setStatus('idle');
                return;
            }
            setStatus('reconnecting');
            scheduleReconnect();
        };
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
            if (destroyed || socket || counts.size === 0) return;
            attempt = 0;
            connect();
        },
        getStatus: () => status,
        subscribeStatus(listener: () => void): () => void {
            statusListeners.add(listener);
            return () => {
                statusListeners.delete(listener);
            };
        },
        destroy() {
            destroyed = true;
            clearTimeout(reconnectTimer);
            clearTimeout(heartbeatTimer);
            socket?.close();
            socket = null;
        }
    };
}

export type MarketSocket = ReturnType<typeof createMarketSocket>;
