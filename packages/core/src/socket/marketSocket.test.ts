import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Quote, ServerError } from '../contracts';
import type { SocketLike } from './marketSocket';
import { connectionNotice, createMarketSocket } from './marketSocket';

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
    const quotes: Quote[] = [];
    const serverErrors: ServerError[] = [];
    const market = createMarketSocket({
        url: 'ws://test',
        onQuotes: (batch) => quotes.push(...batch),
        onServerError: (error) => serverErrors.push(error),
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
    const resyncs = vi.fn();
    market.onResync(resyncs);
    return { market, sockets, quotes, resyncs, serverErrors, latest: () => sockets.at(-1)! };
}

const aapl = (price: number): Quote => ({ symbol: 'AAPL', price, ts: 1 });
const msft = (price: number): Quote => ({ symbol: 'MSFT', price, ts: 1 });
const ticks = (seq: number, ...quotes: Quote[]) => ({ type: 'ticks', seq, quotes });
const heartbeat = (seq: number) => ({ type: 'heartbeat', seq, ts: 1 });
const unknownSymbol = (symbol: string) => ({
    type: 'error',
    code: 'unknown_symbol',
    message: `Unknown symbol ${symbol}`,
    symbol
});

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

    it('forwards every quote in a frame and drops frames that do not match the contract', () => {
        const { market, latest, quotes } = setup();
        market.subscribe('AAPL');
        market.subscribe('MSFT');
        latest().open();

        latest().receive(ticks(1, { symbol: 'AAPL', price: 25473, ts: 1 }, msft(46820)));
        latest().receive(ticks(2, { symbol: 'AAPL', price: 254.73, ts: 2 }));
        latest().receive('not json');
        latest().receive({ type: 'heartbeat', seq: 1, ts: 3 });

        expect(quotes).toEqual([{ symbol: 'AAPL', price: 25473, ts: 1 }, msft(46820)]);
    });

    it('reconnects with exponential backoff and resubscribes on its own', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(heartbeat(0));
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

        latest().receive(heartbeat(0));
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
        latest().receive({ type: 'heartbeat', seq: 0, ts: 1 });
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

    it('is connecting, not live, on a first connection until the server is heard', () => {
        const { market, latest, resyncs } = setup();
        const statuses: string[] = [];
        market.subscribeStatus(() => statuses.push(market.getStatus()));
        market.subscribe('AAPL');

        latest().open();
        latest().receive({ type: 'error', code: 'bad_message', message: 'nope' });
        expect(market.getStatus()).toBe('connecting');

        latest().receive(ticks(1, aapl(100)));
        expect(statuses).toEqual(['connecting', 'live']);
        expect(resyncs).not.toHaveBeenCalled();
    });

    it('stays reconnecting after silence until a frame arrives on the new connection, then resyncs', () => {
        const { market, sockets, latest, resyncs } = setup();
        const statuses: string[] = [];
        market.subscribe('AAPL');
        latest().open();
        latest().receive(heartbeat(0));
        market.subscribeStatus(() => statuses.push(market.getStatus()));
        vi.advanceTimersByTime(1_000);
        vi.advanceTimersByTime(100);

        latest().open();
        vi.advanceTimersByTime(999);
        expect(market.getStatus()).toBe('reconnecting');
        expect(resyncs).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        vi.advanceTimersByTime(200);
        expect(sockets).toHaveLength(3);

        latest().open();
        latest().receive(heartbeat(0));
        expect(statuses).toEqual(['reconnecting', 'live']);
        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('says since when prices are stale: never while idle, connecting or live, the last frame while reconnecting', () => {
        vi.setSystemTime(1_000_000);
        const { market, latest } = setup();
        expect(market.getStaleSince()).toBeNull();
        market.subscribe('AAPL');
        latest().open();
        expect(market.getStaleSince()).toBeNull();

        latest().receive(heartbeat(0));
        vi.advanceTimersByTime(400);
        latest().receive(ticks(1, aapl(100)));
        expect(market.getStaleSince()).toBeNull();

        vi.advanceTimersByTime(1_000);
        expect(market.getStatus()).toBe('reconnecting');
        expect(market.getStaleSince()).toBe(1_000_400);

        vi.advanceTimersByTime(100);
        latest().open();
        expect(market.getStaleSince()).toBe(1_000_400);
        latest().receive(heartbeat(0));
        expect(market.getStaleSince()).toBeNull();

        market.close();
        expect(market.getStaleSince()).toBeNull();
    });

    it('admits it is not live when a server opens the connection but never sends, with no stale time to give', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        vi.advanceTimersByTime(999);
        expect(market.getStatus()).toBe('connecting');

        vi.advanceTimersByTime(1);
        expect(market.getStatus()).toBe('reconnecting');
        expect(market.getStaleSince()).toBeNull();

        vi.advanceTimersByTime(100);
        latest().open();
        vi.advanceTimersByTime(1_000);
        expect(sockets).toHaveLength(2);
        expect(market.getStatus()).toBe('reconnecting');
        expect(market.getStaleSince()).toBeNull();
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

    it('leaves a connection attempt in flight alone when asked to retry, and the watchdog replaces a stuck one', () => {
        const { market, sockets } = setup();
        market.subscribe('AAPL');

        market.retryNow();
        market.retryNow();
        expect(sockets).toHaveLength(1);
        expect(market.getStatus()).toBe('connecting');

        vi.advanceTimersByTime(1_000);
        expect(sockets[0]!.readyState).toBe(3);
        market.retryNow();
        expect(sockets).toHaveLength(2);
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
        latest().receive(heartbeat(0));
        latest().close();

        expect(statuses).toEqual(['connecting', 'live', 'reconnecting']);
    });

    it('coalesces a burst of scrolling into one subscribe and one unsubscribe frame', async () => {
        const { market, latest } = setup();
        const rows = ['AA', 'AB', 'AC', 'AD', 'AE', 'AF'];
        const releases = new Map(rows.slice(0, 4).map((row) => [row, market.subscribe(row)]));
        latest().open();
        latest().sent.length = 0;

        for (let pass = 0; pass < 50; pass += 1) {
            releases.get('AA')!();
            releases.set('AA', market.subscribe('AA'));
        }
        releases.get('AA')!();
        releases.get('AB')!();
        market.subscribe('AE');
        market.subscribe('AF');
        await Promise.resolve();

        expect(latest().sent).toEqual([
            { type: 'unsubscribe', symbols: ['AA', 'AB'] },
            { type: 'subscribe', symbols: ['AE', 'AF'] }
        ]);
    });

    it('fires no resync on a clean stream', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();

        latest().receive(heartbeat(0));
        latest().receive(ticks(1, aapl(100)));
        latest().receive(ticks(2, aapl(101)));
        latest().receive(heartbeat(2));
        latest().receive(ticks(3, aapl(102)));
        vi.advanceTimersByTime(500);

        expect(resyncs).not.toHaveBeenCalled();
    });

    it('detects a missing frame mid-stream, resubscribes and fires one resync', () => {
        const { market, latest, quotes, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(1, aapl(100)));
        latest().sent.length = 0;

        latest().receive(ticks(3, aapl(102)));

        expect(resyncs).toHaveBeenCalledTimes(1);
        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL'] }]);
        expect(quotes.at(-1)).toEqual(aapl(102));

        latest().receive(ticks(4, aapl(103)));
        latest().receive(heartbeat(4));
        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('detects a gap that only the heartbeat reveals', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(1, aapl(100)));

        latest().receive(heartbeat(2));
        expect(resyncs).toHaveBeenCalledTimes(1);

        latest().receive(ticks(3, aapl(101)));
        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('fires one resync after a reconnect and none on the first connection', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(1, aapl(100)));
        latest().receive(ticks(2, aapl(101)));
        expect(resyncs).not.toHaveBeenCalled();

        latest().close();
        vi.advanceTimersByTime(100);
        latest().open();
        latest().receive(ticks(1, aapl(102)));
        latest().receive(heartbeat(1));

        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('fires one resync when a dead peer never acknowledges the close', () => {
        const { market, sockets, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(1, aapl(100)));
        latest().hangsOnClose = true;

        vi.advanceTimersByTime(1_000);
        vi.advanceTimersByTime(100);
        expect(sockets).toHaveLength(2);
        sockets[0]!.receive(ticks(5, aapl(999)));
        expect(resyncs).not.toHaveBeenCalled();

        latest().open();
        latest().receive(ticks(1, aapl(101)));
        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('stops telling a listener about resyncs once it unsubscribes', () => {
        const { market, latest } = setup();
        const listener = vi.fn();
        const stop = market.onResync(listener);
        market.subscribe('AAPL');
        latest().open();

        stop();
        latest().receive(ticks(2, aapl(100)));

        expect(listener).not.toHaveBeenCalled();
    });

    it('coalesces a burst of gaps into one resync now and one when the window ends', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();

        for (let seq = 2; seq <= 20; seq += 2) {
            latest().receive(ticks(seq, aapl(seq)));
            vi.advanceTimersByTime(100);
        }
        expect(resyncs).toHaveBeenCalledTimes(1);

        vi.advanceTimersByTime(999);
        expect(resyncs).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(1);
        expect(resyncs).toHaveBeenCalledTimes(2);

        vi.advanceTimersByTime(10_000);
        expect(resyncs).toHaveBeenCalledTimes(2);
    });

    it('never loses the last gap of a burst', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(2, aapl(100)));
        vi.advanceTimersByTime(1_900);

        latest().receive(ticks(4, aapl(101)));
        expect(resyncs).toHaveBeenCalledTimes(1);

        vi.advanceTimersByTime(100);
        expect(resyncs).toHaveBeenCalledTimes(2);
    });

    it('fires a resync straight away once the window has passed', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(2, aapl(100)));
        vi.advanceTimersByTime(900);
        latest().receive(heartbeat(2));
        vi.advanceTimersByTime(900);
        latest().receive(heartbeat(2));
        vi.advanceTimersByTime(200);

        latest().receive(ticks(4, aapl(101)));

        expect(resyncs).toHaveBeenCalledTimes(2);
    });

    it('holds a reconnect resync that lands inside the window of an earlier gap', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(heartbeat(0));
        latest().receive(ticks(2, aapl(100)));
        expect(resyncs).toHaveBeenCalledTimes(1);

        latest().close();
        vi.advanceTimersByTime(100);
        latest().open();
        latest().receive(heartbeat(0));
        expect(resyncs).toHaveBeenCalledTimes(1);

        vi.advanceTimersByTime(1_900);
        expect(resyncs).toHaveBeenCalledTimes(2);
    });

    it('reports server errors to the option and to listeners until they unsubscribe', () => {
        const { market, latest, serverErrors } = setup();
        const listener = vi.fn();
        const stop = market.onServerError(listener);
        market.subscribe('AAPL');
        latest().open();

        const error = { type: 'error', code: 'too_many_symbols', message: 'At most 500' };
        latest().receive(error);
        expect(serverErrors).toEqual([error]);
        expect(listener).toHaveBeenCalledWith(error);

        stop();
        latest().receive(error);
        expect(serverErrors).toHaveLength(2);
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('does not treat an error frame as a gap or as proof of life', () => {
        const { market, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(1, aapl(100)));

        latest().receive(unknownSymbol('NOPE'));
        latest().receive(ticks(2, aapl(101)));

        expect(resyncs).not.toHaveBeenCalled();
    });

    it('stops assuming a symbol is subscribed once the server rejects it', async () => {
        const { market, latest, serverErrors } = setup();
        const release = market.subscribe('NOPE');
        market.subscribe('AAPL');
        latest().open();
        latest().receive(unknownSymbol('NOPE'));
        expect(serverErrors).toHaveLength(1);
        latest().sent.length = 0;

        market.subscribe('MSFT');
        await Promise.resolve();
        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['MSFT'] }]);

        latest().receive(ticks(2, aapl(100)));
        expect(latest().sent.at(-1)).toEqual({ type: 'subscribe', symbols: ['AAPL', 'MSFT'] });
        latest().sent.length = 0;

        release();
        await Promise.resolve();
        expect(latest().sent).toEqual([]);

        market.subscribe('NOPE');
        await Promise.resolve();
        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['NOPE'] }]);
    });

    it('asks again for a rejected symbol on a new connection', () => {
        const { market, latest } = setup();
        market.subscribe('NOPE');
        latest().open();
        latest().receive(unknownSymbol('NOPE'));

        latest().close();
        vi.advanceTimersByTime(100);
        latest().open();

        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['NOPE'] }]);
    });

    const names = (count: number) =>
        Array.from({ length: count }, (_, index) =>
            String.fromCharCode(65 + Math.floor(index / 26), 65 + (index % 26))
        );
    const sentSymbols = (socket: FakeSocket, type: string) =>
        (socket.sent as { type: string; symbols: string[] }[])
            .filter((frame) => frame.type === type)
            .flatMap((frame) => frame.symbols);

    it('asks the server for no more symbols than one connection may hold', () => {
        const { market, latest } = setup();
        const wanted = names(510);
        wanted.forEach((symbol) => market.subscribe(symbol));
        latest().open();

        expect(sentSymbols(latest(), 'subscribe')).toEqual(wanted.slice(0, 500));
    });

    it('subscribes the symbols it held back as soon as others are released', async () => {
        const { market, latest } = setup();
        const wanted = names(510);
        const releases = wanted.map((symbol) => market.subscribe(symbol));
        latest().open();
        latest().sent.length = 0;

        releases.slice(0, 100).forEach((release) => release());
        await Promise.resolve();

        expect(latest().sent[0]).toEqual({ type: 'unsubscribe', symbols: wanted.slice(0, 100) });
        expect(sentSymbols(latest(), 'subscribe')).toEqual(wanted.slice(500));
    });

    it('asks again for symbols the server refused for being over its cap', async () => {
        const { market, latest, serverErrors } = setup();
        const release = market.subscribe('AAPL');
        market.subscribe('MSFT');
        market.subscribe('TSLA');
        latest().open();
        latest().receive(heartbeat(0));
        latest().receive({
            type: 'error',
            code: 'too_many_symbols',
            message: 'At most 1 subscriptions',
            symbols: ['MSFT', 'TSLA']
        });
        expect(serverErrors).toHaveLength(1);
        expect(market.getStatus()).toBe('live');
        latest().sent.length = 0;

        release();
        await Promise.resolve();

        expect(latest().sent).toEqual([
            { type: 'unsubscribe', symbols: ['AAPL'] },
            { type: 'subscribe', symbols: ['MSFT', 'TSLA'] }
        ]);
    });

    it('asks again for refused symbols on a new connection', () => {
        const { market, latest } = setup();
        market.subscribe('AAPL');
        market.subscribe('MSFT');
        latest().open();
        latest().receive({
            type: 'error',
            code: 'too_many_symbols',
            message: 'At most 1 subscriptions',
            symbols: ['MSFT']
        });

        latest().close();
        vi.advanceTimersByTime(100);
        latest().open();

        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
    });

    it('waits out two missed 5 s heartbeats before reconnecting, so one late beat is not an outage', () => {
        const sockets: FakeSocket[] = [];
        const market = createMarketSocket({
            url: 'ws://test',
            onQuotes: () => undefined,
            createSocket: () => {
                const socket = new FakeSocket();
                sockets.push(socket);
                return socket;
            }
        });
        market.subscribe('AAPL');
        sockets[0]!.open();
        sockets[0]!.receive(heartbeat(0));

        vi.advanceTimersByTime(9_000);
        sockets[0]!.receive(heartbeat(0));
        vi.advanceTimersByTime(12_499);
        expect(market.getStatus()).toBe('live');

        vi.advanceTimersByTime(1);
        expect(market.getStatus()).toBe('reconnecting');
    });

    it('closes the connection, stops every timer and goes idle', () => {
        const { market, sockets, latest } = setup();
        const statuses: string[] = [];
        market.subscribeStatus(() => statuses.push(market.getStatus()));
        market.subscribe('AAPL');
        latest().open();
        const open = latest();

        market.close();

        expect(open.readyState).toBe(3);
        expect(open.onmessage).toBeNull();
        expect(statuses.at(-1)).toBe('idle');
        expect(vi.getTimerCount()).toBe(0);
        vi.advanceTimersByTime(60_000);
        expect(sockets).toHaveLength(1);
        expect(market.getStatus()).toBe('idle');
    });

    it('cancels a pending reconnect and a pending resync when closed', () => {
        const { market, sockets, latest, resyncs } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(ticks(2, aapl(100)));
        latest().receive(ticks(4, aapl(101)));
        expect(resyncs).toHaveBeenCalledTimes(1);
        latest().close();
        expect(market.getStatus()).toBe('reconnecting');

        market.close();
        vi.advanceTimersByTime(60_000);

        expect(sockets).toHaveLength(1);
        expect(resyncs).toHaveBeenCalledTimes(1);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('connects again after a close as soon as something subscribes', () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(heartbeat(0));
        market.close();

        market.subscribe('MSFT');
        latest().open();
        latest().receive(heartbeat(0));

        expect(sockets).toHaveLength(2);
        expect(market.getStatus()).toBe('live');
        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
    });

    it('sends old and new symbols once each on the one connection opened after a close', async () => {
        const { market, sockets, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        market.close();

        market.subscribe('MSFT');
        market.subscribe('MSFT');
        await Promise.resolve();
        latest().open();
        await Promise.resolve();

        expect(sockets).toHaveLength(2);
        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
    });

    it('reconnects on retryNow after a close with the symbols still held, each sent once', async () => {
        const { market, sockets, latest, resyncs } = setup();
        market.subscribe('AAPL');
        market.subscribe('MSFT');
        latest().open();
        latest().receive(heartbeat(0));
        market.close();

        market.retryNow();
        expect(market.getStatus()).toBe('connecting');
        latest().open();
        latest().receive(heartbeat(0));
        await Promise.resolve();

        expect(sockets).toHaveLength(2);
        expect(market.getStatus()).toBe('live');
        expect(latest().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
        expect(resyncs).toHaveBeenCalledTimes(1);
    });

    it('stays idle on retryNow after a close when nothing is held', () => {
        const { market, sockets, latest } = setup();
        const release = market.subscribe('AAPL');
        latest().open();
        market.close();
        release();

        market.retryNow();

        expect(sockets).toHaveLength(1);
        expect(market.getStatus()).toBe('idle');
    });
});

describe('connectionNotice', () => {
    it('has something to say only while connecting or reconnecting', () => {
        expect(connectionNotice('connecting')).toBe('connecting');
        expect(connectionNotice('reconnecting')).toBe('reconnecting');
        expect(connectionNotice('live')).toBeUndefined();
    });

    it('treats a connection closed on purpose as nothing to report, then as connecting', () => {
        vi.useFakeTimers();
        const { market, latest } = setup();
        market.subscribe('AAPL');
        latest().open();
        latest().receive(heartbeat(0));

        market.close();
        expect(connectionNotice(market.getStatus())).toBeUndefined();

        market.retryNow();
        expect(connectionNotice(market.getStatus())).toBe('connecting');
        latest().open();
        latest().receive(heartbeat(0));
        expect(connectionNotice(market.getStatus())).toBeUndefined();
        vi.useRealTimers();
    });
});
