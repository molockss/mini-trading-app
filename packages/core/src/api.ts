import type {
    History,
    MarketOverview,
    MarketStatus,
    Period,
    Portfolio,
    Sector,
    StockDetail,
    StockPage,
    StockSort,
    StockSummary
} from './contracts';
import {
    MAX_STOCK_PAGE_SIZE,
    historySchema,
    marketOverviewSchema,
    marketStatusSchema,
    portfolioSchema,
    stockDetailSchema,
    stockListSchema,
    stockPageSchema
} from './contracts';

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

export interface StockPageRequest {
    q?: string | undefined;
    sort?: StockSort | undefined;
    sector?: Sector | undefined;
    cursor?: string | undefined;
    limit?: number | undefined;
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
        stocks: (request: StockPageRequest = {}, signal?: AbortSignal): Promise<StockPage> => {
            const query = new URLSearchParams();
            if (request.q?.trim()) query.set('q', request.q.trim());
            if (request.sort) query.set('sort', request.sort);
            if (request.sector) query.set('sector', request.sector);
            if (request.cursor) query.set('cursor', request.cursor);
            if (request.limit) query.set('limit', String(request.limit));
            return get(`/api/stocks?${query}`, stockPageSchema, signal);
        },
        stocksBySymbol: async (
            symbols: readonly string[],
            signal?: AbortSignal
        ): Promise<StockSummary[]> => {
            const pages: Promise<StockPage>[] = [];
            for (let start = 0; start < symbols.length; start += MAX_STOCK_PAGE_SIZE) {
                const batch = symbols.slice(start, start + MAX_STOCK_PAGE_SIZE).join(',');
                pages.push(get(`/api/stocks?symbols=${batch}`, stockPageSchema, signal));
            }
            return (await Promise.all(pages)).flatMap((page) => page.items);
        },
        movers: (limit = 4, signal?: AbortSignal): Promise<StockSummary[]> =>
            get(`/api/movers?limit=${limit}`, stockListSchema, signal),
        overview: (signal?: AbortSignal): Promise<MarketOverview> =>
            get('/api/markets/overview', marketOverviewSchema, signal),
        market: (signal?: AbortSignal): Promise<MarketStatus> =>
            get('/api/market', marketStatusSchema, signal),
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
