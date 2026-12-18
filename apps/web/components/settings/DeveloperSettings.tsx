'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslate } from '@trading/core/react';
import type { ChaosSettings } from '@/lib/chaos';
import {
    CHAOS_FAILURE_RATE,
    CHAOS_LATENCY_MS,
    dropConnections,
    fetchChaos,
    updateChaos
} from '@/lib/chaos';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

const CHAOS_KEY = ['chaos'];
export const BREAK_IT_ID = 'break-it';

export function DeveloperSettings() {
    const t = useTranslate();
    const queryClient = useQueryClient();
    const chaos = useQuery({ queryKey: CHAOS_KEY, queryFn: fetchChaos, retry: false });
    const update = useMutation({
        mutationFn: updateChaos,
        onMutate: (patch) => {
            queryClient.setQueryData<ChaosSettings | null>(
                CHAOS_KEY,
                (current) => current && { ...current, ...patch }
            );
        },
        onSuccess: (next) => queryClient.setQueryData(CHAOS_KEY, next),
        onError: () => void queryClient.invalidateQueries({ queryKey: CHAOS_KEY })
    });
    const drop = useMutation({ mutationFn: dropConnections });
    const unavailable = !chaos.data;

    return (
        <SettingsSection id={BREAK_IT_ID} label={t('breakIt.title')} hint={t('breakIt.body')}>
            {chaos.data === null ? (
                <p className="px-4 py-4 text-[14px] leading-5 text-text-weak">
                    {t('settings.chaosOff')}
                </p>
            ) : (
                <>
                    <SettingsRow
                        label={t('settings.latency')}
                        hint={t('settings.latencyHint')}
                        toggled={(chaos.data?.latencyMs ?? 0) > 0}
                        disabled={unavailable}
                        onToggle={(on) => update.mutate({ latencyMs: on ? CHAOS_LATENCY_MS : 0 })}
                    />
                    <SettingsRow
                        label={t('settings.failures')}
                        hint={t('settings.failuresHint')}
                        toggled={(chaos.data?.failureRate ?? 0) > 0}
                        disabled={unavailable}
                        onToggle={(on) =>
                            update.mutate({ failureRate: on ? CHAOS_FAILURE_RATE : 0 })
                        }
                    />
                    <SettingsRow
                        label={t('settings.pauseFeed')}
                        hint={t('settings.pauseFeedHint')}
                        toggled={chaos.data?.feedPaused ?? false}
                        disabled={unavailable}
                        onToggle={(on) => update.mutate({ feedPaused: on })}
                    />
                    <SettingsRow
                        action
                        label={t('settings.drop')}
                        hint={t('settings.dropHint')}
                        disabled={unavailable || drop.isPending}
                        onPress={() => drop.mutate()}
                    />
                </>
            )}
        </SettingsSection>
    );
}
