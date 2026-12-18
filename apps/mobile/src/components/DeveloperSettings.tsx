import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useConnectionStatus, useTranslate } from '@trading/core/react';
import Constants from 'expo-constants';
import { StyleSheet } from 'react-native';
import type { ChaosSettings } from '@/lib/chaos';
import {
    CHAOS_FAILURE_RATE,
    CHAOS_LATENCY_MS,
    dropConnections,
    fetchChaos,
    updateChaos
} from '@/lib/chaos';
import { env } from '@/lib/env';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { STATUS_LABELS } from '@/lib/statusLabels';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';
import { Text } from './Text';

const CHAOS_KEY = ['chaos'];

export function DeveloperSettings() {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const status = useConnectionStatus();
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
        <SettingsSection label={t('breakIt.title')} intro={t('breakIt.body')}>
            <SettingsRow label={t('settings.server')} value={env.apiUrl} />
            <SettingsRow label={t('settings.connection')} value={t(STATUS_LABELS[status])} />
            <SettingsRow
                label={t('settings.version')}
                value={Constants.expoConfig?.version ?? '–'}
            />
            {chaos.data === null ? (
                <Text style={[type('label'), styles.note, textStart, { color: palette.textWeak }]}>
                    {t('settings.chaosOff')}
                </Text>
            ) : (
                [
                    <SettingsRow
                        key="latency"
                        label={t('settings.latency')}
                        hint={t('settings.latencyHint')}
                        toggled={(chaos.data?.latencyMs ?? 0) > 0}
                        disabled={unavailable}
                        onToggle={(on) => update.mutate({ latencyMs: on ? CHAOS_LATENCY_MS : 0 })}
                    />,
                    <SettingsRow
                        key="failures"
                        label={t('settings.failures')}
                        hint={t('settings.failuresHint')}
                        toggled={(chaos.data?.failureRate ?? 0) > 0}
                        disabled={unavailable}
                        onToggle={(on) =>
                            update.mutate({ failureRate: on ? CHAOS_FAILURE_RATE : 0 })
                        }
                    />,
                    <SettingsRow
                        key="pauseFeed"
                        label={t('settings.pauseFeed')}
                        hint={t('settings.pauseFeedHint')}
                        toggled={chaos.data?.feedPaused ?? false}
                        disabled={unavailable}
                        onToggle={(on) => update.mutate({ feedPaused: on })}
                    />,
                    <SettingsRow
                        key="drop"
                        action
                        label={t('settings.drop')}
                        hint={t('settings.dropHint')}
                        disabled={unavailable || drop.isPending}
                        onPress={() => drop.mutate()}
                    />
                ]
            )}
        </SettingsSection>
    );
}

const styles = StyleSheet.create({
    note: { paddingHorizontal: 16, paddingVertical: 14 }
});
