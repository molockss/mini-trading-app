// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createFakeClient } from './test/fakeClient';
import { useLivePrice } from './useLivePrice';

describe('useLivePrice', () => {
    it('subscribes to the quote store once, however often the row renders', () => {
        const { client, wrapper } = createFakeClient();
        const subscribe = vi.spyOn(client.quotes, 'subscribe');
        const { result, rerender } = renderHook(({ symbol }) => useLivePrice(symbol), {
            wrapper,
            initialProps: { symbol: 'AAPL' }
        });

        rerender({ symbol: 'AAPL' });
        rerender({ symbol: 'AAPL' });
        act(() => client.quotes.push('AAPL', { price: 25_473, ts: 2 }));

        expect(result.current).toEqual({ price: 25_473, ts: 2 });
        expect(subscribe).toHaveBeenCalledTimes(1);
    });

    it('moves its one subscription when the symbol changes', () => {
        const { client, subscribed, wrapper } = createFakeClient();
        const subscribe = vi.spyOn(client.quotes, 'subscribe');
        const { result, rerender } = renderHook(({ symbol }) => useLivePrice(symbol), {
            wrapper,
            initialProps: { symbol: 'AAPL' }
        });

        rerender({ symbol: 'MSFT' });
        act(() => client.quotes.push('MSFT', { price: 46_820, ts: 3 }));

        expect(subscribe.mock.calls.map(([symbol]) => symbol)).toEqual(['AAPL', 'MSFT']);
        expect(subscribed).toEqual(['AAPL', 'MSFT']);
        expect(result.current).toEqual({ price: 46_820, ts: 3 });
    });

    it('holds a socket subscription only while enabled, and keeps reading the store either way', () => {
        const { client, wrapper } = createFakeClient();
        const release = vi.fn();
        const subscribe = vi.spyOn(client.socket, 'subscribe').mockReturnValue(release);
        const { result, rerender } = renderHook(
            ({ enabled }) => useLivePrice('AAPL', { price: 25_000, ts: 1 }, enabled),
            { wrapper, initialProps: { enabled: false } }
        );
        act(() => client.quotes.push('AAPL', { price: 25_473, ts: 2 }));
        expect(subscribe).not.toHaveBeenCalled();
        expect(result.current).toEqual({ price: 25_473, ts: 2 });

        rerender({ enabled: true });
        rerender({ enabled: true });
        expect(subscribe).toHaveBeenCalledTimes(1);
        expect(release).not.toHaveBeenCalled();

        rerender({ enabled: false });
        expect(release).toHaveBeenCalledTimes(1);
        expect(result.current).toEqual({ price: 25_473, ts: 2 });
    });
});
