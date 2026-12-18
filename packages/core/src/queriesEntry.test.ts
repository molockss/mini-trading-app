import { describe, expect, it, vi } from 'vitest';

const react = vi.hoisted(() => ({ loaded: false }));

vi.mock('react', () => {
    react.loaded = true;
    return { createContext: () => ({}) };
});

describe('the server-safe queries entry', () => {
    it('loads without pulling React, the provider or any hook into a Server Component', async () => {
        const entry = await import('./queries');

        expect(Object.keys(entry)).toContain('marketOverviewQuery');
        expect(react.loaded).toBe(false);
    });

    it('would notice, because the react entry does load React', async () => {
        await import('./react/index');

        expect(react.loaded).toBe(true);
    });
});
