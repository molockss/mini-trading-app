import { DEFAULT_PERIOD } from '@trading/core';
import type { usePortfolioSeries } from '@trading/core/react';
import { useTranslate } from '@trading/core/react';
import { StyleSheet, View } from 'react-native';
import { LineChart } from '../LineChart';
import { Message } from '../States';

const HEIGHT = 160;

export function PortfolioChart({ chart }: { chart: ReturnType<typeof usePortfolioSeries> }) {
    const t = useTranslate();
    const { series } = chart;

    if (!series) {
        return (
            <View style={styles.placeholder}>
                {chart.failed && (
                    <Message
                        title={t('portfolio.chartFailed')}
                        actionLabel={t('error.retry')}
                        onAction={chart.retry}
                    />
                )}
            </View>
        );
    }

    return (
        <LineChart
            points={series.points}
            period={series.period}
            direction={series.change.direction}
            label={t('portfolio.chartLabel', { period: t(`period.${series.period}.change`) })}
            height={HEIGHT}
            flatFill
            edgeInset={16}
            {...(series.period === DEFAULT_PERIOD
                ? { baseline: series.base, baselineLabel: t('portfolio.previousClose') }
                : {})}
        />
    );
}

const styles = StyleSheet.create({
    placeholder: { height: HEIGHT, justifyContent: 'center', overflow: 'hidden' }
});
