import type { Locale } from '@trading/translations';
import { DEFAULT_LOCALE, parseLocale } from '@trading/translations';

export const APPEARANCES = ['system', 'light', 'dark'] as const;
export type AppearancePreference = (typeof APPEARANCES)[number];

export function resolveLocale(
    saved: string | null,
    deviceTags: readonly (string | null | undefined)[]
): Locale {
    const device = deviceTags.map(parseLocale).find((locale) => locale !== undefined);
    return parseLocale(saved) ?? device ?? DEFAULT_LOCALE;
}

export function parseAppearance(raw: string | null): AppearancePreference {
    return APPEARANCES.find((appearance) => appearance === raw) ?? 'system';
}
