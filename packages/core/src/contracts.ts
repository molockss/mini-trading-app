import { z } from 'zod';

export const PERIODS = ['1D', '1W', '1M', '3M', '1Y', 'ALL'] as const;
export const periodSchema = z.enum(PERIODS);
export type Period = z.infer<typeof periodSchema>;

export const symbolSchema = z.string().regex(/^[A-Z]{1,5}$/);
const minorUnitsSchema = z.number().int().positive();
const timestampSchema = z.number().int().nonnegative();

export const stockSummarySchema = z.object({
    symbol: symbolSchema,
    name: z.string().min(1),
    exchange: z.string().min(1),
    currency: z.literal('USD'),
    price: minorUnitsSchema,
    previousClose: minorUnitsSchema,
    sparkline: z.array(minorUnitsSchema),
    updatedAt: timestampSchema
});
export type StockSummary = z.infer<typeof stockSummarySchema>;

export const stockListSchema = z.array(stockSummarySchema);

export const stockStatsSchema = z.object({
    dayHigh: minorUnitsSchema,
    dayLow: minorUnitsSchema,
    yearHigh: minorUnitsSchema,
    yearLow: minorUnitsSchema,
    volume: z.number().int().nonnegative(),
    marketCap: minorUnitsSchema
});
export type StockStats = z.infer<typeof stockStatsSchema>;

export const stockDetailSchema = stockSummarySchema.omit({ sparkline: true }).extend({
    about: z.object({ en: z.string(), ar: z.string() }),
    stats: stockStatsSchema
});
export type StockDetail = z.infer<typeof stockDetailSchema>;

export const holdingSchema = z.object({
    symbol: symbolSchema,
    shares: z.number().int().positive(),
    averageCost: minorUnitsSchema
});
export type Holding = z.infer<typeof holdingSchema>;

export const portfolioSchema = z.object({ holdings: z.array(holdingSchema) });
export type Portfolio = z.infer<typeof portfolioSchema>;

export const pricePointSchema = z.object({
    t: timestampSchema,
    p: minorUnitsSchema
});
export type PricePoint = z.infer<typeof pricePointSchema>;

export const historySchema = z.object({
    symbol: symbolSchema,
    period: periodSchema,
    points: z.array(pricePointSchema)
});
export type History = z.infer<typeof historySchema>;

export const MAX_SYMBOLS_PER_MESSAGE = 100;
const symbolListSchema = z.array(symbolSchema).min(1).max(MAX_SYMBOLS_PER_MESSAGE);

export const clientMessageSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('subscribe'), symbols: symbolListSchema }),
    z.object({ type: z.literal('unsubscribe'), symbols: symbolListSchema })
]);
export type ClientMessage = z.infer<typeof clientMessageSchema>;

export const tickSchema = z.object({
    type: z.literal('tick'),
    symbol: symbolSchema,
    price: minorUnitsSchema,
    ts: timestampSchema
});
export type Tick = z.infer<typeof tickSchema>;

export const serverMessageSchema = z.discriminatedUnion('type', [
    tickSchema,
    z.object({ type: z.literal('heartbeat'), ts: timestampSchema }),
    z.object({
        type: z.literal('error'),
        code: z.enum(['bad_message', 'unknown_symbol']),
        message: z.string()
    })
]);
export type ServerMessage = z.infer<typeof serverMessageSchema>;

export const HEARTBEAT_INTERVAL_MS = 5_000;
