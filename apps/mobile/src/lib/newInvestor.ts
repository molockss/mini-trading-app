import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const KEY = 'newInvestorPreview:v1';
const ON = 'on';
const listeners = new Set<() => void>();
let current = false;

function apply(next: boolean) {
    current = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function parseNewInvestor(raw: string | null): boolean {
    return raw === ON;
}

export async function restoreNewInvestor(): Promise<void> {
    apply(parseNewInvestor(await AsyncStorage.getItem(KEY).catch(() => null)));
}

export function setNewInvestor(next: boolean) {
    apply(next);
    const saved = next ? AsyncStorage.setItem(KEY, ON) : AsyncStorage.removeItem(KEY);
    void saved.catch(() => undefined);
}

export function isNewInvestor(): boolean {
    return current;
}

export function useNewInvestor(): boolean {
    return useSyncExternalStore(subscribe, isNewInvestor);
}
