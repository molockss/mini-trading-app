import type { Quote, ServerMessage } from '@trading/core';

export const MAX_BUFFERED_BYTES = 1_000_000;

export interface FeedSocket {
    readonly readyState: number;
    readonly OPEN: number;
    readonly bufferedAmount: number;
    send(data: string): void;
}

export interface Connection {
    symbols: Set<string>;
    fresh: Set<string>;
    seq: number;
}

export interface FlushContext {
    moved: ReadonlySet<string>;
    quote(symbol: string): Quote;
    shouldDrop(): boolean;
    maxBufferedBytes?: number;
}

export type FlushOutcome = 'idle' | 'skipped' | 'dropped' | 'sent';

export function sendMessage(socket: FeedSocket, message: ServerMessage) {
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
}

export function flushConnection(
    socket: FeedSocket,
    connection: Connection,
    { moved, quote, shouldDrop, maxBufferedBytes = MAX_BUFFERED_BYTES }: FlushContext
): FlushOutcome {
    const due = [...connection.symbols].filter(
        (symbol) => moved.has(symbol) || connection.fresh.has(symbol)
    );
    connection.fresh.clear();
    if (due.length === 0) return 'idle';
    if (socket.bufferedAmount > maxBufferedBytes) {
        due.forEach((symbol) => connection.fresh.add(symbol));
        return 'skipped';
    }
    connection.seq += 1;
    if (shouldDrop()) return 'dropped';
    sendMessage(socket, { type: 'ticks', seq: connection.seq, quotes: due.map(quote) });
    return 'sent';
}
