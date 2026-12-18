// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createListeners } from '../socket/listeners';
import { createFakeClient } from './test/fakeClient';
import { useStaleSince } from './useStaleSince';

describe('useStaleSince', () => {
    it('follows the socket: a time while prices are stale, nothing once they are live again', () => {
        const { client, wrapper } = createFakeClient();
        const status = createListeners();
        let staleSince: number | null = null;
        client.socket.subscribeStatus = status.add;
        client.socket.getStaleSince = () => staleSince;
        const { result } = renderHook(() => useStaleSince(), { wrapper });
        expect(result.current).toBeNull();

        act(() => {
            staleSince = 1_700_000_000_000;
            status.emit();
        });
        expect(result.current).toBe(1_700_000_000_000);

        act(() => {
            staleSince = null;
            status.emit();
        });
        expect(result.current).toBeNull();
    });
});
