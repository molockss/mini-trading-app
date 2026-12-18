import { resolveMarketEnv } from './marketEnv';

export const { publicApiUrl, publicWsUrl, serverApiUrl, vitalsUrl } = resolveMarketEnv(
    {
        NEXT_PUBLIC_MARKET_API_URL: process.env.NEXT_PUBLIC_MARKET_API_URL,
        NEXT_PUBLIC_MARKET_WS_URL: process.env.NEXT_PUBLIC_MARKET_WS_URL,
        MARKET_API_URL: process.env.MARKET_API_URL,
        NEXT_PUBLIC_VITALS_URL: process.env.NEXT_PUBLIC_VITALS_URL
    },
    {
        production: process.env.NODE_ENV === 'production' && typeof window === 'undefined',
        warn: console.warn
    }
);
