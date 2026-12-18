import { describe, expect, it, vi } from 'vitest';
import { resolveMarketEnv } from './marketEnv';

const unset = {
    NEXT_PUBLIC_MARKET_API_URL: undefined,
    NEXT_PUBLIC_MARKET_WS_URL: '',
    MARKET_API_URL: undefined,
    NEXT_PUBLIC_VITALS_URL: undefined
};

describe('resolveMarketEnv', () => {
    it('falls back to the local market server quietly in development', () => {
        const warn = vi.fn();

        expect(resolveMarketEnv(unset, { production: false, warn })).toEqual({
            publicApiUrl: 'http://localhost:4000',
            publicWsUrl: 'ws://localhost:4000/ws',
            serverApiUrl: 'http://localhost:4000',
            vitalsUrl: undefined
        });
        expect(warn).not.toHaveBeenCalled();
    });

    it('still builds with nothing set in production, and says once what it used', () => {
        const warn = vi.fn();

        expect(resolveMarketEnv(unset, { production: true, warn }).publicApiUrl).toBe(
            'http://localhost:4000'
        );
        expect(warn).toHaveBeenCalledExactlyOnceWith(
            'Market server URLs not set, using http://localhost:4000 (see .env.example).'
        );
    });

    it('uses what is set, and lets the server reach the market by its own address', () => {
        const warn = vi.fn();
        const env = resolveMarketEnv(
            {
                NEXT_PUBLIC_MARKET_API_URL: 'https://market.example.com',
                NEXT_PUBLIC_MARKET_WS_URL: 'wss://market.example.com/ws',
                MARKET_API_URL: 'http://market.internal:4000',
                NEXT_PUBLIC_VITALS_URL: undefined
            },
            { production: true, warn }
        );

        expect(env.publicApiUrl).toBe('https://market.example.com');
        expect(env.publicWsUrl).toBe('wss://market.example.com/ws');
        expect(env.serverApiUrl).toBe('http://market.internal:4000');
        expect(warn).not.toHaveBeenCalled();
    });

    it('refuses a malformed URL with a message that names the variable', () => {
        expect(() =>
            resolveMarketEnv(
                { ...unset, NEXT_PUBLIC_MARKET_WS_URL: 'http://market.example.com/ws' },
                { production: true, warn: vi.fn() }
            )
        ).toThrow(/Numo web cannot start: fix the market server URLs\. NEXT_PUBLIC_MARKET_WS_URL/);
    });
});
