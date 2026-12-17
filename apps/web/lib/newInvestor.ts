import type { MarketApi, Portfolio } from '@trading/core';

export const NEW_INVESTOR_COOKIE = 'new-investor';
export const NEW_INVESTOR_ON = '1';

const NOTHING_INVESTED: Portfolio = { holdings: [] };

export function previewsNewInvestor(cookieHeader: string): boolean {
    return cookieHeader
        .split(';')
        .some((pair) => pair.trim() === `${NEW_INVESTOR_COOKIE}=${NEW_INVESTOR_ON}`);
}

export function withNewInvestorPreview(
    api: MarketApi,
    previewing: () => boolean | Promise<boolean>
): MarketApi {
    return {
        ...api,
        portfolio: async (signal) =>
            (await previewing()) ? NOTHING_INVESTED : api.portfolio(signal)
    };
}
