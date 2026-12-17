export interface ChartPath {
    line: string;
    area: string;
    firstY: number;
    lastY: number;
}

export function chartPath(
    values: readonly number[],
    width: number,
    height: number,
    padding = 4
): ChartPath | null {
    const first = values[0];
    if (first === undefined || values.length < 2 || width <= 0 || height <= 0) return null;

    const low = Math.min(...values);
    const range = Math.max(...values) - low || 1;
    const x = (index: number) => (index / (values.length - 1)) * width;
    const y = (value: number) =>
        height - padding - ((value - low) / range) * (height - padding * 2);

    const line = values
        .map(
            (value, index) =>
                `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)} ${y(value).toFixed(1)}`
        )
        .join(' ');

    return {
        line,
        area: `${line} L${width} ${height} L0 ${height} Z`,
        firstY: y(first),
        lastY: y(values.at(-1)!)
    };
}
