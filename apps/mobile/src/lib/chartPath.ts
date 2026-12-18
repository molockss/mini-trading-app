interface ChartPath {
    line: string;
    area: string;
    coords: ReadonlyArray<readonly [number, number]>;
    firstY: number;
    baselineY: number;
    lastY: number;
}

export function chartPath(
    values: readonly number[],
    width: number,
    height: number,
    padding = 4,
    baseline?: number
): ChartPath | null {
    const first = values[0];
    if (first === undefined || width <= 0 || height <= 0) return null;

    const scaled = baseline === undefined ? values : [...values, baseline];
    const low = Math.min(...scaled);
    const range = Math.max(...scaled) - low || 1;
    const steps = values.length - 1;
    const x = (index: number) => (steps === 0 ? 0 : (index / steps) * width);
    const y = (value: number) =>
        height - padding - ((value - low) / range) * (height - padding * 2);

    const coords = values.map((value, index) => [x(index), y(value)] as const);
    const start = coords
        .map(([px, py], index) => `${index === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`)
        .join(' ');
    const line = steps === 0 ? `${start} L${width.toFixed(1)} ${y(first).toFixed(1)}` : start;

    return {
        line,
        area: `${line} L${width} ${height} L0 ${height} Z`,
        coords,
        firstY: y(first),
        baselineY: y(baseline ?? first),
        lastY: y(values.at(-1)!)
    };
}

export function nearestIndex(x: number, width: number, count: number): number {
    if (count < 2 || width <= 0) return 0;
    return Math.min(count - 1, Math.max(0, Math.round((x / width) * (count - 1))));
}
