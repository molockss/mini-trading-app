import type { History, Period, PricePoint, StockDetail } from './contracts';
import type { PriceChange } from './money';
import { priceChange } from './money';
import type { LiveQuote } from './stores/quoteStore';

export const DEFAULT_PERIOD: Period = '1D';

export interface StockDetailViewInput {
    stock: Pick<StockDetail, 'symbol' | 'price' | 'previousClose'>;
    live?: LiveQuote | undefined;
    period: Period;
    history?: History | undefined;
}

export interface StockDetailView {
    price: number;
    base: number;
    change: PriceChange;
    points: readonly PricePoint[];
    shownPeriod: Period;
    isSwitchingPeriod: boolean;
}

export function stockDetailView({
    stock,
    live,
    period,
    history
}: StockDetailViewInput): StockDetailView {
    const price = live?.price ?? stock.price;
    const shown = history?.symbol === stock.symbol ? history : undefined;
    const first = shown?.points[0];
    const last = shown?.points.at(-1);
    if (!shown || !first || !last) {
        return {
            price,
            base: stock.previousClose,
            change: priceChange(price, stock.previousClose),
            points: [],
            shownPeriod: DEFAULT_PERIOD,
            isSwitchingPeriod: period !== DEFAULT_PERIOD
        };
    }

    const liveIsNewer = live !== undefined && live.ts >= last.t;
    const base = shown.period === DEFAULT_PERIOD ? stock.previousClose : first.p;
    return {
        price,
        base,
        change: priceChange(price, base),
        points: liveIsNewer
            ? [...shown.points.slice(0, -1), { t: last.t, p: live.price }]
            : shown.points,
        shownPeriod: shown.period,
        isSwitchingPeriod: shown.period !== period
    };
}
