import { useIsFocused } from 'expo-router';
import type { ReactNode } from 'react';
import { LiveRowsContext } from '@/lib/liveRows';

export function LiveRows({ children }: { children: ReactNode }) {
    return <LiveRowsContext value={useIsFocused()}>{children}</LiveRowsContext>;
}
