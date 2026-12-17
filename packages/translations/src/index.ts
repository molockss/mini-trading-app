import ar from '../messages/ar.json';
import en from '../messages/en.json';

export const LOCALES = ['en', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

type Catalogue = typeof en;
type Paths<T> = {
    [K in keyof T & string]: T[K] extends string ? K : `${K}.${Paths<T[K]>}`;
}[keyof T & string];

export type MessageKey = Paths<Catalogue>;
export type MessageValues = Record<string, string | number>;
export type Translate = (key: MessageKey, values?: MessageValues) => string;

const catalogues: Record<Locale, Catalogue> = { en, ar };
const DATE_LOCALES: Record<Locale, string> = { en: 'en-US', ar: 'ar-AE-u-nu-latn' };

function flatten(node: object, prefix = ''): Record<string, string> {
    return Object.entries(node).reduce<Record<string, string>>((flat, [key, value]) => {
        const path = prefix ? `${prefix}.${key}` : key;
        return typeof value === 'string'
            ? { ...flat, [path]: value }
            : { ...flat, ...flatten(value as object, path) };
    }, {});
}

export const messages = {
    en: flatten(catalogues.en),
    ar: flatten(catalogues.ar)
} as Record<Locale, Record<MessageKey, string>>;

export function parseLocale(tag: string | null | undefined): Locale | undefined {
    const language = tag?.trim().toLowerCase().split(/[-_]/)[0];
    return LOCALES.find((locale) => locale === language);
}

export function directionOf(locale: Locale): 'ltr' | 'rtl' {
    return locale === 'ar' ? 'rtl' : 'ltr';
}

export function dateLocale(locale: Locale): string {
    return DATE_LOCALES[locale];
}

export function otherLocale(locale: Locale): Locale {
    return locale === 'ar' ? 'en' : 'ar';
}

const FIRST_STRONG_ISOLATE = '\u2068';
const POP_ISOLATE = '\u2069';

export function createTranslator(locale: Locale): Translate {
    const catalogue = messages[locale];
    const isolate = (value: string) =>
        directionOf(locale) === 'rtl' ? `${FIRST_STRONG_ISOLATE}${value}${POP_ISOLATE}` : value;
    return (key, values) =>
        catalogue[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
            values && name in values ? isolate(String(values[name])) : placeholder
        );
}
