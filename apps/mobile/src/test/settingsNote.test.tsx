import { fireEvent, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DeveloperNote } from '@/components/DeveloperNote';
import { AppLocaleProvider } from '@/lib/locale';
import { renderWithMarket } from './renderWithMarket';
import { router } from './router';

it('opens Settings with a note whose rows show Break it, switch the language and open the markets', async () => {
    const showBreakIt = vi.fn();
    renderWithMarket(
        <AppLocaleProvider>
            <DeveloperNote onShowBreakIt={showBreakIt} />
        </AppLocaleProvider>
    );

    expect(await screen.findByRole('heading', { name: 'A note from the developer' })).toBeTruthy();
    expect(screen.getByText('Osman')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cut the connection' }));
    expect(showBreakIt).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('link', { name: 'Search the market' }));
    expect(router.navigate).toHaveBeenCalledWith('/markets');

    fireEvent.click(screen.getByRole('button', { name: 'Switch to Arabic' }));
    expect(await screen.findByRole('heading', { name: 'كلمة من المطوّر' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'حوّل إلى الإنجليزية' })).toBeTruthy();
});

it('leaves the Break it row out where the Break it section is not shown', () => {
    renderWithMarket(<DeveloperNote />);

    expect(screen.queryByRole('button', { name: 'Cut the connection' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Switch to Arabic' })).toBeTruthy();
});
