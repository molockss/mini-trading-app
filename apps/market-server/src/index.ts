import { createMarketServer } from './server';
import { Market } from './sim/market';
import { STOCKS } from './stocks';

const port = Number(process.env.PORT ?? 4000);
const chaos = process.env.CHAOS === '1';

const server = createMarketServer({ market: new Market({ stocks: STOCKS }), chaos });
const listening = await server.listen(port);

console.log(`market-server listening on http://localhost:${listening} (ws at /ws)`);
if (chaos) console.log('chaos controls enabled at /api/chaos');

const shutdown = () => void server.close().then(() => process.exit(0));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
