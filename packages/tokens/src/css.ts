import type { ColorToken, ThemeColors } from './colors';
import { colors, onBrandColors } from './colors';

export function cssVariable(token: ColorToken): string {
    return `--${token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;
}

function declarations(theme: ThemeColors): string {
    return (Object.keys(theme) as ColorToken[])
        .map((token) => `${cssVariable(token)}:${theme[token]}`)
        .join(';');
}

export function themeStyleSheet(): string {
    const light = declarations(colors.light);
    const dark = declarations(colors.dark);
    return [
        `:root{color-scheme:light;${light}}`,
        `@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){color-scheme:dark;${dark}}}`,
        `:root[data-theme="dark"]{color-scheme:dark;${dark}}`,
        `.on-brand{${declarations(onBrandColors(colors.light))}}`
    ].join('');
}
