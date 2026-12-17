import { describe, expect, it } from 'vitest';
import type { ColorToken } from './colors';
import { colors, onBrandColors, tileHue, withAlpha } from './colors';
import { contrastRatio } from './contrast';
import { cssVariable, themeStyleSheet } from './css';

const TEXT_PAIRS: Array<[ColorToken, ColorToken]> = [
    ['text', 'background'],
    ['text', 'surface'],
    ['textWeak', 'background'],
    ['textWeak', 'surface'],
    ['textWeak', 'surfaceSunken'],
    ['primary', 'background'],
    ['primaryForeground', 'primary'],
    ['positive', 'surface'],
    ['positive', 'positiveSubtle'],
    ['negative', 'surface'],
    ['negative', 'negativeSubtle'],
    ['warning', 'warningSubtle'],
    ['toastForeground', 'toastBackground']
];

const GRAPHIC_PAIRS: Array<[ColorToken, ColorToken]> = [
    ['live', 'background'],
    ['stale', 'background'],
    ['starActive', 'surface']
];

describe.each(['light', 'dark'] as const)('%s theme', (name) => {
    const theme = colors[name];

    it.each(TEXT_PAIRS)('%s on %s meets AA for text', (foreground, background) => {
        expect(contrastRatio(theme[foreground], theme[background])).toBeGreaterThanOrEqual(4.5);
    });

    it.each(GRAPHIC_PAIRS)('%s on %s meets AA for graphics', (foreground, background) => {
        expect(contrastRatio(theme[foreground], theme[background])).toBeGreaterThanOrEqual(3);
    });
});

describe.each(['light', 'dark'] as const)('on the brand surface (%s)', (name) => {
    const onBrand = onBrandColors(colors[name]);

    it.each([
        ['text', 'background'],
        ['textWeak', 'background'],
        ['text', 'surface'],
        ['textWeak', 'surface'],
        ['positive', 'surface'],
        ['negative', 'surface'],
        ['primary', 'background']
    ] as Array<[ColorToken, ColorToken]>)(
        '%s on %s meets AA for text',
        (foreground, background) => {
            expect(contrastRatio(onBrand[foreground], onBrand[background])).toBeGreaterThanOrEqual(
                4.5
            );
        }
    );
});

describe('tileHue', () => {
    it('is stable per symbol and stays inside the hue circle', () => {
        expect(tileHue('AAPL')).toBe(tileHue('AAPL'));
        expect(tileHue('AAPL')).not.toBe(tileHue('MSFT'));
        expect(tileHue('ZZZZZ')).toBeLessThan(360);
    });
});

describe('themes', () => {
    it('define the same tokens', () => {
        expect(Object.keys(colors.dark).sort()).toEqual(Object.keys(colors.light).sort());
    });

    it('emit one css variable per token for each theme', () => {
        const sheet = themeStyleSheet();
        expect(cssVariable('surfaceSunken')).toBe('--surface-sunken');
        expect(sheet).toContain('--surface-sunken:#F2F2EE');
        expect(sheet).toContain('--surface-sunken:#1E222A');
        expect(sheet).toContain(':root[data-theme="dark"]');
    });

    it('converts hex to rgba for platforms without alpha hex support', () => {
        expect(withAlpha('#2447D6', 0.1)).toBe('rgba(36, 71, 214, 0.1)');
    });
});
