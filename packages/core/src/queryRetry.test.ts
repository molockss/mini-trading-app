import { describe, expect, it } from 'vitest';
import { ApiError } from './api';
import { retryServerFaults } from './queryRetry';

describe('retryServerFaults', () => {
    it('tries once more after a server fault or a network error', () => {
        expect(retryServerFaults(0, new ApiError(503, 'Injected failure'))).toBe(true);
        expect(retryServerFaults(0, new Error('Network request failed'))).toBe(true);
        expect(retryServerFaults(1, new ApiError(503, 'Injected failure'))).toBe(false);
    });

    it('never repeats a request the server rejected, such as an expired cursor', () => {
        expect(retryServerFaults(0, new ApiError(400, 'Unknown cursor'))).toBe(false);
        expect(retryServerFaults(0, new ApiError(404, 'Unknown symbol'))).toBe(false);
    });
});
