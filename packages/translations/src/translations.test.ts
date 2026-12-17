import { describe, expect, it } from 'vitest';
import type { MessageKey } from './index';
import { createTranslator, directionOf, messages, parseLocale } from './index';

const placeholders = (message: string) =>
    [...message.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();

describe('catalogues', () => {
    it('gives every Arabic message the same placeholders as the English one', () => {
        for (const key of Object.keys(messages.en) as MessageKey[]) {
            expect(placeholders(messages.ar[key]), key).toEqual(placeholders(messages.en[key]));
        }
    });

    it('has the same keys in both languages', () => {
        expect(Object.keys(messages.ar).sort()).toEqual(Object.keys(messages.en).sort());
    });

    it('leaves no Arabic message empty', () => {
        expect(Object.values(messages.ar).every((message) => message.trim().length > 0)).toBe(true);
    });
});

describe('createTranslator', () => {
    it('fills placeholders and keeps unknown ones visible', () => {
        const t = createTranslator('en');
        expect(t('watchlist.add', { name: 'Apple' })).toBe('Add Apple to watchlist');
        expect(t('watchlist.add')).toBe('Add {name} to watchlist');
    });

    it('isolates inserted values in Arabic so prices and names keep their own direction', () => {
        const t = createTranslator('ar');
        expect(t('detail.notListed', { symbol: 'ZZZZ' })).toBe(
            'السهم \u2068ZZZZ\u2069 غير مدرج لدينا'
        );
    });

    it('translates and reports direction', () => {
        expect(createTranslator('ar')('nav.markets')).toBe('الأسواق');
        expect(directionOf('ar')).toBe('rtl');
        expect(directionOf('en')).toBe('ltr');
    });
});

describe('parseLocale', () => {
    it('reads the language out of a tag and rejects ones we do not ship', () => {
        expect(parseLocale('ar-AE')).toBe('ar');
        expect(parseLocale('EN_us')).toBe('en');
        expect(parseLocale('fr-FR')).toBeUndefined();
        expect(parseLocale(null)).toBeUndefined();
    });
});
