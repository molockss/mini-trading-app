import 'server-only';
import { createMarketApi } from '@trading/core';
import { serverApiUrl } from './env';
import { withNewInvestorPreview } from './newInvestor';
import { newInvestorPreviewOn } from './newInvestorCookie';

export const serverApi = withNewInvestorPreview(
    createMarketApi(serverApiUrl, (input, init) => fetch(input, { ...init, cache: 'no-store' })),
    newInvestorPreviewOn
);
