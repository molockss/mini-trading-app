import { z } from 'zod';

export const chaosSchema = z
    .object({
        latencyMs: z.number().int().min(0).max(10_000),
        failureRate: z.number().min(0).max(1),
        feedPaused: z.boolean(),
        dropRate: z.number().min(0).max(1)
    })
    .partial();

export interface Chaos {
    enabled: boolean;
    latencyMs: number;
    failureRate: number;
    feedPaused: boolean;
    dropRate: number;
}

export function createChaos(enabled: boolean): Chaos {
    return { enabled, latencyMs: 0, failureRate: 0, feedPaused: false, dropRate: 0 };
}
