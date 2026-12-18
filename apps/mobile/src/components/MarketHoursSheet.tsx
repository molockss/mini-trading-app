import { sessionTime } from '@trading/core';
import type { MarketStatus } from '@trading/core';
import { useLocale, useTranslate } from '@trading/core/react';
import { marketCountdownLine } from '@/lib/marketLabels';
import { type, useTextStart, useTheme } from '@/lib/theme';
import { Sheet } from './Sheet';
import { Text } from './Text';

interface MarketHoursSheetProps {
    market: MarketStatus;
    now: number;
    visible: boolean;
    onClose: () => void;
}

export function MarketHoursSheet({ market, now, visible, onClose }: MarketHoursSheetProps) {
    const palette = useTheme();
    const t = useTranslate();
    const locale = useLocale();
    const textStart = useTextStart();

    return (
        <Sheet title={t('market.hoursTitle')} visible={visible} onClose={onClose}>
            <Text style={[type('label'), textStart, { color: palette.text }]}>
                {marketCountdownLine(market, now, t)}
            </Text>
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
