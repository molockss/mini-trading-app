import type { MarketSocket } from './marketSocket';

export interface IdleCloserOptions {
    delayMs?: number;
}

export function createIdleCloser(
    client: { socket: Pick<MarketSocket, 'close' | 'retryNow'> },
    { delayMs = 30_000 }: IdleCloserOptions = {}
) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    function cancel() {
        clearTimeout(timer);
        timer = undefined;
    }

    return {
        hidden() {
            if (timer !== undefined || closed) return;
            timer = setTimeout(() => {
                timer = undefined;
                closed = true;
                client.socket.close();
            }, delayMs);
        },
        visible() {
            cancel();
            if (!closed) return;
            closed = false;
            client.socket.retryNow();
        },
        dispose: cancel
    };
}

export type IdleCloser = ReturnType<typeof createIdleCloser>;
