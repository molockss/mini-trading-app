import { createListeners } from './listeners';

export function createResyncAnnouncer(throttleMs: number) {
    const listeners = createListeners();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastAt = -Infinity;

    function fire() {
        timer = undefined;
        lastAt = Date.now();
        listeners.emit();
    }

    return {
        onResync: listeners.add,
        announce() {
            if (timer !== undefined) return;
            const wait = lastAt + throttleMs - Date.now();
            if (wait > 0) timer = setTimeout(fire, wait);
            else fire();
        },
        cancel() {
            clearTimeout(timer);
            timer = undefined;
        }
    };
}
