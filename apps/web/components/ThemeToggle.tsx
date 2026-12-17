'use client';

import { setTheme, useResolvedTheme } from '@/lib/theme';
import { MoonIcon, SunIcon } from './icons';

export function ThemeToggle() {
    const theme = useResolvedTheme();
    const next = theme === 'dark' ? 'light' : 'dark';

    return (
        <button
            type="button"
            onClick={() => setTheme(next)}
            aria-label={`Switch to ${next} theme`}
            className="flex size-11 items-center justify-center rounded-full text-text-weak hover:bg-surface-sunken hover:text-text"
        >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
    );
}
