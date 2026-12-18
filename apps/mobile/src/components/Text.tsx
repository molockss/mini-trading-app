import { useLocale } from '@trading/core/react';
import type { TextProps } from 'react-native';
import { Text as NativeText, StyleSheet } from 'react-native';
import { localeTypeface } from '@/lib/fontFace';
import { MAX_FONT_SCALE } from '@/lib/fontScale';

export function Text({ style, ...props }: TextProps) {
    const typeface = localeTypeface(useLocale(), StyleSheet.flatten(style) ?? undefined);
    return (
        <NativeText
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={typeface ? [style, typeface] : style}
            {...props}
        />
    );
}
