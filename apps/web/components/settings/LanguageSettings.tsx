import type { Locale } from '@trading/translations';
import { LOCALES, createTranslator, otherLocale } from '@trading/translations';
import { switchLocale } from '@/app/actions';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

export function LanguageSettings({ locale }: { locale: Locale }) {
    const t = createTranslator(locale);

    return (
        <SettingsSection label={t('settings.language')}>
            {LOCALES.map((option) => (
                <form key={option} action={switchLocale}>
                    <input type="hidden" name="locale" value={option} />
                    <SettingsRow
                        submit
                        lang={option}
                        label={createTranslator(otherLocale(option))('language.name')}
                        selected={option === locale}
                    />
                </form>
            ))}
        </SettingsSection>
    );
}
