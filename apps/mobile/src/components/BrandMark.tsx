import { brandMark } from '@trading/tokens';
import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface BrandMarkProps {
    size: number;
    bowl?: ColorValue;
    dot?: ColorValue;
}

export function BrandMark({ size, bowl = 'transparent', dot = 'transparent' }: BrandMarkProps) {
    return (
        <Svg width={size} height={size} viewBox={brandMark.viewBox}>
            <Path d={brandMark.bowl} fill={bowl} />
            <Path d={brandMark.dot} fill={dot} />
        </Svg>
    );
}
