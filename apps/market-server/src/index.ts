import { createMarketServer } from './server';
import { Market } from './sim/market';
import { createStocks } from './syntheticStocks';

const DEFAULT_MARKET_SIZE = 5000;

const port = Number(process.env.PORT ?? 4000);
const chaos = process.env.CHAOS === '1';
const alwaysOpen = process.env.ALWAYS_OPEN === '1';
const size = Number(process.env.MARKET_SIZE ?? DEFAULT_MARKET_SIZE);

const market = new Market({ stocks: createStocks(size), alwaysOpen });
const server = createMarketServer({ market, chaos });
const listening = await server.listen(port);

console.log(`market-server listening on http://localhost:${listening} (ws at /ws)`);
console.log(`${market.size} symbols, session ${market.session().status}`);
if (alwaysOpen) console.log('ALWAYS_OPEN: prices keep ticking outside session hours');
if (chaos) console.log('chaos controls enabled at /api/chaos');

const shutdown = () => void server.close().then(() => process.exit(0));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
