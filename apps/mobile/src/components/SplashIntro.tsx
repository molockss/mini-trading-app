import { brand, colors } from '@trading/tokens';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { fonts } from '@/lib/theme';
import { BrandMark } from './BrandMark';

const MARK_SIZE = 96;
const palette = colors.light;

function tagline(): string {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    return locale.startsWith('ar') ? brand.tagline.ar : brand.tagline.en;
}

export function SplashIntro({ onDone }: { onDone(): void }) {
    const bowl = useRef(new Animated.Value(0)).current;
    const dot = useRef(new Animated.Value(0)).current;
    const line = useRef(new Animated.Value(0)).current;
    const screen = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        let cancelled = false;
        const step = (value: Animated.Value, toValue: number, duration: number) =>
            Animated.timing(value, {
                toValue,
                duration,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true
            });

        void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
            if (cancelled) return;
            if (reduced) {
                [bowl, dot, line].forEach((value) => value.setValue(1));
            }
            Animated.sequence([
                Animated.parallel([
                    step(bowl, 1, reduced ? 0 : 350),
                    Animated.sequence([Animated.delay(reduced ? 0 : 220), step(dot, 1, 320)]),
                    Animated.sequence([Animated.delay(reduced ? 0 : 520), step(line, 1, 300)])
                ]),
                Animated.delay(reduced ? 600 : 280),
                step(screen, 0, 240)
            ]).start(() => {
                if (!cancelled) onDone();
            });
        });

        return () => {
            cancelled = true;
        };
    }, [bowl, dot, line, screen, onDone]);

    return (
        <Animated.View
            accessible
            accessibilityLabel={`${brand.name}. ${tagline()}`}
            style={[StyleSheet.absoluteFill, styles.screen, { opacity: screen }]}
        >
            <View style={styles.mark}>
                <Animated.View
                    style={{
                        opacity: bowl,
                        transform: [
                            {
                                scale: bowl.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.92, 1]
                                })
                            }
                        ]
                    }}
                >
                    <BrandMark size={MARK_SIZE} bowl={palette.brandForeground} />
                </Animated.View>
                <Animated.View
                    style={[
                        StyleSheet.absoluteFill,
                        {
                            opacity: dot,
                            transform: [
                                {
                                    translateY: dot.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [-18, 0]
                                    })
                                }
                            ]
                        }
                    ]}
                >
                    <BrandMark size={MARK_SIZE} dot={palette.brandAccent} />
                </Animated.View>
            </View>
            <Animated.Text style={[styles.tagline, { opacity: line }]}>{tagline()}</Animated.Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    screen: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: palette.brand
    },
    mark: { width: MARK_SIZE, height: MARK_SIZE, marginBottom: 40 },
    tagline: {
        position: 'absolute',
        bottom: 72,
        fontFamily: fonts.displayMedium,
        fontSize: 15,
        lineHeight: 22,
        color: palette.brandWeak
    }
});
