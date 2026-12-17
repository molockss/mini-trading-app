import { createChaosClient } from '@trading/core';
import { publicApiUrl } from './env';

export type { ChaosSettings } from '@trading/core';
export { CHAOS_FAILURE_RATE, CHAOS_LATENCY_MS } from '@trading/core';

const client = createChaosClient(publicApiUrl);

export const fetchChaos = client.read;
export const updateChaos = client.update;
export const dropConnections = client.dropConnections;
