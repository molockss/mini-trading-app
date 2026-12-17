import type { Period } from '@trading/core';
import { periodSchema } from '@trading/core';

export const DEFAULT_PERIOD: Period = '1D';

export function parsePeriod(value: string | string[] | null | undefined): Period {
    const parsed = periodSchema.safeParse(value);
    return parsed.success ? parsed.data : DEFAULT_PERIOD;
}
