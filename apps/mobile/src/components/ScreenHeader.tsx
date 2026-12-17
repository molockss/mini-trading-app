import { StyleSheet, Text, View } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';
import { BrandMark } from './icons';

export function ScreenHeader() {
    const palette = useTheme();
    return (
        <View accessible accessibilityRole="header" accessibilityLabel="Numo" style={styles.header}>
            <BrandMark background={palette.brand} accent={palette.brandAccent} />
            <Text style={[styles.latin, { color: palette.text }]}>NUMO</Text>
            <Text style={[styles.arabic, { color: palette.textWeak }]}>نمّو</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 16,
        height: 56
    },
    latin: { fontFamily: fonts.display, fontSize: 20, lineHeight: 28, letterSpacing: 0.5 },
    arabic: { fontFamily: fonts.displayMedium, fontSize: 20, lineHeight: 28 }
});
