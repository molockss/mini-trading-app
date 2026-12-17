import { describe, expect, it } from 'vitest';
import { parseAppearance, resolveLocale } from './preferences';

describe('resolveLocale', () => {
    it('prefers the saved choice over the device language', () => {
        expect(resolveLocale('ar', ['en-US'])).toBe('ar');
        expect(resolveLocale('en', ['ar-AE'])).toBe('en');
    });

    it('falls back to the first supported device language', () => {
        expect(resolveLocale(null, ['ar-AE', 'en-US'])).toBe('ar');
        expect(resolveLocale(null, ['fr-FR', 'ar-SA'])).toBe('ar');
        expect(resolveLocale('klingon', ['en-GB'])).toBe('en');
    });

    it('uses the default when nothing is supported', () => {
        expect(resolveLocale(null, [])).toBe('en');
        expect(resolveLocale(null, ['fr-FR', null, undefined])).toBe('en');
    });
});

describe('parseAppearance', () => {
    it('reads a stored preference', () => {
        expect(parseAppearance('dark')).toBe('dark');
        expect(parseAppearance('light')).toBe('light');
    });

    it('follows the system for missing or unknown values', () => {
        expect(parseAppearance(null)).toBe('system');
        expect(parseAppearance('sepia')).toBe('system');
    });
});
