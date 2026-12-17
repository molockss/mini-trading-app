import type { Sector } from '@trading/core';

export interface StockSeed {
    symbol: string;
    name: string;
    exchange: 'NASDAQ' | 'NYSE';
    sector: Sector;
    basePrice: number;
    dailyVolatility: number;
    sharesOutstanding: number;
    about: { en: string; ar: string };
}

export const STOCKS: readonly StockSeed[] = [
    stock('AAPL', 'Apple', 'NASDAQ', 'technology', 254.73, 0.014, 15.1e9, {
        en: 'Designs consumer hardware, software and services.',
        ar: 'تصمّم أجهزة وبرمجيات وخدمات للمستهلكين.'
    }),
    stock('MSFT', 'Microsoft', 'NASDAQ', 'technology', 468.2, 0.013, 7.4e9, {
        en: 'Builds productivity software, cloud infrastructure and developer tools.',
        ar: 'تطوّر برمجيات الإنتاجية والبنية السحابية وأدوات المطوّرين.'
    }),
    stock('NVDA', 'NVIDIA', 'NASDAQ', 'technology', 177.19, 0.026, 24.4e9, {
        en: 'Designs graphics and accelerated computing chips.',
        ar: 'تصمّم شرائح الرسوميات والحوسبة المتسارعة.'
    }),
    stock('GOOGL', 'Alphabet', 'NASDAQ', 'communication', 322.69, 0.016, 12.1e9, {
        en: 'Runs search, advertising, cloud and consumer software businesses.',
        ar: 'تدير أعمال البحث والإعلانات والخدمات السحابية وبرمجيات المستهلكين.'
    }),
    stock('AMZN', 'Amazon', 'NASDAQ', 'consumerDiscretionary', 245.1, 0.018, 10.6e9, {
        en: 'Operates online retail, logistics and cloud computing services.',
        ar: 'تدير خدمات التجزئة الإلكترونية واللوجستيات والحوسبة السحابية.'
    }),
    stock('META', 'Meta Platforms', 'NASDAQ', 'communication', 647.16, 0.02, 2.5e9, {
        en: 'Operates social networks and messaging products.',
        ar: 'تدير شبكات تواصل اجتماعي وتطبيقات مراسلة.'
    }),
    stock('TSLA', 'Tesla', 'NASDAQ', 'consumerDiscretionary', 430.25, 0.032, 3.2e9, {
        en: 'Makes electric vehicles and energy storage products.',
        ar: 'تصنّع المركبات الكهربائية ومنتجات تخزين الطاقة.'
    }),
    stock('NFLX', 'Netflix', 'NASDAQ', 'communication', 96.41, 0.019, 4.3e9, {
        en: 'Runs a subscription video streaming service.',
        ar: 'تدير خدمة بثّ فيديو بالاشتراك.'
    }),
    stock('AMD', 'Advanced Micro Devices', 'NASDAQ', 'technology', 214.35, 0.028, 1.6e9, {
        en: 'Designs processors for PCs, servers and consoles.',
        ar: 'تصمّم معالجات للحواسيب الشخصية والخوادم وأجهزة الألعاب.'
    }),
    stock('INTC', 'Intel', 'NASDAQ', 'technology', 49.98, 0.024, 4.4e9, {
        en: 'Designs and manufactures semiconductors.',
        ar: 'تصمّم أشباه الموصلات وتصنّعها.'
    }),
    stock('JPM', 'JPMorgan Chase', 'NYSE', 'financials', 312.44, 0.012, 2.8e9, {
        en: 'Provides consumer, commercial and investment banking.',
        ar: 'تقدّم خدمات مصرفية للأفراد والشركات والاستثمار.'
    }),
    stock('V', 'Visa', 'NYSE', 'financials', 348.9, 0.011, 1.9e9, {
        en: 'Operates a global card payments network.',
        ar: 'تدير شبكة عالمية للمدفوعات بالبطاقات.'
    }),
    stock('MA', 'Mastercard', 'NYSE', 'financials', 571.05, 0.012, 0.9e9, {
        en: 'Operates a global card payments network.',
        ar: 'تدير شبكة عالمية للمدفوعات بالبطاقات.'
    }),
    stock('DIS', 'Walt Disney', 'NYSE', 'communication', 112.6, 0.015, 1.8e9, {
        en: 'Runs film studios, streaming services and theme parks.',
        ar: 'تدير استوديوهات أفلام وخدمات بثّ ومدن ترفيهية.'
    }),
    stock('KO', 'Coca-Cola', 'NYSE', 'consumerStaples', 70.12, 0.008, 4.3e9, {
        en: 'Makes and distributes non-alcoholic beverages.',
        ar: 'تصنّع المشروبات غير الكحولية وتوزّعها.'
    }),
    stock('NKE', 'Nike', 'NYSE', 'consumerDiscretionary', 81.09, 0.017, 1.5e9, {
        en: 'Designs and sells athletic footwear and apparel.',
        ar: 'تصمّم الأحذية والملابس الرياضية وتبيعها.'
    }),
    stock('PLTR', 'Palantir Technologies', 'NASDAQ', 'technology', 169.03, 0.034, 2.3e9, {
        en: 'Builds data analysis platforms for governments and enterprises.',
        ar: 'تطوّر منصات لتحليل البيانات للحكومات والشركات.'
    }),
    stock('UBER', 'Uber Technologies', 'NYSE', 'industrials', 92.37, 0.022, 2.1e9, {
        en: 'Runs ride-hailing and delivery marketplaces.',
        ar: 'تدير منصات لطلب السيارات والتوصيل.'
    }),
    stock('SHOP', 'Shopify', 'NYSE', 'technology', 158.74, 0.027, 1.3e9, {
        en: 'Provides commerce software for merchants.',
        ar: 'توفّر برمجيات التجارة للتجّار.'
    }),
    stock('COIN', 'Coinbase Global', 'NASDAQ', 'financials', 271.5, 0.038, 0.25e9, {
        en: 'Operates a cryptocurrency exchange and custody platform.',
        ar: 'تدير منصة لتداول العملات الرقمية وحفظها.'
    })
];

function stock(
    symbol: string,
    name: string,
    exchange: StockSeed['exchange'],
    sector: Sector,
    basePrice: number,
    dailyVolatility: number,
    sharesOutstanding: number,
    about: StockSeed['about']
): StockSeed {
    return { symbol, name, exchange, sector, basePrice, dailyVolatility, sharesOutstanding, about };
}
