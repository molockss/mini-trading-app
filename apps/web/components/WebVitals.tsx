'use client';

import { useReportWebVitals } from 'next/web-vitals';
import { vitalsUrl } from '@/lib/env';

type Metric = Parameters<Parameters<typeof useReportWebVitals>[0]>[0];

function report({ name, value, rating, id }: Metric) {
    if (process.env.NODE_ENV === 'development' && rating !== 'good') {
        console.warn(`[vitals] ${name} ${Math.round(value * 1000) / 1000} (${rating})`);
    }
    if (vitalsUrl) {
        navigator.sendBeacon(
            vitalsUrl,
            JSON.stringify({ name, value, rating, id, path: window.location.pathname })
        );
    }
}

export function WebVitals() {
    useReportWebVitals(report);
    return null;
}
