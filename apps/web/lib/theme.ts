import type { ThemeName } from '@trading/tokens';
import { useSyncExternalStore } from 'react';

import { THEME_KEY as KEY } from './themeScript';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function resolve(): ThemeName {
    const forced = document.documentElement.dataset.theme;
    if (forced === 'light' || forced === 'dark') return forced;
    return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

function subscribe(listener: () => void) {
    const media = window.matchMedia(DARK_QUERY);
    const observer = new MutationObserver(listener);
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme']
    });
    media.addEventListener('change', listener);
    return () => {
        observer.disconnect();
        media.removeEventListener('change', listener);
    };
}

export function useResolvedTheme(): ThemeName {
    return useSyncExternalStore(subscribe, resolve, () => 'light');
}

export function applyStoredTheme() {
    try {
        const stored = localStorage.getItem(KEY);
        if (stored === 'light' || stored === 'dark') {
            document.documentElement.dataset.theme = stored;
        }
    } catch {
        return;
    }
}

export function setTheme(theme: ThemeName) {
    document.documentElement.dataset.theme = theme;
    try {
        localStorage.setItem(KEY, theme);
    } catch {
        return;
    }
}
