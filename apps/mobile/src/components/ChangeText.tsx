import type { PriceChange } from '@trading/core';
import { describeChange, formatChangeAmount, formatPercent } from '@trading/core';
import type { ThemeColors } from '@trading/tokens';
import { Text } from 'react-native';
import { tabular, type } from '@/lib/theme';

const ARROWS = { up: '▲ ', down: '▼ ', flat: '' } as const;

interface ChangeTextProps {
    change: PriceChange;
    palette: ThemeColors;
    showAmount?: boolean;
    suffix?: string;
}

export function ChangeText({ change, palette, showAmount, suffix }: ChangeTextProps) {
    const color = { up: palette.positive, down: palette.negative, flat: palette.textWeak }[
        change.direction
    ];
    const percent = formatPercent(change.basisPoints);

    return (
        <Text
            accessibilityLabel={`${describeChange(change)}${suffix ? ` ${suffix}` : ''}`}
            style={[type('label'), tabular, { color }]}
        >
            {ARROWS[change.direction]}
            {showAmount ? `${formatChangeAmount(change.amount)} (${percent})` : percent}
            {suffix ? <Text style={{ color: palette.textWeak }}> {suffix}</Text> : null}
        </Text>
    );
}
