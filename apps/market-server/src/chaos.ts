import { z } from 'zod';

export const chaosSchema = z
    .object({
        latencyMs: z.number().int().min(0).max(10_000),
        failureRate: z.number().min(0).max(1),
        ticksPaused: z.boolean()
    })
    .partial();

export interface Chaos {
    enabled: boolean;
    latencyMs: number;
    failureRate: number;
    ticksPaused: boolean;
}

export function createChaos(enabled: boolean): Chaos {
    return { enabled, latencyMs: 0, failureRate: 0, ticksPaused: false };
}
