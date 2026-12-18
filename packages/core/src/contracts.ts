import { z } from 'zod';

export const PERIODS = ['1D', '1W', '1M', '3M', '1Y', 'ALL'] as const;
export const periodSchema = z.enum(PERIODS);
export type Period = z.infer<typeof periodSchema>;

export const SECTORS = [
    'technology',
    'communication',
    'consumerDiscretionary',
    'consumerStaples',
    'financials',
    'healthcare',
    'industrials',
    'energy',
    'materials',
    'utilities',
    'realEstate'
] as const;
export const sectorSchema = z.enum(SECTORS);
export type Sector = z.infer<typeof sectorSchema>;

export const STOCK_SORTS = ['marketCap', 'gain', 'drop', 'active', 'name'] as const;
export const stockSortSchema = z.enum(STOCK_SORTS);
export type StockSort = z.infer<typeof stockSortSchema>;

export const symbolSchema = z.string().regex(/^[A-Z]{1,5}$/);
const minorUnitsSchema = z.number().int().positive();
const timestampSchema = z.number().int().nonnegative();

export const stockSummarySchema = z.object({
    symbol: symbolSchema,
    name: z.string().min(1),
    exchange: z.string().min(1),
    sector: sectorSchema,
    currency: z.literal('USD'),
    price: minorUnitsSchema,
    previousClose: minorUnitsSchema,
    marketCap: minorUnitsSchema,
    volume: z.number().int().nonnegative(),
    sparkline: z.array(minorUnitsSchema),
    updatedAt: timestampSchema
});
export type StockSummary = z.infer<typeof stockSummarySchema>;

export const stockListSchema = z.array(stockSummarySchema);

export const STOCK_PAGE_SIZE = 50;
export const MAX_STOCK_PAGE_SIZE = 100;

export const stockPageSchema = z.object({
    items: stockListSchema,
    nextCursor: z.string().nullable(),
    total: z.number().int().nonnegative(),
    suggestion: z.string().min(1).optional()
});
export type StockPage = z.infer<typeof stockPageSchema>;

export const OVERVIEW_LIST_SIZE = 5;
const overviewListSchema = stockListSchema.max(OVERVIEW_LIST_SIZE);

export const marketOverviewSchema = z.object({
    gainers: overviewListSchema,
    losers: overviewListSchema,
    mostActive: overviewListSchema,
    sectors: z.array(z.object({ id: sectorSchema, count: z.number().int().positive() })),
    total: z.number().int().nonnegative(),
    asOf: z.iso.datetime()
});
export type MarketOverview = z.infer<typeof marketOverviewSchema>;

export const marketStatusSchema = z.object({
    status: z.enum(['open', 'closed']),
    opensAt: z.iso.datetime(),
    closesAt: z.iso.datetime(),
    sessionDate: z.iso.date(),
    simulated: z.boolean()
});
export type MarketStatus = z.infer<typeof marketStatusSchema>;

export const stockStatsSchema = z.object({
    dayHigh: minorUnitsSchema,
    dayLow: minorUnitsSchema,
    yearHigh: minorUnitsSchema,
    yearLow: minorUnitsSchema,
    volume: z.number().int().nonnegative(),
    marketCap: minorUnitsSchema
});
export type StockStats = z.infer<typeof stockStatsSchema>;

export const stockDetailSchema = stockSummarySchema
    .omit({ sparkline: true, marketCap: true, volume: true })
    .extend({
        about: z.object({ en: z.string(), ar: z.string() }),
        stats: stockStatsSchema
    });
export type StockDetail = z.infer<typeof stockDetailSchema>;

export const MICRO_SHARES = 1_000_000;

export const holdingSchema = z.object({
    symbol: symbolSchema,
    quantity: z.number().int().positive(),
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
export const MAX_SUBSCRIPTIONS = 500;
const symbolListSchema = z.array(symbolSchema).min(1).max(MAX_SYMBOLS_PER_MESSAGE);

export const clientMessageSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('subscribe'), symbols: symbolListSchema }),
    z.object({ type: z.literal('unsubscribe'), symbols: symbolListSchema })
]);
export type ClientMessage = z.infer<typeof clientMessageSchema>;

const sequenceSchema = z.number().int().nonnegative();

export const quoteSchema = z.object({
    symbol: symbolSchema,
    price: minorUnitsSchema,
    ts: timestampSchema
});
export type Quote = z.infer<typeof quoteSchema>;

export const serverMessageSchema = z.discriminatedUnion('type', [
    z.object({ type: z.literal('ticks'), seq: sequenceSchema, quotes: z.array(quoteSchema) }),
    z.object({ type: z.literal('heartbeat'), seq: sequenceSchema, ts: timestampSchema }),
    z.object({
        type: z.literal('error'),
        code: z.enum(['bad_message', 'unknown_symbol', 'too_many_symbols']),
        message: z.string(),
        symbol: symbolSchema.optional(),
        symbols: z.array(symbolSchema).optional()
    })
]);
export type ServerMessage = z.infer<typeof serverMessageSchema>;
export type ServerError = Extract<ServerMessage, { type: 'error' }>;

export const HEARTBEAT_INTERVAL_MS = 5_000;
export const FLUSH_INTERVAL_MS = 250;
