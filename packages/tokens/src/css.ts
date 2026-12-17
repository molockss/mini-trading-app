import type { ColorToken, ThemeColors } from './colors';
import { colors, onBrandColors } from './colors';
import { motion, radii } from './scale';

export function cssVariable(token: ColorToken): string {
    return `--${kebab(token)}`;
}

function declarations(theme: ThemeColors): string {
    return (Object.keys(theme) as ColorToken[])
        .map((token) => `${cssVariable(token)}:${theme[token]}`)
        .join(';');
}

function kebab(name: string): string {
    return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function scaleDeclarations(): string {
    return [
        ...Object.entries(radii).map(([name, value]) => `--radii-${name}:${value}px`),
        ...Object.entries(motion).map(([name, value]) => `--motion-${kebab(name)}:${value}ms`)
    ].join(';');
}

export function themeStyleSheet(): string {
    const light = declarations(colors.light);
    const dark = declarations(colors.dark);
    return [
        `:root{color-scheme:light;${scaleDeclarations()};${light}}`,
        `@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){color-scheme:dark;${dark}}}`,
        `:root[data-theme="dark"]{color-scheme:dark;${dark}}`,
        `.on-brand{${declarations(onBrandColors(colors.light))}}`
    ].join('');
}
