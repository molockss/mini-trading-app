import type { Locale } from '@trading/translations';
import { createTranslator, otherLocale } from '@trading/translations';
import { switchLocale } from '@/app/actions';

export function LanguageToggle({ locale }: { locale: Locale }) {
    const t = createTranslator(locale);
    const next = otherLocale(locale);

    return (
        <form action={switchLocale}>
            <input type="hidden" name="locale" value={next} />
            <button
                type="submit"
                lang={next}
                aria-label={t('language.switch')}
                className="relative flex h-9 items-center rounded-full px-3 text-[14px] leading-5 font-medium text-text-weak before:absolute before:inset-x-0 before:-inset-y-1 hover:bg-surface-sunken hover:text-text"
            >
                {t('language.name')}
            </button>
        </form>
    );
}
