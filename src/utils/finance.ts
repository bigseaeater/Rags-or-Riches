import {
  BRIDGE_LOAN_MONTHLY_RATE,
  CREDIT_POINTS_TARGET,
  LOGISTICS_DELIVERY_BONUS,
  MILLIONAIRE_STAGE_2_TARGET,
  STAGE_2_TARGET,
  TAX_AUDIT_CASH_RATE,
  TAX_AUDIT_MIN_PENALTY,
  TAX_AUDIT_PLAN_MONTHLY_RATE,
  TAX_AUDIT_ROUND_STEP,
  VACANCY_MONTHLY_PENALTY,
} from '../data/gameData';
import type {
  DealPurchaseMode,
  DealTermsPreview,
  EventEffectType,
  FinancialSnapshot,
  GameState,
  Liability,
  LifestyleChoiceOption,
  OwnedAsset,
  StandardDealCard,
  StartingProfile,
} from '../types/game';

export function formatCurrency(
  amount: number,
  options?: { signed?: boolean; suffix?: string }
): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('en-US');
  const suffix = options?.suffix ?? '';

  if (rounded < 0) {
    return `-$${absFormatted}${suffix}`;
  }
  if (options?.signed && rounded > 0) {
    return `+$${absFormatted}${suffix}`;
  }
  return `$${absFormatted}${suffix}`;
}

export function formatShareCurrency(
  amount: number,
  options?: { signed?: boolean; suffix?: string; alwaysCents?: boolean }
): string {
  const roundedCents = Math.round(amount * 100) / 100;
  const isWhole = Math.abs(roundedCents - Math.round(roundedCents)) < 0.001;
  const absVal = Math.abs(roundedCents);
  const formatted =
    isWhole && !options?.alwaysCents
      ? Math.round(absVal).toLocaleString('en-US')
      : absVal.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  const suffix = options?.suffix ?? '';

  if (roundedCents < 0) {
    return `-$${formatted}${suffix}`;
  }
  if (options?.signed && roundedCents > 0) {
    return `+$${formatted}${suffix}`;
  }
  return `$${formatted}${suffix}`;
}

export function shuffleDeck<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function clampHappiness(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeFinancials(state: Pick<
  GameState,
  | 'profile'
  | 'gameMode'
  | 'jobIncomeBonus'
  | 'happiness'
  | 'cashOnHand'
  | 'baseExpenses'
  | 'assets'
  | 'liabilities'
  | 'vacancyTurnsLeft'
  | 'stage1Unlocked'
>): FinancialSnapshot {
  const baseJobIncome =
    (state.profile?.monthlyJobIncome ?? 0) + state.jobIncomeBonus;
  const happinessJobAdjustment =
    state.happiness >= 80
      ? Math.round(baseJobIncome * 0.1)
      : state.happiness < 40
        ? -Math.round(baseJobIncome * 0.1)
        : 0;
  const jobIncome = baseJobIncome + happinessJobAdjustment;

  const rawGrossPassive = state.assets.reduce(
    (sum, asset) => sum + asset.monthlyCashFlow,
    0
  );
  const grossPassiveIncome = Math.round(rawGrossPassive);
  const vacancyPenalty =
    state.vacancyTurnsLeft > 0 && grossPassiveIncome > 0
      ? Math.min(grossPassiveIncome, VACANCY_MONTHLY_PENALTY)
      : 0;
  const passiveIncome = Math.max(0, grossPassiveIncome - vacancyPenalty);
  const totalIncome = jobIncome + passiveIncome;

  const baseExpensesTotal = state.baseExpenses.reduce(
    (sum, exp) => sum + exp.amount,
    0
  );
  const debtExpensesTotal = state.liabilities.reduce(
    (sum, lib) => sum + lib.monthlyExpense,
    0
  );
  const totalExpenses = baseExpensesTotal + debtExpensesTotal;
  const nextPayday = totalIncome - totalExpenses;

  const totalAssetsCost = state.assets.reduce(
    (sum, asset) => sum + asset.costBasis,
    0
  );
  const totalLiabilities = state.liabilities.reduce(
    (sum, lib) => sum + lib.balance,
    0
  );
  const netWorth = state.cashOnHand + totalAssetsCost - totalLiabilities;

  const stage1Complete = state.stage1Unlocked || passiveIncome > totalExpenses;
  const isMillionaireStage2 = stage1Complete && state.gameMode === 'millionaire';
  const stage2Complete =
    stage1Complete &&
    (isMillionaireStage2
      ? netWorth >= MILLIONAIRE_STAGE_2_TARGET
      : passiveIncome >= STAGE_2_TARGET);

  const freedomCurrent = isMillionaireStage2 ? netWorth : passiveIncome;
  const freedomTarget = stage1Complete
    ? isMillionaireStage2
      ? MILLIONAIRE_STAGE_2_TARGET
      : STAGE_2_TARGET
    : Math.max(1, totalExpenses);
  const freedomPercent = Math.min(
    100,
    Math.max(0, Math.round((freedomCurrent / freedomTarget) * 100))
  );

  return {
    baseJobIncome,
    happinessJobAdjustment,
    jobIncome,
    grossPassiveIncome,
    vacancyPenalty,
    passiveIncome,
    totalIncome,
    baseExpensesTotal,
    debtExpensesTotal,
    totalExpenses,
    nextPayday,
    totalAssetsCost,
    totalLiabilities,
    netWorth,
    stage1Complete,
    stage2Complete,
    freedomCurrent,
    freedomTarget,
    freedomPercent,
  };
}

const REAL_ESTATE_CATEGORIES = new Set([
  'Real Estate',
  'Multi-Family',
  'Mixed-Use',
  'Hospitality',
  'Industrial',
  'Commercial',
]);

export function getAssetCategoryGroup(
  category: string
): 'real_estate' | 'business' {
  return REAL_ESTATE_CATEGORIES.has(category) ? 'real_estate' : 'business';
}

export function getDealAssetClass(
  card: StandardDealCard
): 'real_estate' | 'business' {
  return getAssetCategoryGroup(card.category);
}

export interface FinancialProfileSummary {
  archetype:
    | 'Fresh Starter'
    | 'Debt Destroyer'
    | 'Leveraged Builder'
    | 'Cash-First Investor'
    | 'Bargain Hunter'
    | 'High-Wire Risk Taker'
    | 'Balanced Strategist';
  tone: 'emerald' | 'amber' | 'teal' | 'crimson' | 'gold';
  tagline: string;
  debtToAssetPct: number;
  bargainStockPct: number | null;
  tips: string[];
}

export function computeFinancialProfile(
  state: Pick<
    GameState,
    | 'cashOnHand'
    | 'creditPoints'
    | 'cashBusinessesBought'
    | 'happiness'
    | 'decisionStats'
  >,
  financials: FinancialSnapshot
): FinancialProfileSummary {
  const s = state.decisionStats;
  const totalAssets = state.cashOnHand + financials.totalAssetsCost;
  const debtToAssetPct =
    totalAssets > 0
      ? Math.round((financials.totalLiabilities / totalAssets) * 100)
      : financials.totalLiabilities > 0
        ? 100
        : 0;
  const bargainStockPct =
    s.stocksBought > 0
      ? Math.round((s.bargainStocksBought / s.stocksBought) * 100)
      : null;

  const totalActions =
    s.cashDealsBought +
    s.financedDealsBought +
    s.stocksBought +
    s.debtsPaidOff +
    s.lifestyleSpentCount +
    s.lifestyleSavedCount;

  let archetype: FinancialProfileSummary['archetype'] = 'Balanced Strategist';
  let tone: FinancialProfileSummary['tone'] = 'gold';
  let tagline =
    'Steady mix of cash flow, debt discipline, and measured growth.';

  if (totalActions === 0) {
    archetype = 'Fresh Starter';
    tone = 'teal';
    tagline =
      'Make a few deal, stock, or payoff moves to reveal your personal playstyle.';
  } else if (
    s.bridgeLoansTaken >= 2 ||
    (s.bridgeLoansTaken >= 1 && s.financedDealsBought >= 2 && debtToAssetPct > 80)
  ) {
    archetype = 'High-Wire Risk Taker';
    tone = 'crimson';
    tagline =
      'Aggressive use of Bridge Loans and heavy leverage—big upside, tight margins.';
  } else if (s.debtsPaidOff >= 2 && s.debtsPaidOff >= s.financedDealsBought + 1) {
    archetype = 'Debt Destroyer';
    tone = 'emerald';
    tagline =
      'Laser-focused on wiping out monthly payments and unlocking 3/3 Credit fast.';
  } else if (
    s.stocksBought >= 2 &&
    bargainStockPct !== null &&
    bargainStockPct >= 60 &&
    s.stocksBought >= s.cashDealsBought + s.financedDealsBought
  ) {
    archetype = 'Bargain Hunter';
    tone = 'teal';
    tagline =
      'Patient market timer who scoops up discounted shares on dips and crashes.';
  } else if (
    s.financedDealsBought >= 2 &&
    s.financedDealsBought > s.cashDealsBought
  ) {
    archetype = 'Leveraged Builder';
    tone = 'amber';
    tagline =
      'Scales cash flow quickly using financed properties and business loans.';
  } else if (
    s.cashDealsBought >= 1 &&
    (s.financedDealsBought === 0 || s.cashDealsBought >= s.financedDealsBought * 2)
  ) {
    archetype = 'Cash-First Investor';
    tone = 'emerald';
    tagline =
      'Prefers debt-free cash acquisitions that keep monthly risk ultra-low.';
  }

  const tips: string[] = [];
  if (s.bridgeLoansTaken > 0) {
    tips.push(
      'Bridge Loans cost 10%/mo—pay them off first in your Financial Statement to protect cash flow.'
    );
  }
  if (state.creditPoints < CREDIT_POINTS_TARGET) {
    const left = CREDIT_POINTS_TARGET - state.creditPoints;
    tips.push(
      `Use Snowball sort to clear ${left} more starting debt${left === 1 ? '' : 's'} and unlock Real Estate loans.`
    );
  }
  if (state.cashBusinessesBought === 0 && tips.length < 2) {
    tips.push(
      'Buy 1 small business in cash to unlock Business Loans on bigger deals.'
    );
  }
  if (
    bargainStockPct !== null &&
    bargainStockPct < 50 &&
    tips.length < 2
  ) {
    tips.push(
      'Wait for Bargain or Flash Crash stock stories to lock in higher dividend yields.'
    );
  }
  if (state.happiness < 45 && tips.length < 2) {
    tips.push(
      'Keep Mood at 40+ to avoid the -10% job pay penalty and Burnout.'
    );
  }
  if (tips.length < 2 && s.lifestyleSpentCount > s.lifestyleSavedCount + 1) {
    tips.push(
      'Watch recurring lifestyle upgrades—monthly expenses raise your Stage 1 escape bar.'
    );
  }
  if (tips.length === 0) {
    tips.push(
      'Strong fundamentals! Reinvest every Payday into high-yield assets to accelerate Stage 2.'
    );
  }

  return {
    archetype,
    tone,
    tagline,
    debtToAssetPct,
    bargainStockPct,
    tips: tips.slice(0, 2),
  };
}

export function getEffectiveDealTerms(
  card: StandardDealCard,
  mode: DealPurchaseMode,
  cashOnHand: number,
  rateBumpActive: boolean,
  rateDiscountActive: boolean,
  currentFinancials: FinancialSnapshot,
  vacancyTurnsLeft: number
): DealTermsPreview {
  const totalCost = Math.round(card.cost);
  const baseDownPayment =
    mode === 'cash' ? totalCost : Math.round(card.downPayment);

  let rateAdjustment = 0;
  if (mode !== 'cash') {
    if (rateBumpActive) {
      rateAdjustment = Math.round(baseDownPayment * 0.25);
    } else if (rateDiscountActive) {
      rateAdjustment = -Math.round(baseDownPayment * 0.2);
    }
  }

  const cashNeeded =
    mode === 'cash' ? totalCost : Math.max(0, baseDownPayment + rateAdjustment);
  const financedDebtAdded = mode === 'cash' ? 0 : Math.round(card.debt);
  const netMonthlyCashFlowAdded = Math.round(card.monthlyCashFlow);

  let cashPaidOut = cashNeeded;
  let bridgeLoanAdded = 0;
  let bridgeLoanMonthlyExpense = 0;
  let canAfford = cashOnHand >= cashNeeded;
  let shortfall = Math.max(0, cashNeeded - cashOnHand);

  if (mode === 'bridge_loan') {
    bridgeLoanAdded = Math.max(0, cashNeeded - cashOnHand);
    bridgeLoanMonthlyExpense = Math.round(bridgeLoanAdded * BRIDGE_LOAN_MONTHLY_RATE);
    cashPaidOut = Math.min(cashOnHand, cashNeeded);
    canAfford = bridgeLoanAdded > 0;
    shortfall = 0;
  }

  const cashAfter = Math.max(0, cashOnHand - cashPaidOut);
  const newGrossPassive =
    currentFinancials.grossPassiveIncome + netMonthlyCashFlowAdded;
  const newVacancyPenalty =
    vacancyTurnsLeft > 0 && newGrossPassive > 0
      ? Math.min(newGrossPassive, VACANCY_MONTHLY_PENALTY)
      : 0;
  const passiveAfter = Math.max(0, newGrossPassive - newVacancyPenalty);
  const expensesAfter = currentFinancials.totalExpenses + bridgeLoanMonthlyExpense;
  const paydayAfter =
    currentFinancials.jobIncome + passiveAfter - expensesAfter;

  const targetAfter =
    currentFinancials.stage1Complete || passiveAfter > expensesAfter
      ? STAGE_2_TARGET
      : Math.max(1, expensesAfter);
  const freedomPercentAfter = Math.min(
    100,
    Math.max(0, Math.round((passiveAfter / targetAfter) * 100))
  );

  return {
    mode,
    totalCost,
    baseDownPayment,
    rateAdjustment,
    cashNeeded,
    cashPaidOut,
    financedDebtAdded,
    bridgeLoanAdded,
    bridgeLoanMonthlyExpense,
    netMonthlyCashFlowAdded,
    canAfford,
    shortfall,
    cashAfter,
    passiveAfter,
    expensesAfter,
    paydayAfter,
    freedomPercentAfter,
  };
}

export interface PaydownPreview {
  payAmount: number;
  remainingBalance: number;
  isFullPayoff: boolean;
  newMonthlyExpense: number;
  monthlyExpenseSaved: number;
  cashAfter: number;
  expensesAfter: number;
  paydayAfter: number;
  totalLiabilitiesAfter: number;
}

export function computeTaxAuditPenalty(cashOnHand: number): {
  penalty: number;
  monthlyPlanExpense: number;
} {
  const tenPercentRounded =
    Math.round((cashOnHand * TAX_AUDIT_CASH_RATE) / TAX_AUDIT_ROUND_STEP) *
    TAX_AUDIT_ROUND_STEP;
  const penalty = Math.max(TAX_AUDIT_MIN_PENALTY, tenPercentRounded);
  const monthlyPlanExpense = Math.round(penalty * TAX_AUDIT_PLAN_MONTHLY_RATE);
  return { penalty, monthlyPlanExpense };
}

export function computeCharityDonation(totalIncome: number): number {
  return Math.max(250, Math.round((totalIncome * 0.1) / 50) * 50);
}

export function computeMaintenanceSurge(assets: OwnedAsset[]): number {
  const nonStockCount = assets.filter((a) => !a.stockTicker).length;
  return Math.min(1500, Math.max(300, nonStockCount * 150));
}

export function computeSpecialStockDividend(assets: OwnedAsset[]): {
  totalBonus: number;
  totalShares: number;
} {
  let totalBonus = 0;
  let totalShares = 0;
  for (const asset of assets) {
    if (asset.stockTicker && asset.shares && asset.shares > 0) {
      totalShares += asset.shares;
      const bonusPerShare = (asset.dividendPerShare ?? 0) > 0 ? 2 : 1;
      totalBonus += asset.shares * bonusPerShare;
    }
  }
  return { totalBonus, totalShares };
}

export function computePaydownPreview(
  liability: Liability,
  requestedAmount: number,
  cashOnHand: number,
  financials: FinancialSnapshot
): PaydownPreview {
  const maxPayable = Math.min(liability.balance, cashOnHand);
  const payAmount = Math.max(0, Math.min(Math.round(requestedAmount), maxPayable));
  const remainingBalance = Math.max(0, liability.balance - payAmount);
  const isFullPayoff = remainingBalance === 0 && payAmount > 0;

  let newMonthlyExpense = liability.monthlyExpense;
  if (isFullPayoff) {
    newMonthlyExpense = 0;
  } else if (liability.kind === 'bridge_loan') {
    newMonthlyExpense = Math.round(remainingBalance * BRIDGE_LOAN_MONTHLY_RATE);
  } else if (liability.kind === 'tax_audit_plan') {
    newMonthlyExpense = Math.round(
      remainingBalance * TAX_AUDIT_PLAN_MONTHLY_RATE
    );
  } else if (liability.kind === 'credit_cards' && liability.balance > 0) {
    const ratio = remainingBalance / liability.balance;
    newMonthlyExpense = Math.round(liability.monthlyExpense * ratio);
  }

  const monthlyExpenseSaved = Math.max(
    0,
    liability.monthlyExpense - newMonthlyExpense
  );
  const cashAfter = cashOnHand - payAmount;
  const expensesAfter = financials.totalExpenses - monthlyExpenseSaved;
  const paydayAfter = financials.totalIncome - expensesAfter;
  const totalLiabilitiesAfter = Math.max(
    0,
    financials.totalLiabilities - payAmount
  );

  return {
    payAmount,
    remainingBalance,
    isFullPayoff,
    newMonthlyExpense,
    monthlyExpenseSaved,
    cashAfter,
    expensesAfter,
    paydayAfter,
    totalLiabilitiesAfter,
  };
}

export interface AssetSalePreview {
  asset: OwnedAsset;
  salePrice: number;
  remainingDebt: number;
  netCashProceeds: number;
  cashFlowRemoved: number;
}

export function computeAssetSalePreview(
  asset: OwnedAsset,
  liabilities: Liability[],
  priceMultiplier: number
): AssetSalePreview {
  const linkedLiability = asset.linkedLiabilityId
    ? liabilities.find((l) => l.id === asset.linkedLiabilityId)
    : undefined;
  const remainingDebt = linkedLiability?.balance ?? 0;
  const salePrice = Math.round(asset.costBasis * priceMultiplier);
  const netCashProceeds = salePrice - remainingDebt;

  return {
    asset,
    salePrice,
    remainingDebt,
    netCashProceeds,
    cashFlowRemoved: asset.monthlyCashFlow,
  };
}

export interface ClassEventPerkEffect {
  waived: boolean;
  bonusCash: number;
  badgeText: string;
  reason: string;
}

export function getClassEventPerk(
  profileId: StartingProfile['id'] | undefined,
  effectType: EventEffectType
): ClassEventPerkEffect | null {
  if (!profileId) return null;

  if (
    profileId === 'auto_tech' &&
    (effectType === 'transmission_repair' || effectType === 'repair_or_credit')
  ) {
    return {
      waived: true,
      bonusCash: 0,
      badgeText: 'Class Perk Applied — $0!',
      reason: 'DIY Mechanic: You handled this major repair yourself at $0 cost.',
    };
  }

  if (
    profileId === 'registered_nurse' &&
    (effectType === 'urgent_care_bill' || effectType === 'repair_or_credit')
  ) {
    return {
      waived: true,
      bonusCash: 0,
      badgeText: 'Class Perk Applied — $0!',
      reason: 'Clinical Care Perk: Your clinical coverage waives this medical bill ($0).',
    };
  }

  if (profileId === 'logistics_driver') {
    if (effectType === 'shipping_moving_fee') {
      return {
        waived: true,
        bonusCash: 0,
        badgeText: 'Class Perk Applied — $0!',
        reason: 'Route Insider: You handled the haul yourself — $0 freight & moving fees.',
      };
    }
    if (
      effectType === 'hustle_side_delivery' ||
      effectType === 'hustle_overtime' ||
      effectType === 'side_bonus'
    ) {
      return {
        waived: false,
        bonusCash: LOGISTICS_DELIVERY_BONUS,
        badgeText: `Class Perk Applied — +${formatCurrency(LOGISTICS_DELIVERY_BONUS)} Bonus!`,
        reason: `Route Insider: Side-delivery boost adds +${formatCurrency(LOGISTICS_DELIVERY_BONUS)} extra cash.`,
      };
    }
  }

  return null;
}

export function getEffectiveLifestyleOption(
  profileId: StartingProfile['id'] | undefined,
  option: LifestyleChoiceOption
): {
  effectiveCashDelta: number;
  effectiveImpactLabel: string;
  perkBadge: string | null;
} {
  const baseDelta = option.cashDelta ?? 0;

  if (
    profileId === 'boutique_owner' &&
    option.isBoutiqueDiscountEligible &&
    baseDelta < 0
  ) {
    const discountedCost = Math.round(Math.abs(baseDelta) * 0.5);
    return {
      effectiveCashDelta: -discountedCost,
      effectiveImpactLabel: `Pay ${formatCurrency(discountedCost)} cash (50% off)`,
      perkBadge: 'Class Perk Applied — 50% Off!',
    };
  }

  if (
    profileId === 'auto_tech' &&
    option.isAutoRepairEligible &&
    baseDelta < 0
  ) {
    return {
      effectiveCashDelta: 0,
      effectiveImpactLabel: '$0 DIY repair (waived!)',
      perkBadge: 'Class Perk Applied — $0!',
    };
  }

  return {
    effectiveCashDelta: baseDelta,
    effectiveImpactLabel: option.impactLabel,
    perkBadge: null,
  };
}
