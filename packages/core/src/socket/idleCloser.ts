import type { MarketSocket } from './marketSocket';

export interface IdleCloserOptions {
    delayMs?: number;
}

type ClosableSocket = Pick<MarketSocket, 'close' | 'retryNow' | 'getStatus' | 'subscribeStatus'>;

export function createIdleCloser(
    { socket }: { socket: ClosableSocket },
    { delayMs = 30_000 }: IdleCloserOptions = {}
) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isHidden = false;

    function cancel() {
        clearTimeout(timer);
        timer = undefined;
    }

    function closeLater() {
        if (!isHidden || timer !== undefined || socket.getStatus() === 'idle') return;
        timer = setTimeout(() => {
            timer = undefined;
            socket.close();
        }, delayMs);
    }

    const stopWatching = socket.subscribeStatus(closeLater);

    return {
        hidden() {
            isHidden = true;
            closeLater();
        },
        visible() {
            isHidden = false;
            cancel();
            socket.retryNow();
        },
        dispose() {
            cancel();
            stopWatching();
        }
    };
}

export type IdleCloser = ReturnType<typeof createIdleCloser>;
