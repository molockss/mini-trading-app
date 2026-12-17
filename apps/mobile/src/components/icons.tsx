import type { ColorValue } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

interface IconProps {
    color: ColorValue;
    size?: number;
}

export function StarIcon({ color, size = 24, filled }: IconProps & { filled?: boolean }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path
                d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z"
                fill={filled ? color : 'none'}
                stroke={color}
                strokeWidth={1.75}
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function MarketsIcon({ color, size = 24 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M4 17.5 9 12l3.5 3L20 7"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M15.5 7H20v4.5"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function BrandMark({ background, accent }: { background: string; accent: string }) {
    return (
        <Svg width={32} height={32} viewBox="0 0 32 32">
            <Rect width={32} height={32} rx={10} fill={background} />
            <Path
                d="M7 22.5 12.5 17l3.5 3 8.5-9"
                fill="none"
                stroke={accent}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M20 10.5h5v5"
                fill="none"
                stroke={accent}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}
