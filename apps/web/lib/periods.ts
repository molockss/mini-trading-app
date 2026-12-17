import type { Period } from '@trading/core';
import { DEFAULT_PERIOD, periodSchema } from '@trading/core';

export function parsePeriod(value: string | string[] | null | undefined): Period {
    const parsed = periodSchema.safeParse(value);
    return parsed.success ? parsed.data : DEFAULT_PERIOD;
}
