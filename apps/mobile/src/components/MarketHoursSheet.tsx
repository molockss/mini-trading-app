import type { MarketStatus } from '@trading/core';
import { useLocale, useTranslate } from '@trading/core/react';
import { Text } from 'react-native';
import { sessionTime } from '@/lib/marketLabels';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { Sheet } from './Sheet';

interface MarketHoursSheetProps {
    market: MarketStatus;
    visible: boolean;
    onClose: () => void;
}

export function MarketHoursSheet({ market, visible, onClose }: MarketHoursSheetProps) {
    const palette = useTheme();
    const t = useTranslate();
    const locale = useLocale();
    const textStart = useTextStart();

    return (
        <Sheet title={t('market.hoursTitle')} visible={visible} onClose={onClose}>
            <Text style={[type('body'), textStart, { color: palette.textWeak }]}>
                {t('market.hoursBody', {
                    open: sessionTime(market.opensAt, locale),
                    close: sessionTime(market.closesAt, locale)
                })}
            </Text>
            {market.simulated && (
                <Text style={[type('label'), textStart, { color: palette.textWeak }]}>
                    {t('market.simulatedOpen')}
                </Text>
            )}
        </Sheet>
    );
}
