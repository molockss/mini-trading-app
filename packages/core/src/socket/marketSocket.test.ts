import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tick } from '../contracts';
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
    hangsOnClose = false;
    close() {
        if (this.readyState === 3) return;
        this.readyState = 3;
        if (!this.hangsOnClose) this.onclose?.(undefined as never);
    }
    open() {
        this.readyState = 1;
        this.onopen?.(undefined as never);
    }
    receive(message: unknown) {
        this.onmessage?.({ data: typeof message === 'string' ? message : JSON.stringify(message) });
    }
}

function setup() {
    const sockets: FakeSocket[] = [];
    const ticks: Tick[] = [];
    const market = createMarketSocket({
        url: 'ws://test',
        onTick: (tick) => ticks.push(tick),
        createSocket: () => {
            const socket = new FakeSocket();
            sockets.push(socket);
            return socket;
        },
        silenceTimeoutMs: 1_000,
        backoffBaseMs: 100,
        backoffMaxMs: 800,
        random: () => 1
    });
    return { market, sockets, ticks, latest: () => sockets.at(-1)! };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('market socket', () => {
    it('opens one connection no matter how many subscribers there are', async () => {
        const { market, sockets } = setup();
        market.subscribe('AAPL');
        market.subscribe('MSFT');
        market.subscribe('AAPL');
        await Promise.resolve();

        expect(sockets).toHaveLength(1);
    });

    it('sends one subscribe frame for the symbols requested in the same tick', async () => {
        const { market, latest } = setup();
        market.subscribe('AAPL');
        market.subscribe('MSFT');
        latest().open();

        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
    });

    it('unsubscribes from the server only when the last subscriber leaves', async () => {
        const { market, latest } = setup();
        const first = market.subscribe('AAPL');
        const second = market.subscribe('AAPL');
        latest().open();
        latest().sent.length = 0;

        first();
        await Promise.resolve();
        expect(latest().sent).toEqual([]);

        second();
        second();
        await Promise.resolve();
        expect(latest().sent).toEqual([{ type: 'unsubscribe', symbols: ['AAPL'] }]);
    });

    it('sends nothing when a symbol is released and re-acquired in the same tick', async () => {
        const { market, latest } = setup();
        const release = market.subscribe('AAPL');
        latest().open();
        latest().sent.length = 0;

        release();
        market.subscribe('AAPL');
        await Promise.resolve();

        expect(latest().sent).toEqual([]);
    });

    it('forwards valid ticks and drops anything that does not match the contract', () => {
        const { market, latest, ticks } = setup();
        market.subscribe('AAPL');
        latest().open();

        latest().receive({ type: 'tick', symbol: 'AAPL', price: 25473, ts: 1 });
        latest().receive({ type: 'tick', symbol: 'AAPL', price: 254.73, ts: 2 });
        latest().receive('not json');
        latest().receive({ type: 'heartbeat', ts: 3 });

        expect(ticks).toEqual([{ type: 'tick', symbol: 'AAPL', price: 25473, ts: 1 }]);
    });

    it('reconnects with exponential backoff and resubscribes on its own', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        expect(market.getStatus()).toBe('live');

        latest().close();
        expect(market.getStatus()).toBe('reconnecting');

        vi.advanceTimersByTime(99);
        expect(sockets).toHaveLength(1);
        vi.advanceTimersByTime(1);
        expect(sockets).toHaveLength(2);

        latest().close();
        vi.advanceTimersByTime(199);
        expect(sockets).toHaveLength(2);
        vi.advanceTimersByTime(1);
        expect(sockets).toHaveLength(3);

        latest().open();
        expect(market.getStatus()).toBe('live');
        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL'] }]);
    });

    it('caps the backoff delay', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        for (let failures = 0; failures < 6; failures += 1) {
            latest().close();
            vi.advanceTimersByTime(800);
        }

        expect(sockets).toHaveLength(7);
    });

    it('treats a silent connection as dead and reconnects', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();

        vi.advanceTimersByTime(900);
        latest().receive({ type: 'heartbeat', ts: 1 });
        vi.advanceTimersByTime(900);
        expect(market.getStatus()).toBe('live');

        vi.advanceTimersByTime(100);
        expect(market.getStatus()).toBe('reconnecting');
        vi.advanceTimersByTime(100);
        expect(sockets).toHaveLength(2);
    });

    it('retries immediately when asked, for example when the device comes back online', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().close();

        market.retryNow();

        expect(sockets).toHaveLength(2);
    });

    it('goes idle when the connection drops with no subscribers and connects again on demand', async () => {
        const { market, sockets, latest } = setup();
        const release = market.subscribe('AAPL');
        latest().open();
        latest().close();
        vi.advanceTimersByTime(100);
        latest().open();

        release();
        await Promise.resolve();
        latest().close();
        expect(market.getStatus()).toBe('idle');
        vi.advanceTimersByTime(10_000);
        expect(sockets).toHaveLength(2);

        market.subscribe('MSFT');
        expect(sockets).toHaveLength(3);
    });

    it('does not wait for a dead peer to acknowledge the close', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().hangsOnClose = true;

        vi.advanceTimersByTime(1_000);
        expect(market.getStatus()).toBe('reconnecting');
        vi.advanceTimersByTime(100);
        expect(sockets).toHaveLength(2);
    });

    it('does not claim to be live again after silence until a heartbeat arrives', () => {
        const { market, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        vi.advanceTimersByTime(1_000);
        vi.advanceTimersByTime(100);

        latest().open();
        latest().receive({ type: 'tick', symbol: 'AAPL', price: 100, ts: 1 });
        expect(market.getStatus()).toBe('reconnecting');

        latest().receive({ type: 'heartbeat', ts: 2 });
        expect(market.getStatus()).toBe('live');
    });

    it('gives up on a connection attempt that never opens', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().hangsOnClose = true;

        vi.advanceTimersByTime(1_000);
        expect(market.getStatus()).toBe('reconnecting');
        vi.advanceTimersByTime(100);
        expect(sockets).toHaveLength(2);
    });

    it('keeps backing off when the server accepts and immediately drops', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().close();
        vi.advanceTimersByTime(100);
        latest().open();
        latest().close();

        vi.advanceTimersByTime(199);
        expect(sockets).toHaveLength(2);
        vi.advanceTimersByTime(1);
        expect(sockets).toHaveLength(3);
    });

    it('replaces a stuck connection attempt when asked to retry', () => {
        const { market, sockets } = setup();
        market.subscribe('AAPL');

        market.retryNow();

        expect(sockets).toHaveLength(2);
        expect(sockets[0]!.readyState).toBe(3);
    });

    it('splits large subscriptions into frames the contract allows', () => {
        const { market, latest } = setup();
        const symbols = Array.from({ length: 150 }, (_, index) =>
            String.fromCharCode(65 + Math.floor(index / 26), 65 + (index % 26))
        );
        symbols.forEach((symbol) => market.subscribe(symbol));
        latest().open();

        const frames = latest().sent as Array<{ symbols: string[] }>;
        expect(frames.map((frame) => frame.symbols.length)).toEqual([100, 50]);
    });

    it('notifies status listeners on every transition', () => {
        const { market, latest } = setup();
        const statuses: string[] = [];
        market.subscribeStatus(() => statuses.push(market.getStatus()));
        market.subscribe('AAPL');
        latest().open();
        latest().close();

        expect(statuses).toEqual(['connecting', 'live', 'reconnecting']);
    });
});
