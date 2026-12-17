import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';
import type { AppearancePreference } from './preferences';
import { parseAppearance } from './preferences';

const KEY = 'appearance:v1';
const listeners = new Set<() => void>();
let current: AppearancePreference = 'system';

function apply(next: AppearancePreference) {
    current = next;
    Appearance.setColorScheme(next === 'system' ? 'auto' : next);
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export async function restoreAppearance(): Promise<void> {
    const saved = parseAppearance(await AsyncStorage.getItem(KEY).catch(() => null));
    if (saved !== 'system') apply(saved);
}

export function setAppearance(next: AppearancePreference) {
    apply(next);
    void AsyncStorage.setItem(KEY, next).catch(() => undefined);
}

export function useAppearance(): AppearancePreference {
    return useSyncExternalStore(subscribe, () => current);
}
