'use client';

import { useQueryClient } from '@tanstack/react-query';
import { portfolioQuery, useMarketClient, useTranslate } from '@trading/core/react';
import { useOptimistic, useTransition } from 'react';
import { setNewInvestorPreview } from '@/app/actions';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

export function PreviewSettings({ newInvestor }: { newInvestor: boolean }) {
    const t = useTranslate();
    const { api } = useMarketClient();
    const queryClient = useQueryClient();
    const [shown, show] = useOptimistic(newInvestor);
    const [, startTransition] = useTransition();

    const toggle = (on: boolean) =>
        startTransition(async () => {
            show(on);
            await setNewInvestorPreview(on);
            queryClient.removeQueries({ queryKey: portfolioQuery(api).queryKey });
        });

    return (
        <SettingsSection label={t('settings.preview')}>
            <SettingsRow
                label={t('settings.newInvestor')}
                hint={t('settings.newInvestorHint')}
                toggled={shown}
                onToggle={toggle}
            />
        </SettingsSection>
    );
}
