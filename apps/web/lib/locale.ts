import 'server-only';
import type { Locale, Translate } from '@trading/translations';
import { DEFAULT_LOCALE, createTranslator, parseLocale } from '@trading/translations';
import { cookies, headers } from 'next/headers';
import { LOCALE_COOKIE } from './localeCookie';

export async function getLocale(): Promise<Locale> {
    const stored = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
    if (stored) return stored;
    const preferred = (await headers()).get('accept-language')?.split(',')[0];
    return parseLocale(preferred) ?? DEFAULT_LOCALE;
}

export async function getTranslator(): Promise<Translate> {
    return createTranslator(await getLocale());
}
