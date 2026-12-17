import { beforeEach, describe, expect, it, vi } from 'vitest';

const saved = new Map<string, string>();

vi.mock('@react-native-async-storage/async-storage', () => ({
    default: {
        getItem: async (key: string) => saved.get(key) ?? null,
        setItem: async (key: string, value: string) => void saved.set(key, value),
        removeItem: async (key: string) => void saved.delete(key)
    }
}));

async function freshStart() {
    vi.resetModules();
    const store = await import('./newInvestor');
    await store.restoreNewInvestor();
    return store;
}

beforeEach(() => saved.clear());

describe('new investor preview', () => {
    it('is off until someone turns it on', async () => {
        const store = await freshStart();
        expect(store.isNewInvestor()).toBe(false);
    });

    it('is still on after the app restarts', async () => {
        const store = await freshStart();
        store.setNewInvestor(true);
        expect(store.isNewInvestor()).toBe(true);
        expect((await freshStart()).isNewInvestor()).toBe(true);
    });

    it('is off again after a restart once turned off', async () => {
        const store = await freshStart();
        store.setNewInvestor(true);
        store.setNewInvestor(false);
        expect((await freshStart()).isNewInvestor()).toBe(false);
    });

    it('treats unknown stored values as off', async () => {
        const { parseNewInvestor } = await freshStart();
        expect(parseNewInvestor(null)).toBe(false);
        expect(parseNewInvestor('true')).toBe(false);
        expect(parseNewInvestor('on')).toBe(true);
    });
});
