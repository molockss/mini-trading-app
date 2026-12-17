import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDirection } from '@/lib/theme';

export function DirectionView({ children }: { children: ReactNode }) {
    const direction = useDirection();
    return <View style={[styles.fill, { direction }]}>{children}</View>;
}

const styles = StyleSheet.create({
    fill: { flex: 1 }
});
