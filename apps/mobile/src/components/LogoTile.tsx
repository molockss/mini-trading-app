import { radii, tileHue } from '@trading/tokens';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { fonts } from '@/lib/theme';

export function LogoTile({
    symbol,
    size = 40,
    dark
}: {
    symbol: string;
    size?: number;
    dark?: boolean;
}) {
    const scheme = useColorScheme();
    const hue = tileHue(symbol);
    const onDark = dark ?? scheme === 'dark';

    return (
        <View
            style={[
                styles.tile,
                {
                    width: size,
                    height: size,
                    backgroundColor: onDark ? `hsl(${hue}, 38%, 22%)` : `hsl(${hue}, 70%, 91%)`
                }
            ]}
        >
            <Text
                style={[
                    styles.label,
                    { color: onDark ? `hsl(${hue}, 80%, 82%)` : `hsl(${hue}, 65%, 26%)` }
                ]}
            >
                {symbol.slice(0, 2)}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    tile: { alignItems: 'center', justifyContent: 'center', borderRadius: radii.md },
    label: { fontFamily: fonts.display, fontSize: 12, lineHeight: 16 }
});
