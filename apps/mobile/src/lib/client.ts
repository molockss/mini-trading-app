import { createMarketClient } from '@trading/core';
import { env } from './env';
import { recentSearchesStorage } from './recentSearchesStorage';
import { watchlistStorage } from './watchlistStorage';

export const marketClient = createMarketClient({
    apiUrl: env.apiUrl,
    wsUrl: env.wsUrl,
    storage: watchlistStorage,
    recentSearchesStorage
});
