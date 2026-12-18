import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMarketClient } from './client';

class StubWebSocket {
    static opened: StubWebSocket[] = [];
    readyState = 0;
    onopen: (() => void) | null = null;
    onmessage: (() => void) | null = null;
    onclose: (() => void) | null = null;
    onerror: (() => void) | null = null;
    closed = false;

    constructor(readonly url: string) {
        StubWebSocket.opened.push(this);
    }
    send() {}
    close() {
        this.closed = true;
    }
}

const storage = { read: async () => [], write: async () => undefined };

afterEach(() => {
    StubWebSocket.opened = [];
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('market client', () => {
    it('closes its connection and leaves no timer behind, for logout and tests', () => {
        vi.useFakeTimers();
        vi.stubGlobal('WebSocket', StubWebSocket);
        const client = createMarketClient({ apiUrl: 'http://api', wsUrl: 'ws://feed', storage });
        client.socket.subscribe('AAPL');
        expect(StubWebSocket.opened.map((socket) => socket.url)).toEqual(['ws://feed']);

        client.close();

        expect(StubWebSocket.opened[0]!.closed).toBe(true);
        expect(client.socket.getStatus()).toBe('idle');
        expect(vi.getTimerCount()).toBe(0);
    });

    it('can be closed before anything subscribed', () => {
        vi.stubGlobal('WebSocket', StubWebSocket);
        const client = createMarketClient({ apiUrl: 'http://api', wsUrl: 'ws://feed', storage });

        client.close();

        expect(StubWebSocket.opened).toEqual([]);
        expect(client.socket.getStatus()).toBe('idle');
    });
});
