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
    { symbol: 'AAPL', quantity: 3_000_000, averageCost: 12_000 },
    { symbol: 'MSFT', quantity: 2_000_000, averageCost: 35_000 }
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
                holdings={[...holdings, { symbol: 'ZZZZ', quantity: 9_000_000, averageCost: 100 }]}
            />
        );

        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('reads fractional and single quantities naturally', () => {
        renderWithMarket(
            <HoldingsList
                stocks={stocks}
                holdings={[
                    { symbol: 'AAPL', quantity: 34_100, averageCost: 12_000 },
                    { symbol: 'MSFT', quantity: 1_000_000, averageCost: 35_000 }
                ]}
            />
        );

        expect(row('Apple')).toHaveTextContent('0.0341 shares');
        expect(row('Apple')).toHaveTextContent('$5.12');
        expect(row('Microsoft')).toHaveTextContent(/1 share(?!s)/);
    });

    it('keeps the label-then-number form in Arabic', () => {
        renderWithMarket(
            <HoldingsList
                stocks={stocks}
                holdings={[{ symbol: 'AAPL', quantity: 2_500_000, averageCost: 12_000 }]}
            />,
            { locale: 'ar' }
        );

        expect(row('Apple')).toHaveTextContent(/عدد الأسهم: .?2\.5/);
    });

    it('captions the change column as today and shows each share price', () => {
        renderWithMarket(<HoldingsList stocks={stocks} holdings={holdings} />);

        expect(screen.getByText('Today')).toBeInTheDocument();
        expect(within(row('Apple')).getByText('$150.00')).toBeInTheDocument();
    });
});
