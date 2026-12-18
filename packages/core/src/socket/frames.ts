import type { ServerMessage } from '../contracts';
import { serverMessageSchema } from '../contracts';

export function parseFrame(data: unknown): ServerMessage | undefined {
    if (typeof data !== 'string') return undefined;
    let payload: unknown;
    try {
        payload = JSON.parse(data);
    } catch {
        return undefined;
    }
    const parsed = serverMessageSchema.safeParse(payload);
    return parsed.success ? parsed.data : undefined;
}

export function createSequence() {
    let last = 0;
    return {
        reset() {
            last = 0;
        },
        skipped(message: { type: 'ticks' | 'heartbeat'; seq: number }): boolean {
            const expected = message.type === 'ticks' ? last + 1 : last;
            last = message.seq;
            return message.seq !== expected;
        }
    };
}
