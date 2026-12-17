import type { History, Period, Portfolio, StockDetail, StockSummary } from './contracts';
import { historySchema, portfolioSchema, stockDetailSchema, stockListSchema } from './contracts';

export class ApiError extends Error {
    constructor(
        readonly status: number,
        message: string
    ) {
        super(message);
        this.name = 'ApiError';
    }
}

type Fetch = (input: string, init?: { signal?: AbortSignal }) => Promise<Response>;

interface Parser<T> {
    parse(data: unknown): T;
}

export function createMarketApi(baseUrl: string, fetchImpl: Fetch = fetch) {
    async function get<T>(path: string, schema: Parser<T>, signal?: AbortSignal): Promise<T> {
        const response = await fetchImpl(`${baseUrl}${path}`, signal ? { signal } : undefined);
        if (!response.ok) {
            throw new ApiError(response.status, `Request to ${path} failed (${response.status})`);
        }
        return schema.parse(await response.json());
    }

    return {
        stocks: (signal?: AbortSignal): Promise<StockSummary[]> =>
            get('/api/stocks', stockListSchema, signal),
        portfolio: (signal?: AbortSignal): Promise<Portfolio> =>
            get('/api/portfolio', portfolioSchema, signal),
        stock: (symbol: string, signal?: AbortSignal): Promise<StockDetail> =>
            get(`/api/stocks/${encodeURIComponent(symbol)}`, stockDetailSchema, signal),
        history: (symbol: string, period: Period, signal?: AbortSignal): Promise<History> =>
            get(
                `/api/stocks/${encodeURIComponent(symbol)}/history?period=${period}`,
                historySchema,
                signal
            )
    };
}

export type MarketApi = ReturnType<typeof createMarketApi>;
