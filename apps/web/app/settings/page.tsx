import type { Metadata } from 'next';
import { AppearanceSettings } from '@/components/settings/AppearanceSettings';
import { DeveloperNote } from '@/components/settings/DeveloperNote';
import { DeveloperSettings } from '@/components/settings/DeveloperSettings';
import { LanguageSettings } from '@/components/settings/LanguageSettings';
import { PreviewSettings } from '@/components/settings/PreviewSettings';
import { getLocale, getTranslator } from '@/lib/locale';
import { newInvestorPreviewOn } from '@/lib/newInvestorCookie';

export async function generateMetadata(): Promise<Metadata> {
    return { title: (await getTranslator())('settings.title') };
}

export default async function SettingsPage() {
    const [locale, t, newInvestor] = await Promise.all([
        getLocale(),
        getTranslator(),
        newInvestorPreviewOn()
    ]);

    return (
        <div className="flex flex-col gap-6 lg:max-w-xl">
            <h1 className="font-display text-[24px] leading-8 font-semibold">
                {t('settings.title')}
            </h1>
            <DeveloperNote />
            <LanguageSettings locale={locale} />
            <AppearanceSettings />
            <PreviewSettings newInvestor={newInvestor} />
            <DeveloperSettings />
        </div>
    );
}
