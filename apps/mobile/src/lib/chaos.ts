import { env } from './env';

export const CHAOS_LATENCY_MS = 1500;
export const CHAOS_FAILURE_RATE = 0.5;

export interface ChaosSettings {
    latencyMs: number;
    failureRate: number;
    feedPaused: boolean;
}

async function request(path: string, body?: Partial<ChaosSettings>): Promise<Response> {
    return fetch(
        `${env.apiUrl}${path}`,
        body
            ? {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify(body)
              }
            : undefined
    );
}

async function settingsFrom(response: Response): Promise<ChaosSettings> {
    if (!response.ok) throw new Error(`Chaos request failed with ${response.status}`);
    return (await response.json()) as ChaosSettings;
}

export async function fetchChaos(): Promise<ChaosSettings | null> {
    const response = await request('/api/chaos');
    return response.status === 404 ? null : settingsFrom(response);
}

export async function updateChaos(patch: Partial<ChaosSettings>): Promise<ChaosSettings> {
    return settingsFrom(await request('/api/chaos', patch));
}

export async function dropConnections(): Promise<void> {
    const response = await request('/api/chaos/drop', {});
    if (!response.ok) throw new Error(`Chaos request failed with ${response.status}`);
}
