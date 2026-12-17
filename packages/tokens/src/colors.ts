export const lightColors = {
    background: '#FAFAF8',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceSunken: '#F2F2EE',
    border: '#E4E4DF',
    text: '#14161A',
    textWeak: '#5C616B',
    textDisabled: '#A3A7AE',
    primary: '#0F3D2E',
    primaryForeground: '#FFFFFF',
    brand: '#0F3D2E',
    brandRaised: '#1A4D3B',
    brandForeground: '#F4F7EF',
    brandWeak: '#B4CDBF',
    brandAccent: '#C6F24E',
    positive: '#0B7A4B',
    positiveSubtle: '#E3F4EB',
    negative: '#C4281C',
    negativeSubtle: '#FCE9E6',
    warning: '#8A5A00',
    warningSubtle: '#FFF3D6',
    live: '#12915A',
    stale: '#7A7F88',
    focusRing: '#0F3D2E',
    skeleton: '#ECECE8',
    starActive: '#B7791F',
    toastBackground: '#14161A',
    toastForeground: '#FFFFFF'
} as const;

export type ColorToken = keyof typeof lightColors;
export type ThemeColors = Record<ColorToken, string>;

export const darkColors: ThemeColors = {
    background: '#0E1014',
    surface: '#16191F',
    surfaceRaised: '#1E222A',
    surfaceSunken: '#1E222A',
    border: '#2A2F38',
    text: '#F2F3F5',
    textWeak: '#A0A6B1',
    textDisabled: '#5D636E',
    primary: '#C6F24E',
    primaryForeground: '#10261B',
    brand: '#12382B',
    brandRaised: '#1B4A39',
    brandForeground: '#F4F7EF',
    brandWeak: '#B4CDBF',
    brandAccent: '#C6F24E',
    positive: '#3DD68C',
    positiveSubtle: '#10301F',
    negative: '#FF7B6E',
    negativeSubtle: '#3A1613',
    warning: '#F2B94A',
    warningSubtle: '#33270A',
    live: '#3DD68C',
    stale: '#8B919C',
    focusRing: '#C6F24E',
    skeleton: '#1E222A',
    starActive: '#F2B94A',
    toastBackground: '#F2F3F5',
    toastForeground: '#14161A'
};

export const colors = { light: lightColors as ThemeColors, dark: darkColors } as const;
export type ThemeName = keyof typeof colors;

export function onBrandColors(theme: ThemeColors): ThemeColors {
    return {
        ...darkColors,
        background: theme.brand,
        surface: theme.brandRaised,
        surfaceSunken: theme.brandRaised,
        border: theme.brandRaised,
        text: theme.brandForeground,
        textWeak: theme.brandWeak,
        primary: theme.brandAccent,
        negative: '#FFB3AA',
        focusRing: theme.brandAccent,
        brand: theme.brand,
        brandRaised: theme.brandRaised
    };
}

export function tileHue(symbol: string): number {
    let hash = 0;
    for (let index = 0; index < symbol.length; index += 1) {
        hash = (hash * 31 + symbol.charCodeAt(index)) % 360;
    }
    return hash;
}

export function withAlpha(hex: string, alpha: number): string {
    const value = Number.parseInt(hex.slice(1), 16);
    return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

function luminance(hex: string): number {
    const value = Number.parseInt(hex.slice(1), 16);
    const [red, green, blue] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(
        (channel) => {
            const unit = channel / 255;
            return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
        }
    );
    return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

export function contrastRatio(foreground: string, background: string): number {
    const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (lighter! + 0.05) / (darker! + 0.05);
}
