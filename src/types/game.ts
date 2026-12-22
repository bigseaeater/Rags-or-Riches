export type SpaceType =
  | 'deal'
  | 'event'
  | 'payday'
  | 'tax_audit'
  | 'market'
  | 'charity'
  | 'side_hustle'
  | 'lifestyle';

export interface BoardSpace {
  index: number;
  type: SpaceType;
  label: string;
  shortLabel: string;
  subtitle: string;
  gridRow: number; // 1-10
  gridCol: number; // 1-10
}

export type LiabilityKind =
  | 'car_loan'
  | 'credit_cards'
  | 'student_loan'
  | 'equipment_loan'
  | 'personal_loan'
  | 'bridge_loan'
  | 'credit_event'
  | 'tax_audit_plan'
  | 'financed_asset';

export interface Liability {
  id: string;
  name: string;
  kind: LiabilityKind;
  balance: number;
  monthlyExpense: number; // 0 for financed_asset (already netted in asset cash flow)
  linkedAssetId?: string;
  isStartingDebt?: boolean;
}

export interface BaseExpense {
  id: string;
  name: string;
  amount: number;
}

export interface StartingProfile {
  id: 'auto_tech' | 'boutique_owner' | 'registered_nurse' | 'logistics_driver';
  title: string;
  tagline: string;
  perkLabel: string;
  perkDetail: string;
  hazardLabel: string;
  hazardDetail: string;
  jobIncomeLabel: string;
  startingCash: number;
  monthlyJobIncome: number;
  baseExpenses: BaseExpense[];
  startingLiabilities: Omit<Liability, 'id'>[];
}

export type DealTier = 'small' | 'big';

export type StockTicker =
  | 'VLTG'
  | 'APEX'
  | 'CRFT'
  | 'NEXO'
  | 'BRCK'
  | 'MEDX'
  | 'GOLD'
  | 'FRGT';

export type StockPriceVariant =
  | 'crash'
  | 'bargain'
  | 'regular'
  | 'high'
  | 'euphoria';

export interface StockVariantConfig {
  variant: StockPriceVariant;
  label: string;
  anchorPrice: number;
  minPrice: number;
  maxPrice: number;
  story: string;
}

export interface StockDefinition {
  ticker: StockTicker;
  name: string;
  stockType: string;
  rangeMin: number;
  rangeMax: number;
  monthlyDividend: number; // per share per month
  variants: Record<StockPriceVariant, StockVariantConfig>;
}

export interface StockDealCard {
  kind: 'stock';
  id: string;
  tier: 'small';
  ticker: StockTicker;
  name: string;
  stockType: string;
  rangeMin: number;
  rangeMax: number;
  currentPrice: number;
  monthlyDividend: number;
  variant: StockPriceVariant;
  variantLabel: string;
  priceStory: string;
}

export interface StandardDealCard {
  kind?: 'standard';
  id: string;
  tier: DealTier;
  title: string;
  category: string;
  description?: string;
  cost: number;
  downPayment: number;
  debt: number;
  monthlyCashFlow: number;
}

export type DealCard = StandardDealCard | StockDealCard;

export type SmallDeckEntry =
  | { entryType: 'standard'; card: StandardDealCard }
  | { entryType: 'stock'; ticker: StockTicker };

export interface OwnedAsset {
  id: string;
  dealId: string;
  title: string;
  category: string;
  tier: DealTier;
  costBasis: number; // Player's owned cost / holding value
  monthlyCashFlow: number;
  ownershipPct: 100 | 50;
  linkedLiabilityId?: string;
  stockTicker?: StockTicker;
  stockType?: string;
  shares?: number;
  avgCostPerShare?: number;
  dividendPerShare?: number;
}

export type EventEffectType =
  // Original 8 Events
  | 'repair_or_credit'
  | 'tax_or_skip_payday'
  | 'vacancy_spike'
  | 'rate_bump'
  | 'hot_market_offer'
  | 'side_bonus'
  | 'credit_card_promo'
  | 'boom_quarter'
  // 8 Expanded Life/Market Events
  | 'transmission_repair'
  | 'subscription_audit'
  | 'inflation_bump'
  | 'family_note_opportunity'
  | 'auto_loan_refi'
  | 'insurance_deductible'
  | 'cashback_windfall'
  | 'maintenance_surge'
  // Stock Split & Reverse Split Events
  | 'stock_split'
  | 'reverse_stock_split'
  // Class Perk Trigger Events
  | 'urgent_care_bill'
  | 'shipping_moving_fee'
  // Class-Specific Hazard Events
  | 'hazard_shop_scanner'
  | 'hazard_unsold_inventory'
  | 'hazard_nurse_ceu_shift'
  | 'hazard_dot_tire_fee'
  // Dedicated Market Space Scenarios
  | 'market_premium_buyer'
  | 'market_special_dividend'
  | 'market_rate_cut'
  | 'market_bull_rally'
  | 'market_rent_growth'
  | 'market_credit_crunch'
  // Dedicated Side Hustle Space Scenarios
  | 'hustle_overtime'
  | 'hustle_skill_upgrade'
  | 'hustle_consulting'
  | 'hustle_margin_boost'
  | 'hustle_gear_flip'
  | 'hustle_side_delivery'
  // Charity Space Scenario
  | 'charity_fast_track';

export interface StockSplitSnapshot {
  ticker: StockTicker;
  stockName: string;
  multiplier: 2 | 0.5;
  beforeShares: number;
  afterShares: number;
  beforeValue: number;
  afterValue: number;
  netDelta: number;
}

export interface EventCard {
  id: string;
  title: string;
  tag: 'Life Event' | 'Market Event' | 'Market Desk' | 'Side Hustle' | 'Charity';
  description: string;
  effectType: EventEffectType;
  forProfileId?: StartingProfile['id']; // class-specific hazard card
  splitSnapshot?: StockSplitSnapshot; // populated immediately on draw for split/reverse split
}

export interface LifestyleChoiceOption {
  id: 'a' | 'b';
  label: string;
  impactLabel: string;
  happinessDelta: number;
  cashDelta?: number; // negative = pay cash, positive = gain cash
  monthlyExpenseDelta?: number; // positive = add expense, negative = cut expense
  expenseName?: string; // new base expense line or label
  liabilityAdded?: {
    name: string;
    balance: number;
    monthlyExpense: number;
  };
  unlocksWellness?: boolean;
  isBoutiqueDiscountEligible?: boolean; // Boutique Shop Owner gets 50% off cash cost
  isAutoRepairEligible?: boolean; // Automotive Tech waives cash cost ($0)
}

export interface LifestyleCard {
  id: string;
  title: string;
  prompt: string;
  optionA: LifestyleChoiceOption;
  optionB: LifestyleChoiceOption;
}

export type GameMode = 'standard' | 'millionaire';

export interface PlayerDecisionStats {
  cashDealsBought: number;
  financedDealsBought: number;
  stocksBought: number;
  bargainStocksBought: number;
  debtsPaidOff: number;
  lifestyleSpentCount: number;
  lifestyleSavedCount: number;
  taxAuditsHit: number;
  bridgeLoansTaken: number;
}

export type ActiveModal =
  | { type: 'deal'; card: StandardDealCard }
  | { type: 'stock_deal'; card: StockDealCard }
  | { type: 'event'; card: EventCard }
  | { type: 'lifestyle'; card: LifestyleCard }
  | { type: 'tax_audit'; penalty: number; cashAtLanding: number }
  | { type: 'payday_shortfall'; shortfall: number; paydaysRemaining: number }
  | { type: 'stage1_banner' }
  | { type: 'stage2_banner' }
  | { type: 'game_over'; reason: string; monthlyCashFlow: number }
  | null;

export interface ToastItem {
  id: string;
  label: string;
  detail?: string;
  tone: 'positive' | 'negative' | 'neutral' | 'gold';
}

export interface FinancialSnapshot {
  baseJobIncome: number;
  happinessJobAdjustment: number;
  jobIncome: number;
  grossPassiveIncome: number;
  vacancyPenalty: number;
  passiveIncome: number;
  totalIncome: number;
  baseExpensesTotal: number;
  debtExpensesTotal: number;
  totalExpenses: number;
  nextPayday: number;
  totalAssetsCost: number;
  totalLiabilities: number;
  netWorth: number;
  stage1Complete: boolean;
  stage2Complete: boolean;
  freedomCurrent: number;
  freedomTarget: number;
  freedomPercent: number;
}

export type DealPurchaseMode = 'full' | 'bridge_loan' | 'cash';

export interface DealTermsPreview {
  mode: DealPurchaseMode;
  totalCost: number;
  baseDownPayment: number;
  rateAdjustment: number; // positive for +25% bump, negative for -20% rate cut
  cashNeeded: number;
  cashPaidOut: number;
  financedDebtAdded: number;
  bridgeLoanAdded: number;
  bridgeLoanMonthlyExpense: number;
  netMonthlyCashFlowAdded: number;
  canAfford: boolean;
  shortfall: number;
  cashAfter: number;
  passiveAfter: number;
  expensesAfter: number;
  paydayAfter: number;
  freedomPercentAfter: number;
}

export interface GameState {
  profile: StartingProfile | null;
  gameMode: GameMode;
  jobIncomeBonus: number; // permanent raises from Side Hustle scenarios
  happiness: number; // 0..100 (starts at 65)
  wellnessActive: boolean; // Gym & Wellness cuts Payday drift from -3 to -1
  creditPoints: number; // 0..3 earned by paying off each of the 3 starting debts
  creditUnlockCelebrated: boolean; // one-time 3/3 credit unlock modal guard
  creditUnlockModalOpen: boolean; // overlays cleanly even if paying debt from drawer
  cashBusinessesBought: number; // 1+ cash business purchase unlocks Business Loans
  decisionStats: PlayerDecisionStats;
  turn: number;
  position: number; // 0..35
  cashOnHand: number;
  baseExpenses: BaseExpense[];
  assets: OwnedAsset[];
  liabilities: Liability[];
  smallDeck: SmallDeckEntry[];
  bigDeck: StandardDealCard[];
  eventDeck: EventCard[];
  marketDeck: EventCard[];
  hustleDeck: EventCard[];
  lifestyleDeck: LifestyleCard[];
  vacancyTurnsLeft: number; // drops total passive income by $200/mo (min $0)
  rateBumpActive: boolean; // next deal bought costs +25% Cash Needed
  rateDiscountActive: boolean; // next deal bought gets -20% off Cash Needed
  doubleDiceTurnsLeft: number; // Charity perk: roll 2 dice (2-12)
  skipNextPaydays: number;
  stage1Unlocked: boolean;
  stage2Unlocked: boolean;
  lastDiceRoll: number | null;
  lastLogMessage: string;
  activeModal: ActiveModal;
  queuedMilestone: 'stage1' | 'stage2' | null;
}
