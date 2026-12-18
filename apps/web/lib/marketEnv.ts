import { z } from 'zod';

export const LOCAL_API_URL = 'http://localhost:4000';
export const LOCAL_WS_URL = 'ws://localhost:4000/ws';

const http = z.url({ protocol: /^https?$/ });

const schema = z.object({
    NEXT_PUBLIC_MARKET_API_URL: http.optional(),
    NEXT_PUBLIC_MARKET_WS_URL: z.url({ protocol: /^wss?$/ }).optional(),
    MARKET_API_URL: http.optional(),
    NEXT_PUBLIC_VITALS_URL: http.optional()
});

type RawEnv = Record<keyof z.infer<typeof schema>, string | undefined>;

interface Options {
    production: boolean;
    warn: (message: string) => void;
}

export function resolveMarketEnv(raw: RawEnv, { production, warn }: Options) {
    const set = Object.fromEntries(Object.entries(raw).filter(([, value]) => value));
    const parsed = schema.safeParse(set);
    if (!parsed.success) {
        const problems = parsed.error.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join('; ');
        throw new Error(`Numo web cannot start: fix the market server URLs. ${problems}`);
    }
    const { NEXT_PUBLIC_MARKET_API_URL: api, NEXT_PUBLIC_MARKET_WS_URL: socket } = parsed.data;
    if (production && (!api || !socket)) {
        warn(`Market server URLs not set, using ${LOCAL_API_URL} (see .env.example).`);
    }
    const publicApiUrl = api ?? LOCAL_API_URL;
    return {
        publicApiUrl,
        publicWsUrl: socket ?? LOCAL_WS_URL,
        serverApiUrl: parsed.data.MARKET_API_URL ?? publicApiUrl,
        vitalsUrl: parsed.data.NEXT_PUBLIC_VITALS_URL
    };
}
