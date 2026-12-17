import type { Period } from '@trading/core';
import { periodSchema } from '@trading/core';

export const DEFAULT_PERIOD: Period = '1D';

export const PERIOD_LABELS: Record<Period, { short: string; change: string }> = {
    '1D': { short: '1D', change: 'past day' },
    '1W': { short: '1W', change: 'past week' },
    '1M': { short: '1M', change: 'past month' },
    '3M': { short: '3M', change: 'past 3 months' },
    '1Y': { short: '1Y', change: 'past year' },
    ALL: { short: 'All', change: 'past 5 years' }
};

export function parsePeriod(value: string | string[] | null | undefined): Period {
    const parsed = periodSchema.safeParse(value);
    return parsed.success ? parsed.data : DEFAULT_PERIOD;
}
