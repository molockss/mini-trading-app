import { formatPrice } from '@trading/core';
import type { ThemeColors } from '@trading/tokens';
import { motion, radii } from '@trading/tokens';
import { useEffect, useRef, useState } from 'react';
import type { TextStyle } from 'react-native';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { tabular } from '@/lib/theme';

interface PriceTextProps {
    price: number;
    palette: ThemeColors;
    style?: TextStyle;
}

export function PriceText({ price, palette, style }: PriceTextProps) {
    const flash = useRef(new Animated.Value(0)).current;
    const previous = useRef(price);
    const [rose, setRose] = useState(true);

    useEffect(() => {
        if (price === previous.current) return;
        setRose(price > previous.current);
        previous.current = price;
        flash.setValue(1);
        Animated.timing(flash, {
            toValue: 0,
            duration: motion.tickFlash,
            useNativeDriver: true
        }).start();
    }, [price, flash]);

    return (
        <View>
            <Animated.View
                style={[
                    StyleSheet.absoluteFill,
                    styles.flash,
                    {
                        opacity: flash,
                        backgroundColor: rose ? palette.positiveSubtle : palette.negativeSubtle
                    }
                ]}
            />
            <Text style={[tabular, { color: palette.text }, style]}>{formatPrice(price)}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    flash: { marginHorizontal: -4, borderRadius: radii.sm }
});
