export interface StockSeed {
    symbol: string;
    name: string;
    exchange: 'NASDAQ' | 'NYSE';
    basePrice: number;
    dailyVolatility: number;
    sharesOutstanding: number;
    about: string;
}

export const STOCKS: readonly StockSeed[] = [
    stock(
        'AAPL',
        'Apple',
        'NASDAQ',
        254.73,
        0.014,
        15.1e9,
        'Designs consumer hardware, software and services.'
    ),
    stock(
        'MSFT',
        'Microsoft',
        'NASDAQ',
        468.2,
        0.013,
        7.4e9,
        'Builds productivity software, cloud infrastructure and developer tools.'
    ),
    stock(
        'NVDA',
        'NVIDIA',
        'NASDAQ',
        177.19,
        0.026,
        24.4e9,
        'Designs graphics and accelerated computing chips.'
    ),
    stock(
        'GOOGL',
        'Alphabet',
        'NASDAQ',
        322.69,
        0.016,
        12.1e9,
        'Runs search, advertising, cloud and consumer software businesses.'
    ),
    stock(
        'AMZN',
        'Amazon',
        'NASDAQ',
        245.1,
        0.018,
        10.6e9,
        'Operates online retail, logistics and cloud computing services.'
    ),
    stock(
        'META',
        'Meta Platforms',
        'NASDAQ',
        647.16,
        0.02,
        2.5e9,
        'Operates social networks and messaging products.'
    ),
    stock(
        'TSLA',
        'Tesla',
        'NASDAQ',
        430.25,
        0.032,
        3.2e9,
        'Makes electric vehicles and energy storage products.'
    ),
    stock(
        'NFLX',
        'Netflix',
        'NASDAQ',
        96.41,
        0.019,
        4.3e9,
        'Runs a subscription video streaming service.'
    ),
    stock(
        'AMD',
        'Advanced Micro Devices',
        'NASDAQ',
        214.35,
        0.028,
        1.6e9,
        'Designs processors for PCs, servers and consoles.'
    ),
    stock(
        'INTC',
        'Intel',
        'NASDAQ',
        49.98,
        0.024,
        4.4e9,
        'Designs and manufactures semiconductors.'
    ),
    stock(
        'JPM',
        'JPMorgan Chase',
        'NYSE',
        312.44,
        0.012,
        2.8e9,
        'Provides consumer, commercial and investment banking.'
    ),
    stock('V', 'Visa', 'NYSE', 348.9, 0.011, 1.9e9, 'Operates a global card payments network.'),
    stock(
        'MA',
        'Mastercard',
        'NYSE',
        571.05,
        0.012,
        0.9e9,
        'Operates a global card payments network.'
    ),
    stock(
        'DIS',
        'Walt Disney',
        'NYSE',
        112.6,
        0.015,
        1.8e9,
        'Runs film studios, streaming services and theme parks.'
    ),
    stock(
        'KO',
        'Coca-Cola',
        'NYSE',
        70.12,
        0.008,
        4.3e9,
        'Makes and distributes non-alcoholic beverages.'
    ),
    stock(
        'NKE',
        'Nike',
        'NYSE',
        81.09,
        0.017,
        1.5e9,
        'Designs and sells athletic footwear and apparel.'
    ),
    stock(
        'PLTR',
        'Palantir Technologies',
        'NASDAQ',
        169.03,
        0.034,
        2.3e9,
        'Builds data analysis platforms for governments and enterprises.'
    ),
    stock(
        'UBER',
        'Uber Technologies',
        'NYSE',
        92.37,
        0.022,
        2.1e9,
        'Runs ride-hailing and delivery marketplaces.'
    ),
    stock(
        'SHOP',
        'Shopify',
        'NYSE',
        158.74,
        0.027,
        1.3e9,
        'Provides commerce software for merchants.'
    ),
    stock(
        'COIN',
        'Coinbase Global',
        'NASDAQ',
        271.5,
        0.038,
        0.25e9,
        'Operates a cryptocurrency exchange and custody platform.'
    )
];

function stock(
    symbol: string,
    name: string,
    exchange: StockSeed['exchange'],
    basePrice: number,
    dailyVolatility: number,
    sharesOutstanding: number,
    about: string
): StockSeed {
    return { symbol, name, exchange, basePrice, dailyVolatility, sharesOutstanding, about };
}
