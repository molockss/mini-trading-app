const marketPort = Number(process.env.E2E_MARKET_PORT ?? 4310);

export const webPort = Number(process.env.E2E_WEB_PORT ?? 3310);
export const webUrl = `http://localhost:${webPort}`;
export const marketUrl = `http://localhost:${marketPort}`;
export const marketSocketUrl = `ws://localhost:${marketPort}/ws`;
export const marketEnv = {
    PORT: String(marketPort),
    CHAOS: '1',
    ALWAYS_OPEN: '1',
    MARKET_SIZE: '600'
};
