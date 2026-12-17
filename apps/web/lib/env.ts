const DEFAULT_API_URL = 'http://localhost:4000';
const DEFAULT_WS_URL = 'ws://localhost:4000/ws';

export const publicApiUrl = process.env.NEXT_PUBLIC_MARKET_API_URL ?? DEFAULT_API_URL;
export const publicWsUrl = process.env.NEXT_PUBLIC_MARKET_WS_URL ?? DEFAULT_WS_URL;
export const serverApiUrl = process.env.MARKET_API_URL ?? publicApiUrl;
