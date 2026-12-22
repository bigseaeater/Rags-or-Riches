import type {
  BoardSpace,
  EventCard,
  LifestyleCard,
  SmallDeckEntry,
  StandardDealCard,
  StartingProfile,
  StockDealCard,
  StockDefinition,
  StockPriceVariant,
  StockTicker,
} from '../types/game';

export const STAGE_2_TARGET = 15000;
export const MILLIONAIRE_STAGE_2_TARGET = 1000000;
export const BRIDGE_LOAN_MONTHLY_RATE = 0.1; // 10% of borrowed amount per month
export const VACANCY_RESERVE_THRESHOLD = 2000;
export const VACANCY_MONTHLY_PENALTY = 200;
export const TAX_AUDIT_MIN_PENALTY = 1000;
export const TAX_AUDIT_CASH_RATE = 0.1; // 10% of current Cash on Hand
export const TAX_AUDIT_ROUND_STEP = 50; // rounded to nearest $50
export const TAX_AUDIT_PLAN_MONTHLY_RATE = 0.1; // 10% of penalty per month
export const STARTING_HAPPINESS = 65;
export const PAYDAY_HAPPINESS_DRIFT = -3;
export const WELLNESS_HAPPINESS_DRIFT = -1;
export const BURNOUT_THRESHOLD = 20;
export const BURNOUT_RECOVERY_HAPPINESS = 40;

export const BOARD_GRID_SIZE = 10; // 10x10 outer perimeter = 36 spaces around an 8x8 center arena
export const BOARD_START_INDEX = 35; // Space #36 (Start / Payday)
export const MYSTERY_SMALL_DEAL_PROBABILITY = 0.6; // 60% Small Deal / 40% Big Deal mystery split
export const CREDIT_POINTS_TARGET = 3; // Pay off all 3 starting debts to unlock property loans

const SPACE_META: Record<
  BoardSpace['type'],
  { label: string; shortLabel: string; subtitle: string }
> = {
  deal: {
    label: 'Deal',
    shortLabel: 'Deal',
    subtitle: 'Mystery Small / Big',
  },
  payday: {
    label: 'Payday',
    shortLabel: 'Payday',
    subtitle: 'Collect Payday',
  },
  event: {
    label: 'Life Event',
    shortLabel: 'Event',
    subtitle: 'Life / Market',
  },
  lifestyle: {
    label: 'Lifestyle Choice',
    shortLabel: 'Life',
    subtitle: 'Happiness / Money',
  },
  tax_audit: {
    label: 'Tax Audit',
    shortLabel: 'Audit',
    subtitle: '10% · $1k+',
  },
  market: {
    label: 'Market Desk',
    shortLabel: 'Market',
    subtitle: 'Buyers / Rates',
  },
  side_hustle: {
    label: 'Side Hustle',
    shortLabel: 'Hustle',
    subtitle: 'Bonus / Raise',
  },
  charity: {
    label: 'Charity',
    shortLabel: 'Charity',
    subtitle: '2× Dice Perk',
  },
};

/**
 * Computes clockwise perimeter (gridRow, gridCol) coordinates for an N×N square loop
 * (4*(N-1) spaces total, starting at top-left corner (1,1) and ending at (2,1)).
 */
function buildPerimeterCoords(gridSize: number): Array<{ gridRow: number; gridCol: number }> {
  const coords: Array<{ gridRow: number; gridCol: number }> = [];
  // Top row (left -> right): (1, 1..N)
  for (let col = 1; col <= gridSize; col += 1) {
    coords.push({ gridRow: 1, gridCol: col });
  }
  // Right column (top -> bottom): (2..N, N)
  for (let row = 2; row <= gridSize; row += 1) {
    coords.push({ gridRow: row, gridCol: gridSize });
  }
  // Bottom row (right -> left): (N, N-1..1)
  for (let col = gridSize - 1; col >= 1; col -= 1) {
    coords.push({ gridRow: gridSize, gridCol: col });
  }
  // Left column (bottom -> top): (N-1..2, 1)
  for (let row = gridSize - 1; row >= 2; row -= 1) {
    coords.push({ gridRow: row, gridCol: 1 });
  }
  return coords;
}

/**
 * Balanced 36-space outer loop (4 quarters of 9 spaces):
 * - Payday: 4 evenly spaced (Spaces #9, #18, #27, #36 Start)
 * - Mystery Deal (60% Small / 40% Big draw): 17 unified emerald Deal tiles
 * - Life / Market Event: 6
 * - Lifestyle Choice: 4
 * - Tax Audit: 2 (Spaces #14 and #32 — spaced 4–5 tiles away from Paydays)
 * - Specialty (Market Desk, Charity, Side Hustle): 3
 */
const BOARD_TRACK_TYPES: BoardSpace['type'][] = [
  // Quarter 1 (#1..#9)
  'deal',
  'event',
  'deal',
  'deal',
  'lifestyle',
  'market',
  'deal',
  'deal',
  'payday',
  // Quarter 2 (#10..#18)
  'charity',
  'deal',
  'event',
  'deal',
  'tax_audit',
  'deal',
  'lifestyle',
  'deal',
  'payday',
  // Quarter 3 (#19..#27)
  'deal',
  'event',
  'deal',
  'side_hustle',
  'event',
  'deal',
  'lifestyle',
  'deal',
  'payday',
  // Quarter 4 (#28..#36)
  'deal',
  'event',
  'deal',
  'deal',
  'tax_audit',
  'event',
  'lifestyle',
  'deal',
  'payday',
];

export const BOARD_SPACES: BoardSpace[] = buildPerimeterCoords(BOARD_GRID_SIZE).map(
  ({ gridRow, gridCol }, index) => {
    const type = BOARD_TRACK_TYPES[index];
    const meta = SPACE_META[type];
    const isStart = index === BOARD_START_INDEX;
    return {
      index,
      type,
      label: meta.label,
      shortLabel: isStart ? 'Start' : meta.shortLabel,
      subtitle: isStart ? 'Start · Payday' : meta.subtitle,
      gridRow,
      gridCol,
    };
  }
);

export const CORE_SPLIT_TICKERS: StockTicker[] = [
  'VLTG',
  'APEX',
  'CRFT',
  'NEXO',
  'BRCK',
];
export const LOGISTICS_DELIVERY_BONUS = 300;

export const STARTING_PROFILES: StartingProfile[] = [
  {
    id: 'auto_tech',
    title: 'Automotive Tech',
    tagline: 'Solid monthly Payday (+$830/mo) with 3 starting debts to clear.',
    perkLabel: 'DIY Mechanic',
    perkDetail: 'Waives major car & transmission repair events ($0).',
    hazardLabel: 'Shop Tool Upgrade',
    hazardDetail: 'Occasional Shop Tool / Scanner Upgrade event.',
    jobIncomeLabel: 'Monthly Job Income',
    startingCash: 1500,
    monthlyJobIncome: 4400,
    baseExpenses: [
      { id: 'living_taxes', name: 'Living / Taxes', amount: 1400 },
      { id: 'housing', name: 'Rent / Housing', amount: 1350 },
    ],
    startingLiabilities: [
      {
        name: 'Car Loan',
        kind: 'car_loan',
        balance: 14000,
        monthlyExpense: 420,
      },
      {
        name: 'Credit Cards',
        kind: 'credit_cards',
        balance: 7000,
        monthlyExpense: 280,
      },
      {
        name: 'Tool & Equipment Loan',
        kind: 'equipment_loan',
        balance: 3000,
        monthlyExpense: 120,
      },
    ],
  },
  {
    id: 'boutique_owner',
    title: 'Boutique Shop Owner',
    tagline: 'Strong cash cushion ($2,200) and balanced freedom bar ($3,160/mo).',
    perkLabel: 'Wholesale Access',
    perkDetail: '50% off personal shopping & wardrobe Lifestyle costs.',
    hazardLabel: 'Seasonal Markdown',
    hazardDetail: 'Occasional Unsold Inventory / Seasonal Markdown event.',
    jobIncomeLabel: 'Monthly Shop Income',
    startingCash: 2200,
    monthlyJobIncome: 3800,
    baseExpenses: [
      { id: 'living_taxes', name: 'Living / Taxes', amount: 1200 },
      { id: 'housing', name: 'Studio / Housing', amount: 1250 },
    ],
    startingLiabilities: [
      {
        name: 'Car / Van Loan',
        kind: 'car_loan',
        balance: 12000,
        monthlyExpense: 360,
      },
      {
        name: 'Credit Cards',
        kind: 'credit_cards',
        balance: 6000,
        monthlyExpense: 240,
      },
      {
        name: 'Store Fixture Loan',
        kind: 'equipment_loan',
        balance: 2800,
        monthlyExpense: 110,
      },
    ],
  },
  {
    id: 'registered_nurse',
    title: 'Registered Nurse',
    tagline: 'High Payday (+$1,060/mo) balanced against student & auto loans.',
    perkLabel: 'Clinical Care Perk',
    perkDetail: 'Waives minor medical & urgent care bill events ($0).',
    hazardLabel: 'CEU & Shift Strain',
    hazardDetail: 'Occasional License/CEU Fee or Double-Shift Burnout event.',
    jobIncomeLabel: 'Monthly Hospital Income',
    startingCash: 1800,
    monthlyJobIncome: 5200,
    baseExpenses: [
      { id: 'living_taxes', name: 'Living / Taxes', amount: 1650 },
      { id: 'housing', name: 'Rent / Housing', amount: 1550 },
    ],
    startingLiabilities: [
      {
        name: 'Student Loans',
        kind: 'student_loan',
        balance: 18000,
        monthlyExpense: 450,
      },
      {
        name: 'Car Loan',
        kind: 'car_loan',
        balance: 11000,
        monthlyExpense: 330,
      },
      {
        name: 'Credit Cards',
        kind: 'credit_cards',
        balance: 4000,
        monthlyExpense: 160,
      },
    ],
  },
  {
    id: 'logistics_driver',
    title: 'Delivery & Logistics Driver',
    tagline: 'Big starting cash ($2,600) and the lowest Stage 1 escape bar ($2,700/mo).',
    perkLabel: 'Route Insider',
    perkDetail: 'Waives moving/shipping fees ($0) & boosts side-delivery cash (+$300).',
    hazardLabel: 'DOT & Tire Upkeep',
    hazardDetail: 'Occasional Commercial Tire / DOT Inspection Fee event.',
    jobIncomeLabel: 'Monthly Route Income',
    startingCash: 2600,
    monthlyJobIncome: 3400,
    baseExpenses: [
      { id: 'living_taxes', name: 'Living / Taxes', amount: 1050 },
      { id: 'housing', name: 'Rent / Housing', amount: 1100 },
    ],
    startingLiabilities: [
      {
        name: 'Work Truck Loan',
        kind: 'car_loan',
        balance: 9000,
        monthlyExpense: 270,
      },
      {
        name: 'Credit Cards',
        kind: 'credit_cards',
        balance: 4500,
        monthlyExpense: 180,
      },
      {
        name: 'Personal Loan',
        kind: 'personal_loan',
        balance: 2500,
        monthlyExpense: 100,
      },
    ],
  },
];

/**
 * 8 distinct, recurring Stock/ETF tickers (5 original + 3 new) × 5 price scenarios = 40 dynamic stock outcomes.
 */
export const STOCK_DEFINITIONS: Record<StockTicker, StockDefinition> = {
  VLTG: {
    ticker: 'VLTG',
    name: 'VoltGrid Energy',
    stockType: 'Utility',
    rangeMin: 18,
    rangeMax: 32,
    monthlyDividend: 0.6,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 18,
        minPrice: 18,
        maxPrice: 19,
        story:
          'A regional storm repair headline triggered panic selling right to its floor. Regulated grid revenues remain intact for patient dividend hunters.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 20,
        minPrice: 19,
        maxPrice: 22,
        story:
          "Shares dipped after a mild winter lowered heating demand. Long-term grid contracts haven't changed, making this a solid entry for steady dividends.",
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 26,
        minPrice: 24,
        maxPrice: 28,
        story:
          'Trading near its usual average with steady power demand. Not a steal, but reliable monthly income.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 31,
        minPrice: 29,
        maxPrice: 31,
        story:
          'Pushed near its ceiling as investors flocked to safe utilities. Great time to sell existing shares for a profit.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 32,
        minPrice: 31,
        maxPrice: 32,
        story:
          'Data-center power contracts sparked a rare utility rally to the very top of its range. Prime profit-taking exit.',
      },
    },
  },
  APEX: {
    ticker: 'APEX',
    name: 'Apex Auto Group',
    stockType: 'Cyclical',
    rangeMin: 12,
    rangeMax: 45,
    monthlyDividend: 0,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 12,
        minPrice: 12,
        maxPrice: 13,
        story:
          'Dealer inventory pileups hammered shares to multi-year lows. Deep value rebound setup if credit conditions loosen.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 14,
        minPrice: 13,
        maxPrice: 18,
        story:
          'High interest rates slowed vehicle sales, pushing shares near their floor. Big rebound potential if rates ease.',
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 28,
        minPrice: 24,
        maxPrice: 33,
        story:
          'Sales have stabilized and supply chains are normal. Trading fairly inside its historical middle.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 42,
        minPrice: 38,
        maxPrice: 43,
        story:
          'Strong earnings and surging demand pushed this near peak value. Consider taking profits before the cycle turns.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 45,
        minPrice: 43,
        maxPrice: 45,
        story:
          'Record EV fleet orders sent shares straight to the ceiling. Selling existing shares locks in a massive cyclical win.',
      },
    },
  },
  CRFT: {
    ticker: 'CRFT',
    name: 'Craft & Loom Co.',
    stockType: 'Consumer',
    rangeMin: 25,
    rangeMax: 40,
    monthlyDividend: 0.9,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 25,
        minPrice: 25,
        maxPrice: 26,
        story:
          'A missed guidance headline dumped shares onto the bargain floor, pushing the $0.90/mo dividend yield to a rare high.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 26,
        minPrice: 25,
        maxPrice: 28,
        story:
          'A temporary shipping delay spooked short-term traders. Core retail sales remain strong for patient dividend buyers.',
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 31,
        minPrice: 30,
        maxPrice: 34,
        story:
          'Trading right in the middle of its normal range after a predictable quarter. Reliable dividend keeps cash flowing.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 39,
        minPrice: 36,
        maxPrice: 39,
        story:
          'Record brand hype lifted the stock near its highs. Solid cash-out opportunity if you bought low.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 40,
        minPrice: 39,
        maxPrice: 40,
        story:
          'Buyout chatter drove shares to the top of their historical range. Hard to beat this exit price.',
      },
    },
  },
  NEXO: {
    ticker: 'NEXO',
    name: 'Nexo Cloud AI',
    stockType: 'High-Volatility Tech',
    rangeMin: 8,
    rangeMax: 60,
    monthlyDividend: 0,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 8,
        minPrice: 8,
        maxPrice: 9,
        story:
          'Risk-off liquidation crushed NEXO to its absolute floor. Speculative, but a return to average means 4×–5× upside.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 10,
        minPrice: 9,
        maxPrice: 16,
        story:
          'A broad tech selloff hammered growth stocks this turn. High risk, but massive upside if sentiment flips.',
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 42,
        minPrice: 32,
        maxPrice: 46,
        story:
          'Hype around its new automation rollout keeps the price elevated with no dividend. Pure momentum play.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 58,
        minPrice: 52,
        maxPrice: 58,
        story:
          'Trading at peak euphoria after back-to-back upgrades. Very vulnerable to a sudden drop.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 60,
        minPrice: 58,
        maxPrice: 60,
        story:
          'Viral AI keynote sparked a vertical melt-up to $60. Take profits before gravity returns.',
      },
    },
  },
  BRCK: {
    ticker: 'BRCK',
    name: 'Brickline REIT',
    stockType: 'Real Estate Fund',
    rangeMin: 10,
    rangeMax: 22,
    monthlyDividend: 0.45,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 10,
        minPrice: 10,
        maxPrice: 11,
        story:
          'Rate-hike jitters knocked this REIT to its $10 floor, supercharging your monthly dividend yield per dollar.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 11,
        minPrice: 10,
        maxPrice: 12,
        story:
          'Fears over commercial vacancies dragged this fund near rock bottom. Occupancy is holding steady, boosting your yield.',
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 16,
        minPrice: 14,
        maxPrice: 18,
        story:
          'Rent collections are tracking right on target. Fair price for extra passive income without property upkeep.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 21,
        minPrice: 19,
        maxPrice: 21,
        story:
          'Low vacancies and falling rates drove investors into real estate funds. Strong moment to lock in gains.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 22,
        minPrice: 21,
        maxPrice: 22,
        story:
          'Institutional buyers bid real estate funds to ceiling prices. Cash out for a double if you bought the dip.',
      },
    },
  },
  MEDX: {
    ticker: 'MEDX',
    name: 'MedCore Diagnostics',
    stockType: 'Healthcare',
    rangeMin: 16,
    rangeMax: 38,
    monthlyDividend: 0.5,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 16,
        minPrice: 16,
        maxPrice: 18,
        story:
          'A delayed lab approval triggered a sharp selloff. Core hospital contracts still cover the $0.50/mo dividend.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 19,
        minPrice: 18,
        maxPrice: 22,
        story:
          'Healthcare sector rotation pulled MEDX into value territory. Defensive cash flow with rebound potential.',
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 27,
        minPrice: 25,
        maxPrice: 30,
        story:
          'Steady clinic testing volume keeps MEDX cruising near its fair-value midpoint.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 35,
        minPrice: 33,
        maxPrice: 36,
        story:
          'New rapid-test rollout lifted margins and pushed shares near peak valuation.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 38,
        minPrice: 36,
        maxPrice: 38,
        story:
          'FDA fast-track headlines sent shares soaring to the top of their range. Great time to harvest gains.',
      },
    },
  },
  GOLD: {
    ticker: 'GOLD',
    name: 'SafeHaven Bullion ETF',
    stockType: 'Commodities',
    rangeMin: 20,
    rangeMax: 44,
    monthlyDividend: 0,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 20,
        minPrice: 20,
        maxPrice: 22,
        story:
          'Strong risk appetite pulled capital out of precious metals down to floor support. Classic contrarian entry.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 24,
        minPrice: 22,
        maxPrice: 26,
        story:
          'Quiet inflation readings cooled demand for gold, creating an attractive swing-trade entry.',
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 32,
        minPrice: 29,
        maxPrice: 35,
        story:
          'Central-bank buying holds bullion steady right in the middle of its multi-year channel.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 40,
        minPrice: 38,
        maxPrice: 42,
        story:
          'Macro jitters sent safe-haven flows pouring into GOLD. Smart spot to take profits.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 44,
        minPrice: 42,
        maxPrice: 44,
        story:
          'Inflation fears sparked a breakout rally to $44. Selling existing shares locks in a big windfall.',
      },
    },
  },
  FRGT: {
    ticker: 'FRGT',
    name: 'FreightLink Logistics',
    stockType: 'Industrial',
    rangeMin: 14,
    rangeMax: 34,
    monthlyDividend: 0.55,
    variants: {
      crash: {
        variant: 'crash',
        label: 'Flash Crash',
        anchorPrice: 14,
        minPrice: 14,
        maxPrice: 15,
        story:
          'Port congestion fears knocked freight shares to rock bottom despite contracted rail volume.',
      },
      bargain: {
        variant: 'bargain',
        label: 'Bargain / Dip',
        anchorPrice: 17,
        minPrice: 15,
        maxPrice: 19,
        story:
          'Higher fuel costs temporarily squeezed margins, offering discounted entry plus $0.55/mo dividends.',
      },
      regular: {
        variant: 'regular',
        label: 'Regular Price',
        anchorPrice: 24,
        minPrice: 21,
        maxPrice: 27,
        story:
          'Shipping volumes are steady nationwide. Solid middle-of-the-range dividend producer.',
      },
      high: {
        variant: 'high',
        label: 'High Price',
        anchorPrice: 31,
        minPrice: 29,
        maxPrice: 32,
        story:
          'Peak holiday shipping rates boosted profits near the top of the channel.',
      },
      euphoria: {
        variant: 'euphoria',
        label: 'Peak Surge',
        anchorPrice: 34,
        minPrice: 32,
        maxPrice: 34,
        story:
          'Record e-commerce freight demand drove FRGT to its ceiling. Prime exit for early buyers.',
      },
    },
  },
};

export const STOCK_TICKERS: StockTicker[] = [
  'VLTG',
  'APEX',
  'CRFT',
  'NEXO',
  'BRCK',
  'MEDX',
  'GOLD',
  'FRGT',
];

export function generateStockDealCard(
  ticker: StockTicker,
  forcedVariant?: StockPriceVariant
): StockDealCard {
  const def = STOCK_DEFINITIONS[ticker];
  const roll = Math.random();
  // Shifted +15% toward lowest/bargain price tiers (38% -> 53%):
  // crash 19% | bargain 34% | regular 20% | high 16% | euphoria 11% = 100%
  const variant: StockPriceVariant =
    forcedVariant ??
    (roll < 0.19
      ? 'crash'
      : roll < 0.53
        ? 'bargain'
        : roll < 0.73
          ? 'regular'
          : roll < 0.89
            ? 'high'
            : 'euphoria');
  const cfg = def.variants[variant];

  const useAnchor = Math.random() < 0.45;
  const rawPrice = useAnchor
    ? cfg.anchorPrice
    : cfg.minPrice + Math.floor(Math.random() * (cfg.maxPrice - cfg.minPrice + 1));
  const currentPrice = Math.max(def.rangeMin, Math.min(def.rangeMax, rawPrice));

  return {
    kind: 'stock',
    id: `stock-${ticker.toLowerCase()}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`,
    tier: 'small',
    ticker: def.ticker,
    name: def.name,
    stockType: def.stockType,
    rangeMin: def.rangeMin,
    rangeMax: def.rangeMax,
    currentPrice,
    monthlyDividend: def.monthlyDividend,
    variant,
    variantLabel: cfg.label,
    priceStory: cfg.story,
  };
}

/** 28 Small Business / Micro-Asset Deals (<$6,000 — 14 original + 14 new) */
export const SMALL_BUSINESS_DEALS: StandardDealCard[] = [
  {
    kind: 'standard',
    id: 'sd-2',
    tier: 'small',
    title: 'Mobile Tool & Diagnostic Side Gig',
    category: 'Side Business',
    description:
      'Portable OBD scanner and specialty wrench kit serving local drivers on weekends.',
    cost: 2400,
    downPayment: 2400,
    debt: 0,
    monthlyCashFlow: 240,
  },
  {
    kind: 'standard',
    id: 'sd-3',
    tier: 'small',
    title: 'Used Vending Route (2 Machines)',
    category: 'Cash Business',
    description:
      'Two stocked snack-and-drink machines placed in busy breakrooms with steady foot traffic.',
    cost: 4500,
    downPayment: 4500,
    debt: 0,
    monthlyCashFlow: 360,
  },
  {
    kind: 'standard',
    id: 'sd-5',
    tier: 'small',
    title: 'Pop-Up Booth & Inventory Lot',
    category: 'Retail',
    description:
      'Turnkey market canopy, display racks, and fast-moving seasonal goods for weekend fairs.',
    cost: 3200,
    downPayment: 3200,
    debt: 0,
    monthlyCashFlow: 290,
  },
  {
    kind: 'standard',
    id: 'sd-6',
    tier: 'small',
    title: 'Small Private Note / Lending Share',
    category: 'Private Credit',
    description:
      'Fixed-rate promissory share backed by local small-business working capital repayments.',
    cost: 5000,
    downPayment: 5000,
    debt: 0,
    monthlyCashFlow: 420,
  },
  {
    kind: 'standard',
    id: 'sd-8',
    tier: 'small',
    title: 'Storage Locker Flip & Sub-Lease',
    category: 'Real Assets',
    description:
      'Discounted storage bay inventory paired with a recurring contractor gear sub-lease.',
    cost: 3800,
    downPayment: 3800,
    debt: 0,
    monthlyCashFlow: 310,
  },
  {
    kind: 'standard',
    id: 'sd-9',
    tier: 'small',
    title: 'Car Wash / Detailing Trailer Rig',
    category: 'Mobile Business',
    description:
      'Tow-behind water tank and commercial steamer rig booked by nearby office-park commuters.',
    cost: 5500,
    downPayment: 2500,
    debt: 3000,
    monthlyCashFlow: 340,
  },
  {
    kind: 'standard',
    id: 'sd-10',
    tier: 'small',
    title: 'Micro-SaaS / Digital Template Pack',
    category: 'Digital Asset',
    description:
      'Automated niche spreadsheet and workflow bundle generating hands-off online downloads.',
    cost: 900,
    downPayment: 900,
    debt: 0,
    monthlyCashFlow: 75,
  },
  {
    kind: 'standard',
    id: 'sd-11',
    tier: 'small',
    title: 'ATM Placement Route (2 Units)',
    category: 'Cash Business',
    description:
      'Two surcharge-earning cash machines installed inside a neighborhood barbershop and deli.',
    cost: 4200,
    downPayment: 4200,
    debt: 0,
    monthlyCashFlow: 350,
  },
  {
    kind: 'standard',
    id: 'sd-12',
    tier: 'small',
    title: 'Coin-Op Dryer & Changer Bundle',
    category: 'Cash Business',
    description:
      'Refurbished commercial dryers placed in a mid-rise apartment laundry room on revenue share.',
    cost: 5200,
    downPayment: 2200,
    debt: 3000,
    monthlyCashFlow: 380,
  },
  {
    kind: 'standard',
    id: 'sd-13',
    tier: 'small',
    title: 'Weekend Event Photo Booth Rig',
    category: 'Side Business',
    description:
      'LED ring-light booth and instant printer booked for weddings, graduations, and mixers.',
    cost: 2800,
    downPayment: 2800,
    debt: 0,
    monthlyCashFlow: 260,
  },
  {
    kind: 'standard',
    id: 'sd-14',
    tier: 'small',
    title: 'Niche E-Commerce Storefront',
    category: 'Digital Asset',
    description:
      'Established hobby-accessories shop with repeat search traffic and dropship fulfillment.',
    cost: 3600,
    downPayment: 3600,
    debt: 0,
    monthlyCashFlow: 320,
  },
  {
    kind: 'standard',
    id: 'sd-15',
    tier: 'small',
    title: 'Commuter Parking Sub-Lease (4 Spots)',
    category: 'Real Assets',
    description:
      'Four reserved downtown spaces leased monthly to nearby transit commuters.',
    cost: 1800,
    downPayment: 1800,
    debt: 0,
    monthlyCashFlow: 175,
  },
  {
    kind: 'standard',
    id: 'sd-16',
    tier: 'small',
    title: 'Peer-to-Peer Equipment Note',
    category: 'Private Credit',
    description:
      'Short-term equipment financing note paying monthly principal-plus-interest distributions.',
    cost: 4800,
    downPayment: 4800,
    debt: 0,
    monthlyCashFlow: 410,
  },
  {
    kind: 'standard',
    id: 'sd-17',
    tier: 'small',
    title: 'Solar Micro-Farm Co-Op Share',
    category: 'Clean Energy',
    description:
      'Community solar subscription share paying steady monthly utility-credit dividends.',
    cost: 2600,
    downPayment: 2600,
    debt: 0,
    monthlyCashFlow: 215,
  },
  // 14 New Small Deal Business & Micro-Asset Opportunities
  {
    kind: 'standard',
    id: 'sd-18',
    tier: 'small',
    title: 'Local Pressure-Washing Setup',
    category: 'Side Business',
    description:
      'Commercial surface cleaner and 4,000-PSI washer booked for driveways, decks, and patios.',
    cost: 2200,
    downPayment: 2200,
    debt: 0,
    monthlyCashFlow: 215,
  },
  {
    kind: 'standard',
    id: 'sd-19',
    tier: 'small',
    title: 'Sneaker & Apparel Resell Inventory Lot',
    category: 'Retail',
    description:
      'Curated deadstock streetwear and limited-edition footwear lot flipped across online marketplaces.',
    cost: 3400,
    downPayment: 3400,
    debt: 0,
    monthlyCashFlow: 305,
  },
  {
    kind: 'standard',
    id: 'sd-20',
    tier: 'small',
    title: '3D-Print Custom Parts Shop',
    category: 'Side Business',
    description:
      'Three-printer desktop farm producing made-to-order brackets, cosplay props, and niche hardware.',
    cost: 2900,
    downPayment: 2900,
    debt: 0,
    monthlyCashFlow: 265,
  },
  {
    kind: 'standard',
    id: 'sd-21',
    tier: 'small',
    title: 'Weekend Coffee Cart Pop-Up',
    category: 'Mobile Business',
    description:
      'Compact espresso bar and cold-brew tap stationed at farmers markets and local sports fields.',
    cost: 4600,
    downPayment: 2600,
    debt: 2000,
    monthlyCashFlow: 365,
  },
  {
    kind: 'standard',
    id: 'sd-22',
    tier: 'small',
    title: 'Mobile Car Detailing Kit',
    category: 'Mobile Business',
    description:
      'Portable extractor, foam cannon, and ceramic-coat starter kit for driveway interior refreshes.',
    cost: 1600,
    downPayment: 1600,
    debt: 0,
    monthlyCashFlow: 155,
  },
  {
    kind: 'standard',
    id: 'sd-23',
    tier: 'small',
    title: 'Vending Machine Route Starter',
    category: 'Cash Business',
    description:
      'Compact card-reader combo machine placed in a busy local clinic lobby with low restock overhead.',
    cost: 3900,
    downPayment: 2400,
    debt: 1500,
    monthlyCashFlow: 310,
  },
  {
    kind: 'standard',
    id: 'sd-24',
    tier: 'small',
    title: 'Neighborhood Lawn & Leaf Crew Gear',
    category: 'Side Business',
    description:
      'Commercial mower, trimmer, and backpack blower bundle servicing 12 recurring suburban yards.',
    cost: 3100,
    downPayment: 3100,
    debt: 0,
    monthlyCashFlow: 280,
  },
  {
    kind: 'standard',
    id: 'sd-25',
    tier: 'small',
    title: 'Pet Sitting & Dog Walking Client Book',
    category: 'Side Business',
    description:
      'Established neighborhood client list of recurring weekday dog walks and holiday drop-ins.',
    cost: 1400,
    downPayment: 1400,
    debt: 0,
    monthlyCashFlow: 140,
  },
  {
    kind: 'standard',
    id: 'sd-26',
    tier: 'small',
    title: 'Party Tent & Folding Chair Rental Kit',
    category: 'Real Assets',
    description:
      'Two event canopies, 60 chairs, and banquet tables rented out for backyard celebrations.',
    cost: 4400,
    downPayment: 2400,
    debt: 2000,
    monthlyCashFlow: 350,
  },
  {
    kind: 'standard',
    id: 'sd-27',
    tier: 'small',
    title: 'Drone Real-Estate Photography Rig',
    category: 'Side Business',
    description:
      'Stabilized 4K camera drone package hired by local realtors for aerial property listings.',
    cost: 2500,
    downPayment: 2500,
    debt: 0,
    monthlyCashFlow: 230,
  },
  {
    kind: 'standard',
    id: 'sd-28',
    tier: 'small',
    title: 'Local Print-on-Demand Merch Brand',
    category: 'Digital Asset',
    description:
      'Hometown pride tee and mug storefront fulfilled automatically with zero warehouse rent.',
    cost: 1200,
    downPayment: 1200,
    debt: 0,
    monthlyCashFlow: 115,
  },
  {
    kind: 'standard',
    id: 'sd-29',
    tier: 'small',
    title: 'Arcade Claw Machine Pair (Mall Lease)',
    category: 'Cash Business',
    description:
      'Two plush-prize claw machines with tap-to-pay readers outside a high-traffic movie theater.',
    cost: 5400,
    downPayment: 2900,
    debt: 2500,
    monthlyCashFlow: 415,
  },
  {
    kind: 'standard',
    id: 'sd-30',
    tier: 'small',
    title: 'Smart Lockbox & Airbnb Co-Host Kit',
    category: 'Side Business',
    description:
      'Keyless entry hardware and turnover management setup earning a monthly co-hosting fee.',
    cost: 1900,
    downPayment: 1900,
    debt: 0,
    monthlyCashFlow: 190,
  },
  {
    kind: 'standard',
    id: 'sd-31',
    tier: 'small',
    title: 'Craft Cold-Pressed Juice Stand',
    category: 'Retail',
    description:
      'Commercial hydraulic juicer and chilled grab-and-go display stocked at a weekend gym pop-up.',
    cost: 3500,
    downPayment: 3500,
    debt: 0,
    monthlyCashFlow: 315,
  },
];

/**
 * Full Small Deal deck: 28 small business/asset deals + 16 recurring stock cards
 * (2 slots per ticker across all 8 tickers so buy-low / sell-high recurs frequently).
 */
export function buildSmallDealDeck(): SmallDeckEntry[] {
  const businessEntries: SmallDeckEntry[] = SMALL_BUSINESS_DEALS.map((card) => ({
    entryType: 'standard',
    card,
  }));
  const stockEntries: SmallDeckEntry[] = STOCK_TICKERS.flatMap((ticker) => [
    { entryType: 'stock', ticker },
    { entryType: 'stock', ticker },
  ]);
  return [...businessEntries, ...stockEntries];
}

/** 40 Big Deals ($6,000+ — 20 original + 20 new scalable businesses & franchises) */
export const BIG_DEALS: StandardDealCard[] = [
  {
    kind: 'standard',
    id: 'bd-1',
    tier: 'big',
    title: 'Single-Family Rental (Fixer)',
    category: 'Real Estate',
    description:
      'Cosmetic-rehab 3-bedroom starter home leased to a long-term family near good schools.',
    cost: 85000,
    downPayment: 8500,
    debt: 76500,
    monthlyCashFlow: 650,
  },
  {
    kind: 'standard',
    id: 'bd-2',
    tier: 'big',
    title: 'Duplex Starter Building',
    category: 'Real Estate',
    description:
      'Side-by-side two-unit residential property with separate utilities and stable occupancy.',
    cost: 140000,
    downPayment: 14000,
    debt: 126000,
    monthlyCashFlow: 1150,
  },
  {
    kind: 'standard',
    id: 'bd-3',
    tier: 'big',
    title: 'Local Service Bay / Shop Leasehold',
    category: 'Business',
    description:
      'Two-lift neighborhood repair bay with an active customer database and lead technician.',
    cost: 28000,
    downPayment: 10000,
    debt: 18000,
    monthlyCashFlow: 1400,
  },
  {
    kind: 'standard',
    id: 'bd-4',
    tier: 'big',
    title: 'Fourplex Cash-Flow Property',
    category: 'Multi-Family',
    description:
      'Four-unit brick apartment building producing diversified monthly rents across four leases.',
    cost: 240000,
    downPayment: 24000,
    debt: 216000,
    monthlyCashFlow: 2100,
  },
  {
    kind: 'standard',
    id: 'bd-5',
    tier: 'big',
    title: 'Self-Storage Pod Expansion',
    category: 'Commercial',
    description:
      'Twelve weatherproof drive-up storage pods installed on a fenced suburban lot.',
    cost: 45000,
    downPayment: 12000,
    debt: 33000,
    monthlyCashFlow: 1350,
  },
  {
    kind: 'standard',
    id: 'bd-6',
    tier: 'big',
    title: 'Boutique / Retail Second Location',
    category: 'Business',
    description:
      'Walk-in gift and lifestyle storefront on a lively main street staffed by part-time clerks.',
    cost: 35000,
    downPayment: 11000,
    debt: 24000,
    monthlyCashFlow: 1550,
  },
  {
    kind: 'standard',
    id: 'bd-7',
    tier: 'big',
    title: 'Small Commercial Strip Unit',
    category: 'Commercial',
    description:
      'Triple-net retail suite leased to a thriving dental clinic and neighborhood bakery.',
    cost: 180000,
    downPayment: 27000,
    debt: 153000,
    monthlyCashFlow: 1850,
  },
  {
    kind: 'standard',
    id: 'bd-8',
    tier: 'big',
    title: 'Mobile Fleet / Shuttle Contract',
    category: 'Operations',
    description:
      'Two passenger vans running contracted airport and corporate campus commuter loops.',
    cost: 52000,
    downPayment: 13000,
    debt: 39000,
    monthlyCashFlow: 1650,
  },
  {
    kind: 'standard',
    id: 'bd-9',
    tier: 'big',
    title: 'Turnkey Townhome Rental',
    category: 'Real Estate',
    description:
      'Newly renovated HOA townhome already leased on a two-year corporate relocation contract.',
    cost: 110000,
    downPayment: 11000,
    debt: 99000,
    monthlyCashFlow: 820,
  },
  {
    kind: 'standard',
    id: 'bd-10',
    tier: 'big',
    title: 'Regional Franchise Territory',
    category: 'Franchise',
    description:
      'Exclusive multi-zip franchise license collecting recurring royalties from local outlets.',
    cost: 95000,
    downPayment: 20000,
    debt: 75000,
    monthlyCashFlow: 2400,
  },
  {
    kind: 'standard',
    id: 'bd-11',
    tier: 'big',
    title: 'Triplex Value-Add Renovation',
    category: 'Multi-Family',
    description:
      'Three-unit corner property upgraded with modern kitchens to capture higher market rents.',
    cost: 175000,
    downPayment: 17500,
    debt: 157500,
    monthlyCashFlow: 1450,
  },
  {
    kind: 'standard',
    id: 'bd-12',
    tier: 'big',
    title: 'Neighborhood Laundromat Acquisition',
    category: 'Cash Business',
    description:
      'Twenty-four high-efficiency washers and dryers serving a dense apartment corridor.',
    cost: 68000,
    downPayment: 15000,
    debt: 53000,
    monthlyCashFlow: 1750,
  },
  {
    kind: 'standard',
    id: 'bd-13',
    tier: 'big',
    title: 'Express Car Wash Tunnel Share',
    category: 'Commercial',
    description:
      'Subscription-driven express wash tunnel with recurring monthly membership clubs.',
    cost: 125000,
    downPayment: 22000,
    debt: 103000,
    monthlyCashFlow: 2250,
  },
  {
    kind: 'standard',
    id: 'bd-14',
    tier: 'big',
    title: 'Mixed-Use Corner Retail + 2 Flats',
    category: 'Mixed-Use',
    description:
      'Ground-floor cafe storefront with two leased apartments upstairs in a walkable district.',
    cost: 210000,
    downPayment: 25000,
    debt: 185000,
    monthlyCashFlow: 1950,
  },
  {
    kind: 'standard',
    id: 'bd-15',
    tier: 'big',
    title: 'HVAC & Plumbing Service Route',
    category: 'Business',
    description:
      'Established residential maintenance-plan book with two licensed service technicians.',
    cost: 48000,
    downPayment: 14000,
    debt: 34000,
    monthlyCashFlow: 1600,
  },
  {
    kind: 'standard',
    id: 'bd-16',
    tier: 'big',
    title: 'Boutique Short-Term Cabin Rental',
    category: 'Hospitality',
    description:
      'Furnished A-frame getaway near hiking trails managed by a local hospitality host.',
    cost: 130000,
    downPayment: 16000,
    debt: 114000,
    monthlyCashFlow: 1300,
  },
  {
    kind: 'standard',
    id: 'bd-17',
    tier: 'big',
    title: 'Small Warehouse Flex-Space Bay',
    category: 'Industrial',
    description:
      'Roll-up-door flex bay leased to an e-commerce fulfillment brand on a 3-year term.',
    cost: 195000,
    downPayment: 24000,
    debt: 171000,
    monthlyCashFlow: 1900,
  },
  {
    kind: 'standard',
    id: 'bd-18',
    tier: 'big',
    title: 'Mobile Coffee & Pastry Fleet (2 Vans)',
    category: 'Operations',
    description:
      'Two outfitted barista vans rotating through office parks and weekend festivals.',
    cost: 38000,
    downPayment: 9500,
    debt: 28500,
    monthlyCashFlow: 1250,
  },
  {
    kind: 'standard',
    id: 'bd-19',
    tier: 'big',
    title: '4-Unit Value-Add Apartment',
    category: 'Multi-Family',
    description:
      'Well-located four-unit building with below-market rents and strong upside on renewals.',
    cost: 320000,
    downPayment: 48000,
    debt: 272000,
    monthlyCashFlow: 1450,
  },
  {
    kind: 'standard',
    id: 'bd-20',
    tier: 'big',
    title: 'Automated Self-Serve Dog Wash Chain',
    category: 'Franchise',
    description:
      'Three card-operated pet-wash kiosks placed outside suburban grocery plazas.',
    cost: 42000,
    downPayment: 10500,
    debt: 31500,
    monthlyCashFlow: 1380,
  },
  // 20 New Scalable Big Deal Business & Franchise Opportunities
  {
    kind: 'standard',
    id: 'bd-21',
    tier: 'big',
    title: 'Self-Storage Mini-Facility',
    category: 'Commercial',
    description:
      'Thirty-unit keypad-gated mini-storage lot with automated billing and near-zero staffing.',
    cost: 165000,
    downPayment: 25000,
    debt: 140000,
    monthlyCashFlow: 1850,
  },
  {
    kind: 'standard',
    id: 'bd-22',
    tier: 'big',
    title: 'Independent Tire & Lube Shop',
    category: 'Business',
    description:
      'Three-bay quick-lube and tire shop on a commuter highway with repeat fleet accounts.',
    cost: 72000,
    downPayment: 16000,
    debt: 56000,
    monthlyCashFlow: 1800,
  },
  {
    kind: 'standard',
    id: 'bd-23',
    tier: 'big',
    title: 'Specialty Cold-Brew Kiosk',
    category: 'Business',
    description:
      'High-margin drive-thru nitro coffee and matcha kiosk next to a busy hospital campus.',
    cost: 24000,
    downPayment: 8000,
    debt: 16000,
    monthlyCashFlow: 1150,
  },
  {
    kind: 'standard',
    id: 'bd-24',
    tier: 'big',
    title: 'Automated Car Wash Bay',
    category: 'Commercial',
    description:
      'Touchless in-bay automatic wash running 24/7 with mobile-app pass renewals.',
    cost: 92000,
    downPayment: 18000,
    debt: 74000,
    monthlyCashFlow: 1950,
  },
  {
    kind: 'standard',
    id: 'bd-25',
    tier: 'big',
    title: 'Commercial Cleaning Contract Route',
    category: 'Operations',
    description:
      'Recurring after-hours janitorial contracts for eight medical offices staffed by a night crew.',
    cost: 32000,
    downPayment: 9000,
    debt: 23000,
    monthlyCashFlow: 1320,
  },
  {
    kind: 'standard',
    id: 'bd-26',
    tier: 'big',
    title: '24-Hour Coin & App Laundromat',
    category: 'Cash Business',
    description:
      'Modern unattended laundromat upgraded with mobile pay and wash-and-fold pickup lockers.',
    cost: 84000,
    downPayment: 17000,
    debt: 67000,
    monthlyCashFlow: 1900,
  },
  {
    kind: 'standard',
    id: 'bd-27',
    tier: 'big',
    title: 'Neighborhood Fitness & Recovery Studio',
    category: 'Franchise',
    description:
      'Key-fob 24/7 boutique gym with sauna and cold-plunge memberships on monthly autopay.',
    cost: 78000,
    downPayment: 18000,
    debt: 60000,
    monthlyCashFlow: 1750,
  },
  {
    kind: 'standard',
    id: 'bd-28',
    tier: 'big',
    title: 'Fast-Casual Bowl & Wrap Franchise',
    category: 'Franchise',
    description:
      'Streamlined lunch-rush franchise counter with a trained shift manager and strong delivery volume.',
    cost: 115000,
    downPayment: 23000,
    debt: 92000,
    monthlyCashFlow: 2350,
  },
  {
    kind: 'standard',
    id: 'bd-29',
    tier: 'big',
    title: 'Local Ice & Water Vending Kiosk',
    category: 'Cash Business',
    description:
      'Freestanding drive-up ice and filtered-water hut earning steady cash near a boat launch.',
    cost: 29000,
    downPayment: 9500,
    debt: 19500,
    monthlyCashFlow: 1200,
  },
  {
    kind: 'standard',
    id: 'bd-30',
    tier: 'big',
    title: 'Last-Mile Parcel Delivery Route',
    category: 'Operations',
    description:
      'Protected suburban delivery territory with two branded step-vans and daily dispatch volume.',
    cost: 64000,
    downPayment: 15000,
    debt: 49000,
    monthlyCashFlow: 1700,
  },
  {
    kind: 'standard',
    id: 'bd-31',
    tier: 'big',
    title: 'Pet Boarding & Grooming Boutique',
    category: 'Business',
    description:
      'Upscale daycare and grooming salon booked weeks ahead by loyal neighborhood pet owners.',
    cost: 58000,
    downPayment: 14500,
    debt: 43500,
    monthlyCashFlow: 1620,
  },
  {
    kind: 'standard',
    id: 'bd-32',
    tier: 'big',
    title: 'Commercial Landscaping & Snow Fleet',
    category: 'Operations',
    description:
      'Year-round HOA groundskeeping and winter plowing contracts with two crew trucks.',
    cost: 54000,
    downPayment: 13500,
    debt: 40500,
    monthlyCashFlow: 1580,
  },
  {
    kind: 'standard',
    id: 'bd-33',
    tier: 'big',
    title: 'Solar Panel Cleaning & O&M Route',
    category: 'Clean Energy',
    description:
      'Scheduled rooftop and commercial solar-array maintenance contracts across the metro area.',
    cost: 36000,
    downPayment: 10500,
    debt: 25500,
    monthlyCashFlow: 1380,
  },
  {
    kind: 'standard',
    id: 'bd-34',
    tier: 'big',
    title: 'Dumpster & Roll-Off Container Fleet',
    category: 'Operations',
    description:
      'Hook-lift truck and ten steel roll-off bins rented continuously to roofers and remodelers.',
    cost: 88000,
    downPayment: 19000,
    debt: 69000,
    monthlyCashFlow: 2050,
  },
  {
    kind: 'standard',
    id: 'bd-35',
    tier: 'big',
    title: 'Suburban Mail, Pack & Print Franchise',
    category: 'Franchise',
    description:
      'Neighborhood shipping counter with 300 recurring private-mailbox rentals and notary services.',
    cost: 62000,
    downPayment: 15500,
    debt: 46500,
    monthlyCashFlow: 1680,
  },
  {
    kind: 'standard',
    id: 'bd-36',
    tier: 'big',
    title: 'Artisan Bakery & Wholesale Cafe',
    category: 'Business',
    description:
      'Neighborhood sourdough cafe supplying daily pastry trays to six nearby coffee shops.',
    cost: 46000,
    downPayment: 12000,
    debt: 34000,
    monthlyCashFlow: 1480,
  },
  {
    kind: 'standard',
    id: 'bd-37',
    tier: 'big',
    title: 'Indoor Pickleball & Lounge Courts',
    category: 'Commercial',
    description:
      'Four climate-controlled courts generating league fees, hourly bookings, and pro-shop sales.',
    cost: 148000,
    downPayment: 28000,
    debt: 120000,
    monthlyCashFlow: 2450,
  },
  {
    kind: 'standard',
    id: 'bd-38',
    tier: 'big',
    title: 'EV Fast-Charging Plaza Station',
    category: 'Clean Energy',
    description:
      'Four DC fast-charging stalls beside an interstate retail plaza earning per-kWh session fees.',
    cost: 108000,
    downPayment: 22000,
    debt: 86000,
    monthlyCashFlow: 2150,
  },
  {
    kind: 'standard',
    id: 'bd-39',
    tier: 'big',
    title: 'Mobile Glass & Windshield Repair Van',
    category: 'Business',
    description:
      'Outfitted auto-glass van fulfilling direct insurance-claim replacements across the county.',
    cost: 26000,
    downPayment: 8500,
    debt: 17500,
    monthlyCashFlow: 1180,
  },
  {
    kind: 'standard',
    id: 'bd-40',
    tier: 'big',
    title: 'Boutique Senior Home-Care Agency',
    category: 'Franchise',
    description:
      'Licensed non-medical home-care territory with steady private-pay weekly care schedules.',
    cost: 98000,
    downPayment: 21000,
    debt: 77000,
    monthlyCashFlow: 2280,
  },
];

/** 16 Life & Market Events (Doubled from 8!) */
export const LIFE_MARKET_EVENTS: EventCard[] = [
  {
    id: 'ev-1',
    title: 'Unexpected Major Repair / Medical Bill',
    tag: 'Life Event',
    description:
      'Pay $1,200 cash now, OR add a $1,200 Credit Liability (+$150/mo expense).',
    effectType: 'repair_or_credit',
  },
  {
    id: 'ev-2',
    title: 'Tax / Insurance True-Up',
    tag: 'Life Event',
    description: 'Pay $800 cash now, OR skip your next Payday bonus.',
    effectType: 'tax_or_skip_payday',
  },
  {
    id: 'ev-3',
    title: 'Rent / Vacancy Spike',
    tag: 'Market Event',
    description:
      'All owned asset cash flow drops by $200/mo (min $0) for the next 3 turns (ignored if Cash on Hand is $2,000 or more).',
    effectType: 'vacancy_spike',
  },
  {
    id: 'ev-4',
    title: 'Interest Rate Bump',
    tag: 'Market Event',
    description:
      'Financing tightens up: the next deal you buy costs +25% more in Cash Needed.',
    effectType: 'rate_bump',
  },
  {
    id: 'ev-5',
    title: 'Hot Market Buyer Offer',
    tag: 'Market Event',
    description:
      'If you own any asset, choose one to sell for 125% of its Cost (subtract its remaining Liability; add the difference to Cash and remove its Cash Flow).',
    effectType: 'hot_market_offer',
  },
  {
    id: 'ev-6',
    title: 'Side Bonus / Tax Refund',
    tag: 'Life Event',
    description: 'Collect +$1,500 straight into Cash on Hand.',
    effectType: 'side_bonus',
  },
  {
    id: 'ev-7',
    title: 'Credit Card Promo Payoff',
    tag: 'Life Event',
    description:
      'If you have Credit Card debt, pay $2,000 cash now to permanently remove -$80/mo from expenses (or pay remaining balance if lower).',
    effectType: 'credit_card_promo',
  },
  {
    id: 'ev-8',
    title: 'Boom Quarter',
    tag: 'Market Event',
    description:
      'Your portfolio outperforms! Collect a one-time +20% bonus on your current Passive Income straight into Cash.',
    effectType: 'boom_quarter',
  },
  // 8 New Life / Market Events
  {
    id: 'ev-9',
    title: 'Vehicle Transmission Overhaul',
    tag: 'Life Event',
    description:
      'Your daily driver needs major work. Pay $1,500 cash now, OR finance a $1,500 Auto Repair Credit (+$180/mo expense).',
    effectType: 'transmission_repair',
  },
  {
    id: 'ev-10',
    title: 'Subscription & Utility Audit',
    tag: 'Life Event',
    description:
      'Pay $250 in switching/setup fees to permanently cut -$100/mo from your Living Expenses, OR skip and keep current bills.',
    effectType: 'subscription_audit',
  },
  {
    id: 'ev-11',
    title: 'Inflation Cost-of-Living Bump',
    tag: 'Life Event',
    description:
      'Groceries & utilities jump +$100/mo permanently — OR pay $1,000 upfront to lock in annual bulk discounts and keep expenses unchanged.',
    effectType: 'inflation_bump',
  },
  {
    id: 'ev-12',
    title: 'Family Bridge Note Request',
    tag: 'Life Event',
    description:
      'Help a relative bridge a business bill: invest $1,000 cash now for a private $65/mo repayment note, OR decline politely ($0).',
    effectType: 'family_note_opportunity',
  },
  {
    id: 'ev-13',
    title: 'Auto Loan Refinance Window',
    tag: 'Life Event',
    description:
      'If you still have a Car/Truck Loan, pay a $400 refi fee now to permanently reduce its monthly payment by -$90/mo.',
    effectType: 'auto_loan_refi',
  },
  {
    id: 'ev-14',
    title: 'Insurance Deductible Claim',
    tag: 'Life Event',
    description:
      'Storm damage hits your deductible: pay $900 cash now, OR skip your next Payday bonus.',
    effectType: 'insurance_deductible',
  },
  {
    id: 'ev-15',
    title: 'Cashback & Rebate Windfall',
    tag: 'Life Event',
    description:
      'Annual rebates and referral credits clear! Collect +$1,100 straight into Cash on Hand.',
    effectType: 'cashback_windfall',
  },
  {
    id: 'ev-16',
    title: 'Property & Equipment Maintenance Surge',
    tag: 'Market Event',
    description:
      'Pay $150 per owned non-stock asset (min $300, max $1,500) in cash now, OR add it to a 10%/mo Maintenance Credit Line.',
    effectType: 'maintenance_surge',
  },
  // Stock Split & Reverse Split Events
  {
    id: 'ev-17',
    title: 'Stock Split (2× Value!)',
    tag: 'Market Event',
    description:
      'A breakout earnings catalyst triggers a 2-for-1 surge! Any shares you hold of the featured stock immediately double in holding value.',
    effectType: 'stock_split',
  },
  {
    id: 'ev-18',
    title: 'Reverse Split (0.5× Value)',
    tag: 'Market Event',
    description:
      'A painful restructuring forces a reverse split. Any shares you hold of the featured stock immediately drop to half their holding value.',
    effectType: 'reverse_stock_split',
  },
  // Class Perk Trigger Events
  {
    id: 'ev-19',
    title: 'Minor Medical & Urgent Care Bill',
    tag: 'Life Event',
    description:
      'An unexpected clinic visit arrives. Pay $750 cash now, OR add a $750 Medical Credit Balance (+$95/mo expense).',
    effectType: 'urgent_care_bill',
  },
  {
    id: 'ev-20',
    title: 'Moving, Freight & Shipping Fee',
    tag: 'Life Event',
    description:
      'Unexpected freight and moving charges hit. Pay $650 cash now, OR skip your next Payday bonus.',
    effectType: 'shipping_moving_fee',
  },
];

/** Class-specific Watch-Out (Hazard) events included for the active profile */
export const CLASS_HAZARD_EVENTS: EventCard[] = [
  {
    id: 'hz-auto',
    title: 'Shop Tool & Scanner Upgrade',
    tag: 'Life Event',
    forProfileId: 'auto_tech',
    description:
      'New vehicle telemetry requires a diagnostic scanner update. Pay $850 cash now, OR finance an $850 Tool Credit (+$110/mo).',
    effectType: 'hazard_shop_scanner',
  },
  {
    id: 'hz-boutique',
    title: 'Unsold Inventory / Seasonal Markdown',
    tag: 'Market Event',
    forProfileId: 'boutique_owner',
    description:
      'Slow foot traffic leaves seasonal stock on the racks. Absorb a $750 cash markdown now, OR skip your next Payday bonus.',
    effectType: 'hazard_unsold_inventory',
  },
  {
    id: 'hz-nurse',
    title: 'License / CEU Fee & Double-Shift Strain',
    tag: 'Life Event',
    forProfileId: 'registered_nurse',
    description:
      'Mandatory license & CEU renewal ($550 cash) plus a double-shift weekend (-12 Happiness), OR take an unpaid recovery shift (skip next Payday, -4 Happiness).',
    effectType: 'hazard_nurse_ceu_shift',
  },
  {
    id: 'hz-logistics',
    title: 'Commercial Tire & DOT Inspection Fee',
    tag: 'Life Event',
    forProfileId: 'logistics_driver',
    description:
      'Your work rig needs commercial tires and a DOT inspection. Pay $800 cash now, OR finance an $800 Fleet Credit (+$100/mo).',
    effectType: 'hazard_dot_tire_fee',
  },
];

export function buildEventDeckForProfile(
  profileId?: StartingProfile['id'] | null
): EventCard[] {
  if (!profileId) return [...LIFE_MARKET_EVENTS];
  const classHazards = CLASS_HAZARD_EVENTS.filter(
    (c) => c.forProfileId === profileId
  );
  // Include 2 copies of the active profile's class hazard so players genuinely feel their class con
  return [...LIFE_MARKET_EVENTS, ...classHazards, ...classHazards];
}

/** 8 Dedicated Market Desk Scenarios */
export const MARKET_DESK_EVENTS: EventCard[] = [
  {
    id: 'mk-1',
    title: 'Premium Cash Buyer Offer (135%)',
    tag: 'Market Desk',
    description:
      'An institutional buyer wants your best deal! Sell any owned property or business asset for 135% of its Cost Basis (minus remaining debt).',
    effectType: 'market_premium_buyer',
  },
  {
    id: 'mk-2',
    title: 'Special Stock Dividend Windfall',
    tag: 'Market Desk',
    description:
      'Corporate treasuries distribute extra cash! Collect $2 per share on dividend stocks and $1 per share on growth stocks you hold.',
    effectType: 'market_special_dividend',
  },
  {
    id: 'mk-3',
    title: 'Fed Rate Cut — Financing Boom!',
    tag: 'Market Desk',
    description:
      'Lenders compete for borrowers: your next Deal purchase costs -20% less Cash Needed upfront (and cancels any active Rate Bump).',
    effectType: 'market_rate_cut',
  },
  {
    id: 'mk-4',
    title: 'Bull Market Cash-Flow Rally (+30%)',
    tag: 'Market Desk',
    description:
      'Strong economic tailwinds! Collect a one-time +30% bonus on your current Passive Income straight into Cash.',
    effectType: 'market_bull_rally',
  },
  {
    id: 'mk-5',
    title: 'Rent & Revenue Growth Adjustment',
    tag: 'Market Desk',
    description:
      'Lease renewals clear above forecast! Every owned non-stock asset permanently gains +$75/mo in monthly cash flow.',
    effectType: 'market_rent_growth',
  },
  {
    id: 'mk-6',
    title: 'Credit Crunch / Tight Lending',
    tag: 'Market Desk',
    description:
      'Lenders raise down-payment requirements by +25% on your next deal — unless you hold $3,000+ Cash on Hand to qualify for prime terms.',
    effectType: 'market_credit_crunch',
  },
  {
    id: 'mk-7',
    title: 'Stock Split (2× Value!)',
    tag: 'Market Desk',
    description:
      'Momentum sends a featured ticker soaring! Any shares you hold of this stock immediately double in holding value.',
    effectType: 'stock_split',
  },
  {
    id: 'mk-8',
    title: 'Reverse Split (0.5× Value)',
    tag: 'Market Desk',
    description:
      'A surprise reverse split cuts share value in half. Any shares you hold of this stock immediately drop to 50% holding value.',
    effectType: 'reverse_stock_split',
  },
];

/** 6 Dedicated Side Hustle Scenarios */
export const SIDE_HUSTLE_EVENTS: EventCard[] = [
  {
    id: 'sh-1',
    title: 'Weekend Overtime / Peak Rush',
    tag: 'Side Hustle',
    description:
      'You pick up a high-demand weekend rush shift. Collect +$900 straight into Cash on Hand.',
    effectType: 'hustle_overtime',
  },
  {
    id: 'sh-2',
    title: 'Pro Certification & Skill Upgrade',
    tag: 'Side Hustle',
    description:
      'Invest $1,200 cash now in a high-demand credential to permanently raise your Monthly Job/Shop Income by +$350/mo, OR pass.',
    effectType: 'hustle_skill_upgrade',
  },
  {
    id: 'sh-3',
    title: 'Short-Term Consulting Contract',
    tag: 'Side Hustle',
    description:
      'A local firm hires you for a quick advisory sprint. Collect +$1,400 straight into Cash on Hand.',
    effectType: 'hustle_consulting',
  },
  {
    id: 'sh-4',
    title: 'Raise / Shop Margin Optimization',
    tag: 'Side Hustle',
    description:
      'Your track record pays off! Permanently boost your Monthly Job/Shop Income by +$200/mo at $0 cost.',
    effectType: 'hustle_margin_boost',
  },
  {
    id: 'sh-5',
    title: 'Refurbished Gear Flip',
    tag: 'Side Hustle',
    description:
      'Spot undervalued local equipment: front $600 cash to refurbish and flip it immediately for +$1,350 (+$750 net profit!), OR pass.',
    effectType: 'hustle_gear_flip',
  },
  {
    id: 'sh-6',
    title: 'Express Courier & Side-Delivery Sprint',
    tag: 'Side Hustle',
    description:
      'Run local rush deliveries over the weekend. Collect +$700 straight into Cash on Hand (+$300 extra for Delivery & Logistics Drivers).',
    effectType: 'hustle_side_delivery',
  },
];

/** Charity Fast-Track Card */
export const CHARITY_CARD: EventCard = {
  id: 'ch-1',
  title: 'Community Give-Back & Fast Track',
  tag: 'Charity',
  description:
    'Donate 10% of your Total Monthly Income (nearest $50) to unlock Double Dice (roll 2d6 / 2–12 spaces) for your next 3 turns — speeding past Paydays and Deals twice as fast!',
  effectType: 'charity_fast_track',
};

/** 7 Lifestyle Choice Cards */
export const LIFESTYLE_CARDS: LifestyleCard[] = [
  {
    id: 'ls-1',
    title: 'Weekend Family Getaway',
    prompt: 'Take a short trip to recharge, or save the cash and stay home?',
    optionA: {
      id: 'a',
      label: 'Book Getaway',
      impactLabel: 'Pay $600 cash',
      happinessDelta: 18,
      cashDelta: -600,
    },
    optionB: {
      id: 'b',
      label: 'Stay Home',
      impactLabel: '$0 cost',
      happinessDelta: -8,
    },
  },
  {
    id: 'ls-2',
    title: 'Upgraded Living Space',
    prompt: 'Move into a brighter, roomier home or stay put to keep overhead lean?',
    optionA: {
      id: 'a',
      label: 'Upgrade Home',
      impactLabel: '+$450/mo expense',
      happinessDelta: 22,
      monthlyExpenseDelta: 450,
      expenseName: 'Upgraded Living Space',
    },
    optionB: {
      id: 'b',
      label: 'Stay Put',
      impactLabel: '$0 cost',
      happinessDelta: -6,
    },
  },
  {
    id: 'ls-3',
    title: 'Gym & Wellness Routine',
    prompt: 'Invest in a regular wellness membership that reduces Payday grind drift to -1.',
    optionA: {
      id: 'a',
      label: 'Join Gym & Wellness',
      impactLabel: '+$80/mo · Payday drift -1',
      happinessDelta: 12,
      monthlyExpenseDelta: 80,
      expenseName: 'Gym & Wellness',
      unlocksWellness: true,
    },
    optionB: {
      id: 'b',
      label: 'Skip Membership',
      impactLabel: '$0 cost',
      happinessDelta: -4,
    },
  },
  {
    id: 'ls-4',
    title: 'Daily Car Upgrade',
    prompt: 'Finance a newer, reliable ride or patch up your old car for now?',
    optionA: {
      id: 'a',
      label: 'Upgrade Daily Car',
      impactLabel: '+$12,000 debt · +$320/mo',
      happinessDelta: 15,
      liabilityAdded: {
        name: 'Daily Car Upgrade',
        balance: 12000,
        monthlyExpense: 320,
      },
    },
    optionB: {
      id: 'b',
      label: 'Repair Old Car',
      impactLabel: 'Pay $250 cash',
      happinessDelta: -5,
      cashDelta: -250,
      isAutoRepairEligible: true,
    },
  },
  {
    id: 'ls-5',
    title: 'Dining Out Cutback',
    prompt: 'Cook at home to slash monthly bills, or keep enjoying restaurants and treats?',
    optionA: {
      id: 'a',
      label: 'Cut Dining Out',
      impactLabel: '-$150/mo expense cut',
      happinessDelta: -10,
      monthlyExpenseDelta: -150,
    },
    optionB: {
      id: 'b',
      label: 'Keep Treats',
      impactLabel: '$0 change',
      happinessDelta: 4,
    },
  },
  {
    id: 'ls-6',
    title: 'Overtime Sprint',
    prompt: 'Push through extra weekend shifts for quick cash, or protect your time off?',
    optionA: {
      id: 'a',
      label: 'Work Overtime',
      impactLabel: '+$1,200 cash now',
      happinessDelta: -15,
      cashDelta: 1200,
    },
    optionB: {
      id: 'b',
      label: 'Protect Time Off',
      impactLabel: '$0 change',
      happinessDelta: 6,
    },
  },
  {
    id: 'ls-7',
    title: 'Wardrobe & Personal Shopping Refresh',
    prompt: 'Treat yourself to a fresh seasonal wardrobe and personal style upgrade, or hold off?',
    optionA: {
      id: 'a',
      label: 'Refresh Wardrobe',
      impactLabel: 'Pay $700 cash',
      happinessDelta: 16,
      cashDelta: -700,
      isBoutiqueDiscountEligible: true,
    },
    optionB: {
      id: 'b',
      label: 'Skip Shopping',
      impactLabel: '$0 cost',
      happinessDelta: -6,
    },
  },
];
