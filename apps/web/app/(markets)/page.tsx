import { HoldingsList } from '@/components/HoldingsList';
import { MarketHero } from '@/components/MarketHero';
import { serverApi } from '@/lib/serverApi';

export default async function HomePage() {
    const [stocks, portfolio] = await Promise.all([serverApi.stocks(), serverApi.portfolio()]);

    return (
        <>
            <MarketHero stocks={stocks} holdings={portfolio.holdings} />
            <HoldingsList stocks={stocks} holdings={portfolio.holdings} />
        </>
    );
}
