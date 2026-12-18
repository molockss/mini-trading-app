import type { Quote, ServerError } from '../contracts';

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
