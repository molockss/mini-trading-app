import type { PriceChange } from '@trading/core';
import { describeChange, formatChangeAmount, formatPercent } from '@trading/core';
import { useTranslate } from '@trading/core/react';
import type { ThemeColors } from '@trading/tokens';
import { Text } from 'react-native';
import { isolate } from '@/lib/bidi';
import { tabular, type, useTextStart } from '@/lib/theme';

const ARROWS = { up: '▲ ', down: '▼ ', flat: '' } as const;

interface ChangeTextProps {
    change: PriceChange;
    palette: ThemeColors;
    showAmount?: boolean;
    suffix?: string;
}

export function ChangeText({ change, palette, showAmount, suffix }: ChangeTextProps) {
    const t = useTranslate();
    const textStart = useTextStart();
    const color = { up: palette.positive, down: palette.negative, flat: palette.textWeak }[
        change.direction
    ];
    const percent = formatPercent(change.basisPoints);
    const figures = showAmount ? `${formatChangeAmount(change.amount)} (${percent})` : percent;

    return (
        <Text
            accessibilityLabel={`${describeChange(change, t)}${suffix ? ` ${suffix}` : ''}`}
            style={[type('label'), tabular, textStart, { color }]}
        >
            {isolate(`${ARROWS[change.direction]}${figures}`)}
            {suffix ? <Text style={{ color: palette.textWeak }}> {suffix}</Text> : null}
        </Text>
    );
}
