import 'server-only';
import { createMarketApi } from '@trading/core';
import { serverApiUrl } from './env';

export const serverApi = createMarketApi(serverApiUrl, (input, init) =>
    fetch(input, { ...init, cache: 'no-store' })
);
