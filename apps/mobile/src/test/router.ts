import { useSyncExternalStore } from 'react';
import { vi } from 'vitest';

export const router = {
    push: vi.fn(),
    navigate: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    setParams: vi.fn(),
    canGoBack: vi.fn(() => false)
};

let params: Record<string, string> = {};

export function setParams(next: Record<string, string>) {
    params = next;
}

export function useLocalSearchParams() {
    return params;
}

let focused = true;
const watchers = new Set<() => void>();

export function setFocused(next: boolean) {
    focused = next;
    watchers.forEach((notify) => notify());
}

function watchFocus(notify: () => void) {
    watchers.add(notify);
    return () => watchers.delete(notify);
}

export function useIsFocused() {
    return useSyncExternalStore(watchFocus, () => focused);
}
