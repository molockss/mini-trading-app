export const CHAOS_LATENCY_MS = 1500;
export const CHAOS_FAILURE_RATE = 0.5;

export interface ChaosSettings {
    latencyMs: number;
    failureRate: number;
    feedPaused: boolean;
}

export interface ChaosClient {
    read: () => Promise<ChaosSettings | null>;
    update: (patch: Partial<ChaosSettings>) => Promise<ChaosSettings>;
    dropConnections: () => Promise<void>;
}

export function createChaosClient(baseUrl: string): ChaosClient {
    const request = (path: string, body?: Partial<ChaosSettings>) =>
        fetch(
            `${baseUrl}${path}`,
            body
                ? {
                      method: 'POST',
                      headers: { 'content-type': 'application/json' },
                      body: JSON.stringify(body)
                  }
                : undefined
        );
    const settingsFrom = async (response: Response) => {
        if (!response.ok) throw new Error(`Chaos request failed with ${response.status}`);
        return (await response.json()) as ChaosSettings;
    };

    return {
        read: async () => {
            const response = await request('/api/chaos');
            return response.status === 404 ? null : settingsFrom(response);
        },
        update: async (patch) => settingsFrom(await request('/api/chaos', patch)),
        dropConnections: async () => {
            const response = await request('/api/chaos/drop', {});
            if (!response.ok) throw new Error(`Chaos request failed with ${response.status}`);
        }
    };
}
