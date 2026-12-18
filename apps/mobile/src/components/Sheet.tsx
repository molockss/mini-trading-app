import { useTranslate } from '@trading/core/react';
import { colors, radii, withAlpha } from '@trading/tokens';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts, useTextStart, useTheme } from '@/lib/theme';
import { DirectionView } from './DirectionView';
import { CloseIcon } from './icons';
import { Text } from './Text';

interface SheetProps {
    title: string;
    visible: boolean;
    onClose: () => void;
    children: ReactNode;
}

const SCRIM = withAlpha(colors.light.text, 0.5);

export function Sheet({ title, visible, onClose, children }: SheetProps) {
    const palette = useTheme();
    const t = useTranslate();
    const textStart = useTextStart();
    const insets = useSafeAreaInsets();

    return (
        <Modal
            visible={visible}
            transparent
            statusBarTranslucent
            animationType="fade"
            onRequestClose={onClose}
        >
            <DirectionView>
                <View style={styles.fill}>
                    <Pressable
                        accessible={false}
                        onPress={onClose}
                        style={[StyleSheet.absoluteFill, { backgroundColor: SCRIM }]}
                    />
                    <View
                        accessibilityViewIsModal
                        onAccessibilityEscape={onClose}
                        style={[
                            styles.sheet,
                            {
                                backgroundColor: palette.surface,
                                paddingBottom: insets.bottom + 20
                            }
                        ]}
                    >
                        <View style={styles.head}>
                            <Text
                                accessibilityRole="header"
                                style={[styles.title, textStart, { color: palette.text }]}
                            >
                                {title}
                            </Text>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={t('market.hoursClose')}
                                onPress={onClose}
                                style={({ pressed }) => [
                                    styles.close,
                                    { opacity: pressed ? 0.6 : 1 }
                                ]}
                            >
                                <CloseIcon color={palette.textWeak} />
                            </Pressable>
                        </View>
                        {children}
                    </View>
                </View>
            </DirectionView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    fill: { flex: 1, justifyContent: 'flex-end' },
    sheet: {
        paddingHorizontal: 20,
        paddingTop: 12,
        gap: 12,
        borderTopLeftRadius: radii.xl,
        borderTopRightRadius: radii.xl
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { flex: 1, fontFamily: fonts.display, fontSize: 20, lineHeight: 28 },
    close: {
        width: 44,
        height: 44,
        marginEnd: -10,
        alignItems: 'center',
        justifyContent: 'center'
    }
});
