'use client';

import { useTranslate } from '@trading/core/react';
import { APPEARANCES, setAppearance, useAppearance } from '@/lib/theme';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

export function AppearanceSettings() {
    const t = useTranslate();
    const appearance = useAppearance();

    return (
        <SettingsSection label={t('settings.appearance')}>
            {APPEARANCES.map((option) => (
                <SettingsRow
                    key={option}
                    label={t(`settings.${option}`)}
                    selected={option === appearance}
                    onPress={() => setAppearance(option)}
                />
            ))}
        </SettingsSection>
    );
}
