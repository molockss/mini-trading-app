import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SNAPSHOT_TS, stock } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { HoldingsList } from './HoldingsList';

const stocks = [
    stock({ symbol: 'AAPL', name: 'Apple', price: 15_000 }),
    stock({ symbol: 'MSFT', name: 'Microsoft', price: 40_000 })
];
const holdings = [
    { symbol: 'AAPL', shares: 3, averageCost: 12_000 },
    { symbol: 'MSFT', shares: 2, averageCost: 35_000 }
];

const row = (name: string) => screen.getByRole('link', { name }).closest('li')!;

describe('HoldingsList', () => {
    it('values a holding at shares times the live price and revalues it on a tick', () => {
        const { tick } = renderWithMarket(<HoldingsList stocks={stocks} holdings={holdings} />);
        expect(within(row('Apple')).getByText('$450.00')).toBeInTheDocument();
        expect(within(row('Microsoft')).getByText('$800.00')).toBeInTheDocument();

        tick('AAPL', 16_000, SNAPSHOT_TS + 1_000);

        expect(within(row('Apple')).getByText('$480.00')).toBeInTheDocument();
        expect(within(row('Microsoft')).getByText('$800.00')).toBeInTheDocument();
    });

    it('renders no row for a holding whose stock is not listed', () => {
        renderWithMarket(
            <HoldingsList
                stocks={stocks}
                holdings={[...holdings, { symbol: 'ZZZZ', shares: 9, averageCost: 100 }]}
            />
        );

        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });
});
