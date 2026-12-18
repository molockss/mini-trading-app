import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stock } from '@/test/fixtures';
import { renderWithMarket } from '@/test/renderWithMarket';
import { ConnectionStatus } from './ConnectionStatus';
import { StockRow } from './StockRow';

const page = (
    <>
        <ConnectionStatus />
        <StockRow stock={stock({ symbol: 'AAPL' })} position={1} listSize={1} />
    </>
);

describe('ConnectionStatus', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('says nothing while the feed is live', () => {
        renderWithMarket(page);

        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('says nothing on a page that follows no prices', () => {
        renderWithMarket(<ConnectionStatus />);

        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('admits a dropped feed, in the language of the page', () => {
        const { drop } = renderWithMarket(page, { locale: 'ar' });

        drop();

        expect(screen.getByRole('status')).toHaveTextContent('جارٍ إعادة الاتصال');
    });

    it('says the browser is offline, whatever the feed last reported', () => {
        renderWithMarket(page);
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

        act(() => void window.dispatchEvent(new Event('offline')));

        expect(screen.getByRole('status')).toHaveTextContent('Offline');
    });
});
