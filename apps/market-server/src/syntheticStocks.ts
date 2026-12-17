import type { Sector } from '@trading/core';
import { createRandom } from './sim/prng';
import type { StockSeed } from './stocks';
import { STOCKS } from './stocks';

const PREFIXES = [
    'Alder',
    'Amber',
    'Arbor',
    'Aster',
    'Basalt',
    'Birch',
    'Brook',
    'Cedar',
    'Cinder',
    'Cobalt',
    'Copper',
    'Coral',
    'Delta',
    'Ember',
    'Fern',
    'Flint',
    'Garnet',
    'Harbor',
    'Hazel',
    'Indigo',
    'Ivory',
    'Jasper',
    'Juniper',
    'Kestrel',
    'Larch',
    'Linden',
    'Maple',
    'Meadow',
    'Nimbus',
    'Onyx',
    'Opal',
    'Pebble',
    'Quartz',
    'Ridge',
    'Saffron',
    'Summit',
    'Thistle',
    'Umber',
    'Willow',
    'Zephyr'
];

const INDUSTRIES: readonly { en: string; ar: string; sector: Sector }[] = [
    { en: 'Aerospace', ar: 'الطيران والفضاء', sector: 'industrials' },
    { en: 'Agriculture', ar: 'الزراعة', sector: 'consumerStaples' },
    { en: 'Biotech', ar: 'التقنية الحيوية', sector: 'healthcare' },
    { en: 'Chemicals', ar: 'الكيماويات', sector: 'materials' },
    { en: 'Cloud', ar: 'الخدمات السحابية', sector: 'technology' },
    { en: 'Construction', ar: 'البناء', sector: 'industrials' },
    { en: 'Education', ar: 'التعليم', sector: 'consumerDiscretionary' },
    { en: 'Energy', ar: 'الطاقة', sector: 'energy' },
    { en: 'Foods', ar: 'الأغذية', sector: 'consumerStaples' },
    { en: 'Gaming', ar: 'الألعاب', sector: 'communication' },
    { en: 'Healthcare', ar: 'الرعاية الصحية', sector: 'healthcare' },
    { en: 'Insurance', ar: 'التأمين', sector: 'financials' },
    { en: 'Logistics', ar: 'الخدمات اللوجستية', sector: 'industrials' },
    { en: 'Media', ar: 'الإعلام', sector: 'communication' },
    { en: 'Mining', ar: 'التعدين', sector: 'materials' },
    { en: 'Mobility', ar: 'التنقل', sector: 'consumerDiscretionary' },
    { en: 'Payments', ar: 'المدفوعات', sector: 'financials' },
    { en: 'Pharma', ar: 'الأدوية', sector: 'healthcare' },
    { en: 'Retail', ar: 'التجزئة', sector: 'consumerDiscretionary' },
    { en: 'Robotics', ar: 'الروبوتات', sector: 'industrials' },
    { en: 'Semiconductors', ar: 'أشباه الموصلات', sector: 'technology' },
    { en: 'Software', ar: 'البرمجيات', sector: 'technology' },
    { en: 'Telecom', ar: 'الاتصالات', sector: 'communication' },
    { en: 'Travel', ar: 'السفر', sector: 'consumerDiscretionary' },
    { en: 'Utilities', ar: 'المرافق', sector: 'utilities' },
    { en: 'Property', ar: 'العقارات', sector: 'realEstate' }
];

const SUFFIXES = [
    'Group',
    'Holdings',
    'Labs',
    'Partners',
    'Systems',
    'Works',
    'Global',
    'Industries',
    'Networks',
    'Ventures'
];

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TICKER_LENGTH = 4;

export const MAX_MARKET_SIZE =
    STOCKS.length + PREFIXES.length * INDUSTRIES.length * SUFFIXES.length;

export function createStocks(size: number, seed = 'market'): StockSeed[] {
    const random = createRandom(`${seed}:synthetic`);
    const taken = new Set(STOCKS.map((stock) => stock.symbol));
    const stocks = [...STOCKS];
    const target = Math.min(size, MAX_MARKET_SIZE);

    for (let index = 0; stocks.length < target; index += 1) {
        const prefix = PREFIXES[index % PREFIXES.length]!;
        const industry = INDUSTRIES[Math.floor(index / PREFIXES.length) % INDUSTRIES.length]!;
        const suffix = SUFFIXES[Math.floor(index / (PREFIXES.length * INDUSTRIES.length))]!;

        let symbol = '';
        do {
            symbol = Array.from(
                { length: TICKER_LENGTH },
                () => LETTERS[Math.floor(random() * LETTERS.length)]
            ).join('');
        } while (taken.has(symbol));
        taken.add(symbol);

        stocks.push({
            symbol,
            name: `${prefix} ${industry.en} ${suffix}`,
            exchange: random() < 0.5 ? 'NASDAQ' : 'NYSE',
            sector: industry.sector,
            basePrice: Math.round((5 + random() * 495) * 100) / 100,
            dailyVolatility: 0.008 + random() * 0.027,
            sharesOutstanding: Math.round((0.1 + random() * 4.9) * 1e9),
            about: {
                en: `A synthetic ${industry.en.toLowerCase()} company, generated to test the app at scale.`,
                ar: `شركة افتراضية في قطاع ${industry.ar}، أُنشئت لاختبار التطبيق مع عدد كبير من الأسهم.`
            }
        });
    }
    return stocks;
}
