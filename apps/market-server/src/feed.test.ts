import type { Quote } from '@trading/core';
import { serverMessageSchema } from '@trading/core';
import { describe, expect, it } from 'vitest';
import type { Connection, FeedSocket } from './feed';
import { MAX_BUFFERED_BYTES, flushConnection } from './feed';

class FakeSocket implements FeedSocket {
    readonly OPEN = 1;
    readyState = 1;
    bufferedAmount = 0;
    frames: unknown[] = [];

    send(data: string) {
        this.frames.push(serverMessageSchema.parse(JSON.parse(data)));
    }
}

function setup(symbols: string[]) {
    const prices = new Map<string, number>(symbols.map((symbol) => [symbol, 100]));
    const socket = new FakeSocket();
    const connection: Connection = { symbols: new Set(symbols), fresh: new Set(), seq: 0 };
    const quote = (symbol: string): Quote => ({ symbol, price: prices.get(symbol)!, ts: 1 });
    let drop = false;
    const flush = (...moved: string[]) =>
        flushConnection(socket, connection, {
            moved: new Set(moved),
            quote,
            shouldDrop: () => drop,
            maxBufferedBytes: 1_000
        });
    return {
        socket,
        connection,
        prices,
        flush,
        dropNext: (next: boolean) => {
            drop = next;
        }
    };
}

describe('flushing one connection', () => {
    it('sends what moved, one quote per symbol, and counts the frame', () => {
        const { socket, connection, flush } = setup(['AAPL', 'MSFT', 'KO']);

        expect(flush('AAPL', 'KO', 'TSLA')).toBe('sent');

        expect(connection.seq).toBe(1);
        expect(socket.frames).toEqual([
            {
                type: 'ticks',
                seq: 1,
                quotes: [
                    { symbol: 'AAPL', price: 100, ts: 1 },
                    { symbol: 'KO', price: 100, ts: 1 }
                ]
            }
        ]);
    });

    it('sends nothing and keeps the sequence when nothing moved', () => {
        const { socket, connection, flush } = setup(['AAPL']);

        expect(flush('TSLA')).toBe('idle');

        expect(connection.seq).toBe(0);
        expect(socket.frames).toEqual([]);
    });

    it('skips a client whose buffer is over the limit without using a sequence number', () => {
        const { socket, connection, flush } = setup(['AAPL', 'MSFT']);
        flush('AAPL');
        socket.bufferedAmount = 1_001;

        expect(flush('AAPL')).toBe('skipped');
        expect(flush('MSFT')).toBe('skipped');

        expect(connection.seq).toBe(1);
        expect(socket.frames).toHaveLength(1);
    });

    it('sends the latest price of everything it skipped once the client catches up', () => {
        const { socket, connection, prices, flush } = setup(['AAPL', 'MSFT', 'KO']);
        flush('AAPL');
        socket.bufferedAmount = 1_001;
        prices.set('AAPL', 101);
        flush('AAPL');
        prices.set('AAPL', 102);
        prices.set('MSFT', 201);
        flush('AAPL', 'MSFT');

        socket.bufferedAmount = 1_000;
        expect(flush()).toBe('sent');

        expect(connection.seq).toBe(2);
        expect(socket.frames.at(-1)).toEqual({
            type: 'ticks',
            seq: 2,
            quotes: [
                { symbol: 'AAPL', price: 102, ts: 1 },
                { symbol: 'MSFT', price: 201, ts: 1 }
            ]
        });
        expect(flush()).toBe('idle');
    });

    it('forgets a skipped symbol the client has since unsubscribed from', () => {
        const { socket, connection, flush } = setup(['AAPL', 'MSFT']);
        socket.bufferedAmount = 1_001;
        flush('AAPL', 'MSFT');
        connection.symbols.delete('MSFT');

        socket.bufferedAmount = 0;
        flush();

        expect(socket.frames).toEqual([
            { type: 'ticks', seq: 1, quotes: [{ symbol: 'AAPL', price: 100, ts: 1 }] }
        ]);
    });

    it('still uses a sequence number for a frame chaos drops, so the client sees the gap', () => {
        const { socket, connection, flush, dropNext } = setup(['AAPL']);
        dropNext(true);

        expect(flush('AAPL')).toBe('dropped');

        expect(connection.seq).toBe(1);
        expect(socket.frames).toEqual([]);
    });

    it('allows one megabyte of backlog by default', () => {
        expect(MAX_BUFFERED_BYTES).toBe(1_000_000);
    });
});
