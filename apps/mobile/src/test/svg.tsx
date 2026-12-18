import type { ReactNode } from 'react';

function Shape() {
    return null;
}

export default function Svg({ children }: { children?: ReactNode }) {
    return <svg>{children}</svg>;
}

export function Path({ d, stroke }: { d: string; stroke?: string }) {
    return <path d={d} stroke={stroke} />;
}

export function Circle({ cx, cy }: { cx: number; cy: number }) {
    return <circle cx={cx} cy={cy} />;
}

export { Shape as Defs, Shape as Line, Shape as LinearGradient, Shape as Stop };
