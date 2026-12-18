type Coord = readonly [number, number];

interface Size {
    width: number;
    height: number;
}

interface Chart extends Size {
    coords: readonly Coord[];
    baselineY: number;
    band?: number;
}

export interface LabelBox {
    left: number;
    top: number;
}

const GAP = 2;
const INSET = 12;

function crosses(coords: readonly Coord[], box: LabelBox, label: Size): boolean {
    const right = box.left + label.width;
    const bottom = box.top + label.height;
    if (coords.length === 1) {
        const y = coords[0]![1];
        return y >= box.top && y <= bottom;
    }
    return coords.slice(1).some(([x2, y2], index) => {
        const [x1, y1] = coords[index]!;
        const from = Math.max(x1, box.left);
        const to = Math.min(x2, right);
        if (from > to) return false;
        const at = (x: number) => (x2 === x1 ? y1 : y1 + ((x - x1) / (x2 - x1)) * (y2 - y1));
        const low = Math.min(at(from), at(to));
        const high = Math.max(at(from), at(to));
        return high >= box.top && low <= bottom;
    });
}

export function baselineLabelBox(chart: Chart, label: Size): LabelBox {
    const band = chart.band ?? 0;
    const above = chart.baselineY - label.height - GAP;
    const below = chart.baselineY + GAP;
    const end = chart.width - INSET - label.width;
    const candidates: LabelBox[] = [
        { left: end, top: above },
        { left: end, top: below },
        { left: INSET, top: above },
        { left: INSET, top: below }
    ].filter((box) => box.top >= band && box.top + label.height <= chart.height - band);

    return (
        candidates.find((box) => !crosses(chart.coords, box, label)) ??
        candidates[0] ?? {
            left: end,
            top: Math.min(Math.max(band, above), chart.height - band - label.height)
        }
    );
}
