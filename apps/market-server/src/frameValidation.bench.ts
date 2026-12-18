import { MAX_SUBSCRIPTIONS, serverMessageSchema } from '@trading/core';

const RUNS = 1_000;
const WARMUP_RUNS = 100;

const frame = JSON.stringify({
    type: 'ticks',
    seq: 1,
    quotes: Array.from({ length: MAX_SUBSCRIPTIONS }, (_, index) => ({
        symbol: String.fromCharCode(65 + (index % 26), 65 + Math.floor(index / 26)),
        price: 10_000 + index,
        ts: 1_766_000_000_000 + index
    }))
});

function meanMicroseconds(work: () => unknown): number {
    for (let run = 0; run < WARMUP_RUNS; run += 1) work();
    const started = performance.now();
    for (let run = 0; run < RUNS; run += 1) work();
    return Math.round(((performance.now() - started) / RUNS) * 1_000);
}

const parseOnly = meanMicroseconds(() => JSON.parse(frame));
const validated = meanMicroseconds(() => serverMessageSchema.parse(JSON.parse(frame)));

console.log(`${MAX_SUBSCRIPTIONS}-quote ticks frame, ${frame.length} bytes, mean of ${RUNS} runs`);
console.log(`JSON.parse alone:           ${parseOnly} µs`);
console.log(`JSON.parse plus validation: ${validated} µs`);
