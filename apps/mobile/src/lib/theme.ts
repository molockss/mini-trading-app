import type { ThemeColors } from '@trading/tokens';
import { colors, onBrandColors, typography } from '@trading/tokens';
import type { TextStyle } from 'react-native';
import { useColorScheme } from 'react-native';

export const fonts = {
    display: 'ReadexPro_600SemiBold',
    displayMedium: 'ReadexPro_500Medium'
} as const;

export function useTheme(): ThemeColors {
    return colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}

export function useBrandTheme(): ThemeColors {
    return onBrandColors(useTheme());
}

export function type(name: keyof typeof typography): TextStyle {
    const { size, lineHeight, weight } = typography[name];
    return { fontSize: size, lineHeight, fontWeight: weight };
}

export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };
