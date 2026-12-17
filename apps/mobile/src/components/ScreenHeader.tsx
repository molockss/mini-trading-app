import { StyleSheet, Text, View } from 'react-native';
import { fonts, useTheme } from '@/lib/theme';
import { radii } from '@trading/tokens';
import { BrandMark } from './BrandMark';

export function ScreenHeader() {
    const palette = useTheme();
    return (
        <View accessible accessibilityRole="header" accessibilityLabel="Numo" style={styles.header}>
            <View style={[styles.badge, { backgroundColor: palette.brand }]}>
                <BrandMark size={22} bowl={palette.brandForeground} dot={palette.brandAccent} />
            </View>
            <Text style={[styles.latin, { color: palette.text }]}>NUMO</Text>
            <Text style={[styles.arabic, { color: palette.textWeak }]}>نمّو</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.md
    },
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
