import type { ReactNode } from 'react';

export function SafeAreaView({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
}

export function useSafeAreaInsets() {
    return { top: 0, bottom: 0, left: 0, right: 0 };
}
