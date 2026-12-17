import { useConnectionStatus, useLocale } from '@trading/core/react';
import type { ThemeColors } from '@trading/tokens';
import { colors, typography } from '@trading/tokens';
import { directionOf } from '@trading/translations';
import type { TextStyle } from 'react-native';
import { Platform, useColorScheme } from 'react-native';

export const fonts = {
    display: 'ReadexPro_600SemiBold',
    displayMedium: 'ReadexPro_500Medium'
} as const;

export function useTheme(): ThemeColors {
    return colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export function usePriceColor(palette: ThemeColors): string {
    return useConnectionStatus() === 'reconnecting' ? palette.textWeak : palette.text;
}

export function type(name: keyof typeof typography): TextStyle {
    const { size, lineHeight, weight } = typography[name];
    return { fontSize: size, lineHeight, fontWeight: weight };
}

export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

export const numeric: TextStyle = { fontVariant: ['tabular-nums'], writingDirection: 'ltr' };

export function useDirection(): 'ltr' | 'rtl' {
    return directionOf(useLocale());
}

export function useTextStart(): TextStyle {
    const rtl = useDirection() === 'rtl';
    return { textAlign: rtl && Platform.OS !== 'ios' ? 'right' : 'left' };
}
