import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setNewInvestorPreview } from '@/app/actions';
import { renderWithMarket } from '@/test/renderWithMarket';
import { AppearanceSettings } from './AppearanceSettings';
import { DeveloperNote } from './DeveloperNote';
import { DeveloperSettings } from './DeveloperSettings';
import { LanguageSettings } from './LanguageSettings';
import { PreviewSettings } from './PreviewSettings';

vi.mock('@/app/actions', () => ({
    switchLocale: vi.fn(),
    setNewInvestorPreview: vi.fn(async () => undefined)
}));

const holdings = [{ symbol: 'AAPL', quantity: 1_000_000, averageCost: 10_000 }];
const CALM = { enabled: true, latencyMs: 0, failureRate: 0, feedPaused: false, dropRate: 0 };

function chaosServer(enabled: boolean) {
    let chaos = CALM;
    const posts: Array<{ path: string; body: unknown }> = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init?: RequestInit) => {
            if (!enabled) return new Response('{}', { status: 404 });
            const path = new URL(url).pathname;
            if (init?.body) {
                const body: unknown = JSON.parse(String(init.body));
                posts.push({ path, body });
                if (path === '/api/chaos') chaos = { ...chaos, ...(body as object) };
            }
            return new Response(JSON.stringify(chaos));
        })
    );
    return posts;
}

beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
        matches: false,
        addEventListener: () => undefined,
        removeEventListener: () => undefined
    }));
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.mocked(setNewInvestorPreview).mockClear();
    delete document.documentElement.dataset.theme;
    localStorage.clear();
});

describe('Settings', () => {
    it('opens with a note whose three rows lead to Break it, the other language and the markets', async () => {
        chaosServer(true);
        const user = userEvent.setup();
        renderWithMarket(
            <>
                <DeveloperNote />
                <DeveloperSettings />
            </>
        );

        expect(screen.getByRole('heading', { name: 'A note from the developer' })).toBeVisible();
        expect(screen.getByText('Osman')).toBeVisible();
        const breakIt = screen.getByRole('link', { name: /^Cut the connection/ });
        expect(breakIt).toHaveAttribute('href', '#break-it');
        await user.click(breakIt);
        const section = screen.getByRole('region', { name: 'Break it' });
        expect(section).toHaveAttribute('id', 'break-it');
        expect(section).toHaveFocus();
        expect(screen.getByText(/break the price feed on purpose/)).toBeVisible();

        const language = screen.getByRole('button', { name: /^Switch to Arabic/ });
        expect(language.closest('form')).toHaveFormValues({ locale: 'ar' });
        expect(screen.getByRole('link', { name: /^Search the market/ })).toHaveAttribute(
            'href',
            '/markets'
        );
    });

    it('marks the language in use and offers the other in its own script', () => {
        renderWithMarket(<LanguageSettings locale="ar" />, { locale: 'ar' });

        expect(screen.getByRole('button', { name: 'العربية' })).toHaveAttribute(
            'aria-pressed',
            'true'
        );
        const english = screen.getByRole('button', { name: 'English' });
        expect(english).toHaveAttribute('aria-pressed', 'false');
        expect(english.closest('form')).toHaveFormValues({ locale: 'en' });
    });

    it('follows the system until a theme is chosen, and can go back to it', async () => {
        const user = userEvent.setup();
        renderWithMarket(<AppearanceSettings />);
        expect(screen.getByRole('button', { name: 'System' })).toHaveAttribute(
            'aria-pressed',
            'true'
        );

        await user.click(screen.getByRole('button', { name: 'Dark' }));

        expect(document.documentElement.dataset.theme).toBe('dark');
        expect(localStorage.getItem('theme')).toBe('dark');
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute(
                'aria-pressed',
                'true'
            )
        );

        await user.click(screen.getByRole('button', { name: 'System' }));

        expect(document.documentElement.dataset.theme).toBeUndefined();
        expect(localStorage.getItem('theme')).toBeNull();
    });

    it('switches the new investor preview on and forgets the holdings it had loaded', async () => {
        const user = userEvent.setup();
        const { queryClient } = renderWithMarket(<PreviewSettings newInvestor={false} />);
        queryClient.setQueryData(['portfolio'], { holdings });
        const preview = screen.getByRole('switch', { name: 'Show Home as a new investor' });
        expect(preview).toHaveAttribute('aria-checked', 'false');
        expect(preview).toHaveAccessibleDescription(
            'Hides the demo holdings so you can see Home before anything is invested.'
        );

        await user.click(preview);

        expect(setNewInvestorPreview).toHaveBeenCalledWith(true);
        await waitFor(() => expect(queryClient.getQueryData(['portfolio'])).toBeUndefined());
    });

    it('shows the preview as on when the cookie says so, and switches it off', async () => {
        const user = userEvent.setup();
        renderWithMarket(<PreviewSettings newInvestor />);
        const preview = screen.getByRole('switch', { name: 'Show Home as a new investor' });
        expect(preview).toHaveAttribute('aria-checked', 'true');

        await user.click(preview);

        expect(setNewInvestorPreview).toHaveBeenCalledWith(false);
    });

    it('sends each failure control to the market server', async () => {
        const user = userEvent.setup();
        const posts = chaosServer(true);
        renderWithMarket(<DeveloperSettings />);
        const latency = await screen.findByRole('switch', {
            name: 'Slow every request by 1.5 seconds'
        });
        await waitFor(() => expect(latency).toBeEnabled());
        expect(
            screen.getByRole('button', { name: 'Drop connections once' })
        ).toHaveAccessibleDescription(/reconnect within a second and say “Back live”/);

        await user.click(latency);
        await user.click(screen.getByRole('switch', { name: 'Fail half of requests' }));
        await user.click(screen.getByRole('switch', { name: 'Pause the price feed' }));
        await user.click(screen.getByRole('button', { name: 'Drop connections once' }));

        await waitFor(() =>
            expect(posts).toEqual([
                { path: '/api/chaos', body: { latencyMs: 1500 } },
                { path: '/api/chaos', body: { failureRate: 0.5 } },
                { path: '/api/chaos', body: { feedPaused: true } },
                { path: '/api/chaos/drop', body: {} }
            ])
        );
        expect(latency).toHaveAttribute('aria-checked', 'true');

        await user.click(latency);

        await waitFor(() =>
            expect(posts.at(-1)).toEqual({ path: '/api/chaos', body: { latencyMs: 0 } })
        );
    });

    it('says so when the server has the failure controls off', async () => {
        chaosServer(false);
        renderWithMarket(<DeveloperSettings />);

        expect(
            await screen.findByText('Failure controls are switched off on this server.')
        ).toBeInTheDocument();
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });
});
