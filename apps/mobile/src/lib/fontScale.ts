export const MAX_FONT_SCALE = 1.4;

export function cappedFontScale(fontScale: number): number {
    return Math.min(fontScale, MAX_FONT_SCALE);
}
