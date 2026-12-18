import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import StockListScreen from '@/app/stocks/list';
import { marketStatus, stock, stockPage } from './fixtures';
import { renderWithMarket } from './renderWithMarket';

const first = stockPage([stock({ symbol: 'AAA', name: 'First' })], {
    nextCursor: 'one',
    total: 3
});
const second = stockPage([stock({ symbol: 'BBB', name: 'Second' })], {
    nextCursor: 'two',
    total: 3
});
const third = stockPage([stock({ symbol: 'CCC', name: 'Third' })], { total: 3 });

function scrollToEnd() {
    fireEvent.click(screen.getByRole('button', { name: 'scroll to end' }));
}

it('loads the next page when the list reaches its end, and says when it is complete', async () => {
    const { requests } = renderWithMarket(<StockListScreen />, {
        respond: (path) => {
            if (path === '/api/market') return marketStatus();
            if (path.includes('cursor=one')) return second;
            if (path.includes('cursor=two')) return third;
            return path.startsWith('/api/stocks?') ? first : undefined;
        }
    });
    await screen.findByRole('link', { name: /^First, AAA/ });

    scrollToEnd();
    await screen.findByRole('link', { name: /^Second, BBB/ });
    scrollToEnd();
    await screen.findByRole('link', { name: /^Third, CCC/ });

    expect(screen.getByText('All 3 stocks shown')).toBeTruthy();
    scrollToEnd();
    expect(requests.filter((path) => path.startsWith('/api/stocks?'))).toHaveLength(3);
});

it('keeps the loaded rows and carries on when the server no longer knows the cursor', async () => {
    let expired = true;
    const { requests } = renderWithMarket(<StockListScreen />, {
        respond: (path) => {
            if (path === '/api/market') return marketStatus();
            if (path.includes('cursor=one') && expired) {
                expired = false;
                return new Response('{"error":"cursor expired"}', { status: 400 });
            }
            if (path.includes('cursor=one')) return second;
            return path.startsWith('/api/stocks?') ? first : undefined;
        }
    });
    const listRequests = () => requests.filter((path) => path.startsWith('/api/stocks?'));
    await screen.findByRole('link', { name: /^First, AAA/ });

    scrollToEnd();
    await waitFor(() => expect(listRequests()).toHaveLength(3));
    expect(screen.getByRole('link', { name: /^First, AAA/ })).toBeTruthy();
    expect(screen.queryByText('Try again')).toBeNull();

    scrollToEnd();
    expect(await screen.findByRole('link', { name: /^Second, BBB/ })).toBeTruthy();
});

it('loads the next page once a refetch settles when the end was reached during it', async () => {
    let release: (() => void) | undefined;
    let firstPageRequests = 0;
    const { requests, queryClient } = renderWithMarket(<StockListScreen />, {
        respond: (path) => {
            if (path === '/api/market') return marketStatus();
            if (path.includes('cursor=one')) return second;
            if (!path.startsWith('/api/stocks?')) return undefined;
            firstPageRequests += 1;
            if (firstPageRequests === 1) return first;
            return new Promise((resolve) => {
                release = () => resolve(first);
            });
        }
    });
    await screen.findByRole('link', { name: /^First, AAA/ });

    let refetch: Promise<void> | undefined;
    act(() => {
        refetch = queryClient.refetchQueries();
    });
    await waitFor(() => expect(release).toBeDefined());
    scrollToEnd();
    expect(requests.some((path) => path.includes('cursor=one'))).toBe(false);

    await act(async () => {
        release!();
        await refetch;
    });

    expect(await screen.findByRole('link', { name: /^Second, BBB/ })).toBeTruthy();
});
