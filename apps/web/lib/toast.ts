import { motion } from '@trading/tokens';
import { useSyncExternalStore } from 'react';

export interface Toast {
    id: number;
    message: string;
    action?: { label: string; run: () => void };
}

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;
const listeners = new Set<() => void>();

function set(toast: Toast | null) {
    current = toast;
    listeners.forEach((listener) => listener());
}

export function dismissToast() {
    clearTimeout(timer);
    set(null);
}

export function showToast(message: string, action?: Toast['action']) {
    clearTimeout(timer);
    set({ id: nextId++, message, ...(action ? { action } : {}) });
    timer = setTimeout(dismissToast, action ? motion.toastWithActionMs : motion.toastMs);
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function useToast(): Toast | null {
    return useSyncExternalStore(
        subscribe,
        () => current,
        () => null
    );
}
