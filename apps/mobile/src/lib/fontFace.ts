import type { Locale } from '@trading/translations';

export const fonts = {
    body: 'ReadexPro_400Regular',
    displayMedium: 'ReadexPro_500Medium',
    display: 'ReadexPro_600SemiBold'
} as const;

interface Typeface {
    fontFamily?: string | undefined;
    fontWeight?: string | number | undefined;
}

const MEDIUM = 500;
const SEMIBOLD = 600;

function weightOf(fontWeight: Typeface['fontWeight']): number {
    if (fontWeight === 'bold') return SEMIBOLD;
    return Number(fontWeight) || 0;
}

export function localeTypeface(locale: Locale, style: Typeface = {}) {
    if (locale !== 'ar' || style.fontFamily) return undefined;
    const weight = weightOf(style.fontWeight);
    if (weight >= SEMIBOLD) return { fontFamily: fonts.display, fontWeight: 'normal' } as const;
    if (weight >= MEDIUM) return { fontFamily: fonts.displayMedium, fontWeight: 'normal' } as const;
    return { fontFamily: fonts.body, fontWeight: 'normal' } as const;
}
