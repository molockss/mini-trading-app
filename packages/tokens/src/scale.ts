export const spacing = [0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

export const radii = { sm: 6, md: 10, lg: 14, xl: 20, full: 999 } as const;

export const typography = {
    display: { size: 36, lineHeight: 40, weight: '600' },
    displaySm: { size: 30, lineHeight: 36, weight: '600' },
    title: { size: 20, lineHeight: 28, weight: '600' },
    body: { size: 16, lineHeight: 24, weight: '400' },
    bodyStrong: { size: 16, lineHeight: 24, weight: '600' },
    label: { size: 14, lineHeight: 20, weight: '500' },
    caption: { size: 12, lineHeight: 16, weight: '400' }
} as const;

export const motion = {
    tickFlash: 600,
    toastIn: 160,
    toast: 3000,
    toastWithAction: 5000,
    skeleton: 1200
} as const;
