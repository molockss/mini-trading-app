const saved = new Map<string, string>();

export function clearStorage() {
    saved.clear();
}

const AsyncStorage = {
    getItem: async (key: string) => saved.get(key) ?? null,
    setItem: async (key: string, value: string) => void saved.set(key, value),
    removeItem: async (key: string) => void saved.delete(key)
};

export default AsyncStorage;
