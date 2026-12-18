import type { ClientMessage, ServerError } from '../contracts';
import { HEARTBEAT_INTERVAL_MS, MAX_SYMBOLS_PER_MESSAGE } from '../contracts';
import { createSequence, parseFrame } from './frames';
import { createListeners } from './listeners';
import { createResyncAnnouncer } from './resyncAnnouncer';
import { createSubscriptions } from './subscriptions';
import type { ConnectionStatus, MarketSocketOptions, SocketLike } from './types';

export * from './types';

const OPEN = 1;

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

    const subscriptions = createSubscriptions();
    const sequence = createSequence();
    const resync = createResyncAnnouncer(resyncThrottleMs);
    const statusListeners = createListeners();
    const errorListeners = createListeners<[ServerError]>();
    if (options.onServerError) errorListeners.add(options.onServerError);

    let socket: SocketLike | null = null;
    let hasBeenLive = false;
    let lastFrameAt: number | null = null;
    let status: ConnectionStatus = 'idle';
    let attempt = 0;
    let syncQueued = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;

    function setStatus(next: ConnectionStatus) {
        if (status === next) return;
        status = next;
        statusListeners.emit();
    }

    function send(type: ClientMessage['type'], symbols: string[]) {
        for (let start = 0; start < symbols.length; start += MAX_SYMBOLS_PER_MESSAGE) {
            const batch = symbols.slice(start, start + MAX_SYMBOLS_PER_MESSAGE);
            socket?.send(JSON.stringify({ type, symbols: batch } satisfies ClientMessage));
        }
    }

    function sync() {
        syncQueued = false;
        if (!socket || socket.readyState !== OPEN) return;
        send('unsubscribe', subscriptions.takeRemoved());
        send('subscribe', subscriptions.takeAdded());
    }

    function queueSync() {
        if (syncQueued) return;
        syncQueued = true;
        queueMicrotask(sync);
    }

    function resubscribe() {
        subscriptions.forgetSent();
        sync();
    }

    function detach(current: SocketLike) {
        clearTimeout(silenceTimer);
        current.onopen = current.onmessage = current.onclose = current.onerror = null;
        current.close();
        socket = null;
    }

    function abandon(current: SocketLike) {
        if (socket !== current) return;
        detach(current);
        if (subscriptions.isEmpty()) {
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
            sequence.reset();
            expectActivity(current);
            subscriptions.forgetRejected();
            resubscribe();
        };

        current.onmessage = (event) => {
            expectActivity(current);
            const message = parseFrame(event.data);
            if (!message) return;
            if (message.type === 'error') {
                subscriptions.refuse(message);
                errorListeners.emit(message);
                return;
            }
            if (message.type === 'heartbeat') {
                attempt = 0;
            }
            lastFrameAt = Date.now();
            if (status !== 'live') {
                setStatus('live');
                if (hasBeenLive) resync.announce();
                hasBeenLive = true;
            }
            const skipped = sequence.skipped(message);
            if (message.type === 'ticks') onQuotes(message.quotes);
            if (!skipped) return;
            resubscribe();
            resync.announce();
        };

        current.onerror = () => abandon(current);
        current.onclose = () => abandon(current);
    }

    return {
        subscribe(symbol: string): () => void {
            subscriptions.add(symbol);
            queueSync();
            if (!socket && reconnectTimer === undefined) connect();

            let active = true;
            return () => {
                if (!active) return;
                active = false;
                subscriptions.release(symbol);
                queueSync();
            };
        },
        retryNow() {
            if (subscriptions.isEmpty() || socket) return;
            attempt = 0;
            connect();
        },
        close() {
            clearTimeout(reconnectTimer);
            reconnectTimer = undefined;
            resync.cancel();
            if (socket) detach(socket);
            subscriptions.forgetSent();
            attempt = 0;
            setStatus('idle');
        },
        onResync: resync.onResync,
        onServerError: errorListeners.add,
        getStatus: () => status,
        getStaleSince: () => (status === 'reconnecting' ? lastFrameAt : null),
        subscribeStatus: statusListeners.add
    };
}

export type MarketSocket = ReturnType<typeof createMarketSocket>;
