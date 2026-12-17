'use client';

import type { Period } from '@trading/core';
import { DEFAULT_PERIOD } from '@trading/core';
import { useSearchParams } from 'next/navigation';
import { parsePeriod } from './periods';
import { replaceSearchParam } from './searchParams';

export function usePeriodParam(): [Period, (period: Period) => void] {
    const period = parsePeriod(useSearchParams().get('period'));
    const setPeriod = (next: Period) =>
        replaceSearchParam('period', next === DEFAULT_PERIOD ? '' : next);

    return [period, setPeriod];
}
