import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import type { Locale, Translate } from '@trading/translations';
import { DEFAULT_LOCALE, createTranslator } from '@trading/translations';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
    return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
    return useContext(LocaleContext);
}

export function useTranslate(): Translate {
    return createTranslator(useLocale());
}
