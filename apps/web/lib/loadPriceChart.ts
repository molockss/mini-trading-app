export const loadPriceChart = () =>
    import('@/components/PriceChart').then((chart) => chart.PriceChart);
