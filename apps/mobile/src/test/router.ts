import { vi } from 'vitest';

export const router = {
    push: vi.fn(),
    navigate: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    setParams: vi.fn(),
    canGoBack: vi.fn(() => false)
};

export function useLocalSearchParams() {
    return {};
}

export function useIsFocused() {
    return true;
}
