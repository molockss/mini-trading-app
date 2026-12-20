import type { Period } from '@trading/core';
import { PERIODS } from '@trading/core';
import type { Locale } from '@trading/translations';
import { dateLocale } from '@trading/translations';

type Formatters = Record<Period, Intl.DateTimeFormat>;

type FormatterOptions = Record<Period, Intl.DateTimeFormatOptions>;

function formatters(options: FormatterOptions): (locale: Locale) => Formatters {
    const cache = new Map<Locale, Formatters>();
    return (locale) => {
        const cached = cache.get(locale);
        if (cached) return cached;
        const built = Object.fromEntries(
            PERIODS.map((period) => [
                period,
                new Intl.DateTimeFormat(dateLocale(locale), options[period])
            ])
        ) as Formatters;
        cache.set(locale, built);
        return built;
    };
}

const tooltipFormats = formatters({
    '1D': { hour: 'numeric', minute: '2-digit' },
    '1W': { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' },
    '1M': { weekday: 'short', day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { day: 'numeric', month: 'short', year: 'numeric' },
    '5Y': { day: 'numeric', month: 'short', year: 'numeric' }
});

const axisFormats = formatters({
    '1D': { hour: 'numeric', minute: '2-digit' },
    '1W': { weekday: 'short' },
    '1M': { day: 'numeric', month: 'short' },
    '3M': { day: 'numeric', month: 'short' },
    '1Y': { month: 'short' },
    '5Y': { year: 'numeric' }
});

export function axisTime(locale: Locale, period: Period, seconds: number): string {
    return axisFormats(locale)[period].format(seconds * 1000);
}

export function tooltipTime(locale: Locale, period: Period, seconds: number): string {
    return tooltipFormats(locale)[period].format(seconds * 1000);
}
