import { useSyncExternalStore } from 'react';
import { vi } from 'vitest';

const listeners = new Set<() => void>();
const replaceState = window.history.replaceState.bind(window.history);

window.history.replaceState = (...state) => {
    replaceState(...state);
    listeners.forEach((listener) => listener());
};

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export const router = { push: vi.fn<(href: string) => void>() };

export function useSearchParams() {
    return new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search));
}

export function visit(url: string) {
    window.history.replaceState(null, '', url);
}
