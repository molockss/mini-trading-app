export function createListeners<Args extends unknown[] = []>() {
    const listeners = new Set<(...args: Args) => void>();
    return {
        add(listener: (...args: Args) => void): () => void {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        emit(...args: Args) {
            listeners.forEach((listener) => listener(...args));
        }
    };
}
