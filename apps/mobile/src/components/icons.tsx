import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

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

export function HomeIcon({ color, size = 24 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-8.5Z"
                stroke={color}
                strokeWidth={2}
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function SearchIcon({ color, size = 20 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4-4"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
            />
        </Svg>
    );
}

export function GearIcon({ color, size = 24 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M10.99 3.46h2.02l.53 2.33 1.76.73 2.02-1.27 1.43 1.43-1.27 2.02.73 1.76 2.33.53v2.02l-2.33.53-.73 1.76 1.27 2.02-1.43 1.43-2.02-1.27-1.76.73-.53 2.33h-2.02l-.53-2.33-1.76-.73-2.02 1.27-1.43-1.43 1.27-2.02-.73-1.76-2.33-.53v-2.02l2.33-.53.73-1.76-1.27-2.02 1.43-1.43 2.02 1.27 1.76-.73.53-2.33Z"
                stroke={color}
                strokeWidth={1.75}
                strokeLinejoin="round"
            />
            <Path
                d="M12 14.75a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5Z"
                stroke={color}
                strokeWidth={1.75}
            />
        </Svg>
    );
}

export function BackIcon({
    color,
    size = 24,
    direction
}: IconProps & { direction: 'ltr' | 'rtl' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d={direction === 'rtl' ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7'}
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function CheckIcon({ color, size = 20 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="m5 12.5 4.5 4.5L19 7.5"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function CloseIcon({ color, size = 24 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="m6 6 12 12M18 6 6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
    );
}

export function ForwardIcon({
    color,
    size = 20,
    direction
}: IconProps & { direction: 'ltr' | 'rtl' }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d={direction === 'rtl' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'}
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function ChevronDownIcon({ color, size = 16 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="m5 9 7 7 7-7"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function InfoIcon({ color, size = 14 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" stroke={color} strokeWidth={2} />
            <Path d="M12 11v5.5M12 7.5v.01" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
    );
}

export function ClockIcon({ color, size = 20 }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={1.75} />
            <Path
                d="M12 7.5V12l3 2"
                stroke={color}
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}
