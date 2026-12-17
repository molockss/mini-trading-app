import { createMarketApi } from '@trading/core';
import { describe, expect, it } from 'vitest';
import { previewsNewInvestor, withNewInvestorPreview } from './newInvestor';

const holdings = [{ symbol: 'AAPL', quantity: 1_000_000, averageCost: 10_000 }];

function api(previewing: boolean) {
    const requests: string[] = [];
    const real = createMarketApi('http://test', async (url) => {
        requests.push(url);
        return new Response(JSON.stringify({ holdings }));
    });
    return { requests, api: withNewInvestorPreview(real, () => previewing) };
}

describe('the new investor preview', () => {
    it('is on only while its cookie is set', () => {
        expect(previewsNewInvestor('locale=ar; new-investor=1')).toBe(true);
        expect(previewsNewInvestor('new-investor=0; locale=ar')).toBe(false);
        expect(previewsNewInvestor('old-new-investor=1')).toBe(false);
        expect(previewsNewInvestor('')).toBe(false);
    });

    it('answers with no holdings, without asking the server, while on', async () => {
        const preview = api(true);

        await expect(preview.api.portfolio()).resolves.toEqual({ holdings: [] });
        expect(preview.requests).toEqual([]);
    });

    it('leaves the portfolio alone while off', async () => {
        const real = api(false);

        await expect(real.api.portfolio()).resolves.toEqual({ holdings });
        expect(real.requests).toEqual(['http://test/api/portfolio']);
    });
});
