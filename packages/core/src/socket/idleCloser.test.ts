import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIdleCloser } from './idleCloser';
import type { SocketLike } from './marketSocket';
import { createMarketSocket } from './marketSocket';

class FakeSocket implements SocketLike {
    readyState = 0;
    sent: unknown[] = [];
    onopen: SocketLike['onopen'] = null;
    onmessage: SocketLike['onmessage'] = null;
    onclose: SocketLike['onclose'] = null;
    onerror: SocketLike['onerror'] = null;

    send(data: string) {
        this.sent.push(JSON.parse(data));
    }
    close() {
        this.readyState = 3;
    }
    open() {
        this.readyState = 1;
        this.onopen?.(undefined as never);
        this.onmessage?.({ data: JSON.stringify({ type: 'heartbeat', seq: 0, ts: 0 }) });
    }
}

function setup() {
    const sockets: FakeSocket[] = [];
    const socket = createMarketSocket({
        url: 'ws://test',
        onQuotes: () => undefined,
        silenceTimeoutMs: 3_600_000,
        createSocket: () => {
            const created = new FakeSocket();
            sockets.push(created);
            return created;
        }
    });
    const resyncs = vi.fn();
    socket.onResync(resyncs);
    socket.subscribe('AAPL');
    socket.subscribe('MSFT');
    sockets[0]!.open();
    const idle = createIdleCloser({ socket }, { delayMs: 30_000 });
    return { socket, sockets, resyncs, idle };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('idle closer', () => {
    it('keeps the connection when the app is seen again before the delay', () => {
        const { socket, sockets, resyncs, idle } = setup();

        idle.hidden();
        vi.advanceTimersByTime(29_999);
        idle.visible();
        vi.advanceTimersByTime(60_000);

        expect(sockets).toHaveLength(1);
        expect(sockets[0]!.readyState).toBe(1);
        expect(socket.getStatus()).toBe('live');
        expect(resyncs).not.toHaveBeenCalled();
    });

    it('closes once when the app stays hidden past the delay, however often it is told', () => {
        const { socket, sockets, idle } = setup();
        const close = vi.spyOn(socket, 'close');

        idle.hidden();
        idle.hidden();
        vi.advanceTimersByTime(30_000);
        idle.hidden();
        vi.advanceTimersByTime(120_000);

        expect(close).toHaveBeenCalledTimes(1);
        expect(sockets).toHaveLength(1);
        expect(sockets[0]!.readyState).toBe(3);
        expect(socket.getStatus()).toBe('idle');
        expect(vi.getTimerCount()).toBe(0);
    });

    it('reconnects, resubscribes the same symbols and resyncs once when seen after a close', () => {
        const { socket, sockets, resyncs, idle } = setup();
        idle.hidden();
        vi.advanceTimersByTime(30_000);

        idle.visible();
        idle.visible();
        sockets[1]!.open();

        expect(sockets).toHaveLength(2);
        expect(sockets[1]!.sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
        expect(socket.getStatus()).toBe('live');
        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('opens one connection, sends one subscribe frame and resyncs once however often the return is announced', () => {
        const { socket, sockets, resyncs, idle } = setup();
        idle.hidden();
        vi.advanceTimersByTime(30_000);

        idle.visible();
        socket.retryNow();
        idle.visible();
        expect(socket.getStatus()).toBe('connecting');
        sockets[1]!.open();
        socket.retryNow();

        expect(sockets).toHaveLength(2);
        expect(sockets[1]!.sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('closes again when something subscribes while the app is still hidden', async () => {
        const { socket, sockets, idle } = setup();
        idle.hidden();
        vi.advanceTimersByTime(30_000);

        socket.subscribe('KO');
        sockets[1]!.open();
        await Promise.resolve();
        expect(socket.getStatus()).toBe('live');
        vi.advanceTimersByTime(29_999);
        expect(sockets[1]!.readyState).toBe(1);
        vi.advanceTimersByTime(1);

        expect(sockets[1]!.readyState).toBe(3);
        expect(socket.getStatus()).toBe('idle');
        expect(vi.getTimerCount()).toBe(0);
    });

    it('retries a dropped connection at once when the app is seen again before the delay', () => {
        const { socket, sockets, idle } = setup();
        idle.hidden();
        sockets[0]!.onclose?.(undefined as never);
        expect(socket.getStatus()).toBe('reconnecting');

        idle.visible();

        expect(sockets).toHaveLength(2);
    });

    it('closes again the next time the app is hidden for long enough', () => {
        const { sockets, idle } = setup();
        idle.hidden();
        vi.advanceTimersByTime(30_000);
        idle.visible();
        sockets[1]!.open();

        idle.hidden();
        vi.advanceTimersByTime(30_000);

        expect(sockets[1]!.readyState).toBe(3);
    });

    it('leaves the connection alone once disposed', () => {
        const { socket, sockets, idle } = setup();

        idle.hidden();
        idle.dispose();
        vi.advanceTimersByTime(120_000);

        expect(vi.getTimerCount()).toBe(1);
        expect(sockets[0]!.readyState).toBe(1);
        expect(socket.getStatus()).toBe('live');
    });
});
