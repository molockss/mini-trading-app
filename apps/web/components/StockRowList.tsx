import type { StockSummary } from '@trading/core';
import { cn } from '@/lib/cn';
import { STOCK_LIST_CARD, STOCK_ROW_HEIGHT, StockRow } from './StockRow';

interface StockRowListProps {
    stocks: readonly StockSummary[];
    label: string;
    className?: string;
}

export function StockRowList({ stocks, label, className }: StockRowListProps) {
    return (
        <ul aria-label={label} className={cn(STOCK_LIST_CARD, STOCK_ROW_HEIGHT, className)}>
            {stocks.map((stock, index) => (
                <StockRow
                    key={stock.symbol}
                    stock={stock}
                    position={index + 1}
                    listSize={stocks.length}
                />
            ))}
        </ul>
    );
}
