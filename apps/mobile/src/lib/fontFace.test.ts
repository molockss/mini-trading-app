import { describe, expect, it } from 'vitest';
import { fonts, localeTypeface } from './fontFace';

describe('localeTypeface', () => {
    it('leaves English on the system face', () => {
        expect(localeTypeface('en', { fontWeight: '400' })).toBeUndefined();
    });

    it('sets Arabic in the brand face at the weight the style asked for', () => {
        expect(localeTypeface('ar')?.fontFamily).toBe(fonts.body);
        expect(localeTypeface('ar', { fontWeight: '400' })?.fontFamily).toBe(fonts.body);
        expect(localeTypeface('ar', { fontWeight: '500' })?.fontFamily).toBe(fonts.displayMedium);
        expect(localeTypeface('ar', { fontWeight: '600' })?.fontFamily).toBe(fonts.display);
        expect(localeTypeface('ar', { fontWeight: 'bold' })?.fontFamily).toBe(fonts.display);
    });

    it('stops the system from emboldening a face that already carries its weight', () => {
        expect(localeTypeface('ar', { fontWeight: '600' })?.fontWeight).toBe('normal');
    });

    it('keeps a face the style chose itself', () => {
        expect(localeTypeface('ar', { fontFamily: fonts.display })).toBeUndefined();
    });
});
