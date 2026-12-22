import {
  Briefcase,
  Building2,
  Coins,
  Home,
  Lock,
  Percent,
  Store,
  TrendingUp,
} from 'lucide-react';
import { CREDIT_POINTS_TARGET } from '../data/gameData';
import type {
  DealPurchaseMode,
  FinancialSnapshot,
  StandardDealCard,
} from '../types/game';
import {
  formatCurrency,
  getDealAssetClass,
  getEffectiveDealTerms,
} from '../utils/finance';

interface DealCardModalProps {
  card: StandardDealCard;
  cashOnHand: number;
  creditPoints: number;
  cashBusinessesBought: number;
  rateBumpActive: boolean;
  rateDiscountActive: boolean;
  vacancyTurnsLeft: number;
  financials: FinancialSnapshot;
  onExecute: (card: StandardDealCard, mode: DealPurchaseMode) => void;
  onPass: () => void;
}

function DealMedallionIcon({ card }: { card: StandardDealCard }) {
  const text = `${card.title} ${card.category}`.toLowerCase();
  const iconClass = 'w-6 h-6 stroke-[2.2]';
  if (card.tier === 'big') {
    if (text.includes('single-family') || text.includes('townhome') || text.includes('home')) {
      return <Home className={iconClass} />;
    }
    if (
      text.includes('franchise') ||
      text.includes('boutique') ||
      text.includes('retail') ||
      text.includes('shop') ||
      text.includes('laundromat') ||
      text.includes('wash') ||
      text.includes('kiosk') ||
      text.includes('cafe') ||
      text.includes('bakery') ||
      text.includes('studio') ||
      text.includes('lube')
    ) {
      return <Store className={iconClass} />;
    }
    return <Building2 className={iconClass} />;
  }
  if (
    text.includes('dividend') ||
    text.includes('etf') ||
    text.includes('stock') ||
    text.includes('index') ||
    text.includes('note') ||
    text.includes('lending')
  ) {
    return <Coins className={iconClass} />;
  }
  return <Briefcase className={iconClass} />;
}

export function DealCardModal({
  card,
  cashOnHand,
  creditPoints,
  cashBusinessesBought,
  rateBumpActive,
  rateDiscountActive,
  vacancyTurnsLeft,
  financials,
  onExecute,
  onPass,
}: DealCardModalProps) {
  const fullTerms = getEffectiveDealTerms(
    card,
    'full',
    cashOnHand,
    rateBumpActive,
    rateDiscountActive,
    financials,
    vacancyTurnsLeft
  );
  const bridgeTerms = getEffectiveDealTerms(
    card,
    'bridge_loan',
    cashOnHand,
    rateBumpActive,
    rateDiscountActive,
    financials,
    vacancyTurnsLeft
  );
  const cashTerms = getEffectiveDealTerms(
    card,
    'cash',
    cashOnHand,
    rateBumpActive,
    rateDiscountActive,
    financials,
    vacancyTurnsLeft
  );

  const isBig = card.tier === 'big';
  const assetClass = getDealAssetClass(card);
  const isRealEstate = assetClass === 'real_estate';
  const hasFinancing = card.debt > 0;
  const isPropertyLoanLocked =
    isRealEstate && hasFinancing && creditPoints < CREDIT_POINTS_TARGET;
  const isBusinessLoanLocked =
    !isRealEstate && hasFinancing && cashBusinessesBought < 1;
  const isLoanLocked = isPropertyLoanLocked || isBusinessLoanLocked;
  const lockHint = isPropertyLoanLocked
    ? `Pay off 3 starting debts (${creditPoints}/${CREDIT_POINTS_TARGET}) to unlock`
    : 'Buy 1 business in cash to unlock';

  const canBuyAllCashWhileLocked = isLoanLocked && cashTerms.canAfford;
  const showBridgeLoanOption = !isLoanLocked && isBig && !fullTerms.canAfford;
  const lockedUsesBridge = isLoanLocked && isBig && !fullTerms.canAfford;

  const activePreview = canBuyAllCashWhileLocked
    ? cashTerms
    : showBridgeLoanOption || lockedUsesBridge
      ? bridgeTerms
      : fullTerms;

  const previewModeLabel = canBuyAllCashWhileLocked
    ? 'All-Cash Purchase'
    : lockedUsesBridge
      ? 'Bridge Loan · Locked'
      : isLoanLocked
        ? 'Financed · Locked'
        : showBridgeLoanOption
          ? 'Bridge Loan'
          : 'Full Purchase';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deal-modal-title"
      className="fixed inset-0 z-[35] flex items-center justify-center p-3.5 pb-[112px] bg-black/50 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[420px] max-h-[calc(100dvh-118px)] overflow-y-auto thin-scroll rounded-3xl p-4">
        {/* Card Header with Playful Circular Medallion & Bold Fredoka Title */}
        <div className="flex items-start gap-3 mb-2">
          <div
            aria-hidden="true"
            className={`modal-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 mt-0.5 ${
              isBig
                ? 'bg-gradient-to-br from-[#dff5ea] to-[#bce8d2] border-[#79c9a2] text-[#0f764a]'
                : 'bg-gradient-to-br from-[#dff3f6] to-[#bfe4ec] border-[#7abed0] text-[#0d627a]'
            }`}
          >
            <DealMedallionIcon card={card} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  isBig
                    ? 'bg-[#faf6ef] border-[#96cfa9] text-[#0f764a]'
                    : 'bg-[#faf6ef] border-[#8ec7d4] text-[#0d627a]'
                }`}
              >
                {isBig ? (
                  <Building2 className="w-3 h-3" />
                ) : (
                  <TrendingUp className="w-3 h-3" />
                )}
                {isBig ? 'Big Deal ($6k+)' : 'Small Deal'}
              </span>
              <span className="text-[11px] font-bold text-[#5c4e3e]">
                {card.category}
              </span>
            </div>
            <h2
              id="deal-modal-title"
              className="font-display text-[26px] font-bold tracking-tight text-[#1f1b16] leading-[1.12]"
            >
              {card.title}
            </h2>
          </div>
        </div>

        {/* Short 1-Sentence Deal Description */}
        {card.description && (
          <p
            id="deal-modal-description"
            className="text-xs font-semibold text-[#3f3428] leading-snug mb-2.5 px-0.5"
          >
            {card.description}
          </p>
        )}

        {/* Rate Bump or Fed Rate Cut Banner */}
        {rateBumpActive && (
          <div className="mb-2.5 rounded-xl px-2.5 py-1.5 bg-[#fdf5e6] border border-[#d9a84e] flex items-center gap-2 text-[10.5px] font-bold text-[#7c4a03]">
            <Percent className="w-3.5 h-3.5 shrink-0" />
            <span>
              <strong>Interest Rate Bump Active:</strong> Cash Needed includes
              +25% ({formatCurrency(fullTerms.rateAdjustment)} extra).
            </span>
          </div>
        )}
        {!rateBumpActive && rateDiscountActive && (
          <div className="mb-2.5 rounded-xl px-2.5 py-1.5 bg-[#edf8f2] border border-[#92cfa9] flex items-center gap-2 text-[10.5px] font-bold text-[#0f764a]">
            <Percent className="w-3.5 h-3.5 shrink-0" />
            <span>
              <strong>Fed Rate Cut Active:</strong> Save -20% (
              {formatCurrency(Math.abs(fullTerms.rateAdjustment))}) on Cash
              Needed!
            </span>
          </div>
        )}

        {/* Transparent 4-Number Deal Breakdown */}
        <div className="grid grid-cols-2 gap-2 mb-2.5">
          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Total Cost
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#1f1b16]">
              {formatCurrency(fullTerms.totalCost)}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Cash Needed (Down)
            </div>
            <div
              className={`font-mono text-sm font-extrabold tabular-nums ${
                fullTerms.canAfford ? 'text-[#1f1b16]' : 'text-[#b91c1c]'
              }`}
            >
              {formatCurrency(fullTerms.cashNeeded)}
            </div>
            {fullTerms.rateAdjustment !== 0 && (
              <div
                className={`text-[9.5px] font-mono font-bold ${
                  fullTerms.rateAdjustment > 0
                    ? 'text-[#92400e]'
                    : 'text-[#0f764a]'
                }`}
              >
                Base {formatCurrency(fullTerms.baseDownPayment)}{' '}
                {formatCurrency(fullTerms.rateAdjustment, { signed: true })}
              </div>
            )}
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Financed Debt
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#1f1b16]">
              {formatCurrency(fullTerms.financedDebtAdded)}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Net Monthly Flow
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#0f764a]">
              {formatCurrency(fullTerms.netMonthlyCashFlowAdded, {
                signed: true,
                suffix: '/mo',
              })}
            </div>
          </div>
        </div>

        {/* Simplified Impact Preview Box (Projected Final Values) */}
        <div className="modal-inner-box rounded-2xl p-3 mb-3">
          <div className="mb-1.5">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#2c241b]">
              Impact Preview ({previewModeLabel})
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#5c4e3e]">Cash on Hand</span>
              <span className="font-mono font-extrabold tabular-nums text-[#1f1b16]">
                {formatCurrency(activePreview.cashAfter)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#5c4e3e]">
                Passive Income
              </span>
              <span className="font-mono font-extrabold tabular-nums text-[#0f764a]">
                {formatCurrency(activePreview.passiveAfter)}/mo
              </span>
            </div>

            {activePreview.bridgeLoanAdded > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#b91c1c]">
                  Total Expenses
                </span>
                <span className="font-mono font-extrabold tabular-nums text-[#b91c1c]">
                  {formatCurrency(activePreview.expensesAfter)}/mo
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#d6c3a5]">
              <span className="font-bold text-[#2c241b]">Next Payday</span>
              <span
                className={`font-mono font-extrabold tabular-nums ${
                  activePreview.paydayAfter >= financials.nextPayday
                    ? 'text-[#0f764a]'
                    : 'text-[#b91c1c]'
                }`}
              >
                {formatCurrency(activePreview.paydayAfter, {
                  signed: true,
                  suffix: '/mo',
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {isLoanLocked ? (
          <div className="space-y-2">
            {canBuyAllCashWhileLocked && (
              <button
                id="btn-deal-buy-cash"
                type="button"
                onClick={() => onExecute(card, 'cash')}
                className="w-full min-h-[46px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
              >
                <div>Buy in Cash ({formatCurrency(cashTerms.totalCost)})</div>
                <div className="text-[10px] font-bold text-emerald-100">
                  {isRealEstate
                    ? 'All-cash purchase · Zero debt added'
                    : 'Zero debt · Unlocks Business Loans'}
                </div>
              </button>
            )}

            <div className="grid grid-cols-[0.82fr_1.18fr] gap-2">
              <button
                id="btn-deal-pass"
                type="button"
                onClick={onPass}
                className="min-h-[50px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer"
              >
                <div>Pass</div>
                <div className="font-mono text-[10px] font-bold text-[#5c4e3e] tabular-nums">
                  Keep {formatCurrency(cashOnHand)}
                </div>
              </button>

              <button
                id="btn-deal-loan-locked"
                type="button"
                disabled
                className="min-h-[50px] px-2.5 py-2 rounded-2xl font-extrabold text-xs bg-[#ebe2d3] text-[#5c4e3e] border border-[#cbb799] opacity-80 cursor-not-allowed flex flex-col items-center justify-center text-center leading-tight"
              >
                <div className="inline-flex items-center gap-1 text-[#2c241b]">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>
                    {lockedUsesBridge ? 'Bridge Loan' : 'Financed'}
                  </span>
                </div>
                <div className="text-[9.5px] font-bold text-[#5c4e3e] mt-0.5 leading-snug">
                  {lockHint}
                </div>
              </button>
            </div>
          </div>
        ) : showBridgeLoanOption ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              id="btn-deal-pass"
              type="button"
              onClick={onPass}
              className="min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer"
            >
              <div>Pass</div>
              <div className="font-mono text-[10px] font-bold text-[#5c4e3e] tabular-nums">
                Keep {formatCurrency(cashOnHand)}
              </div>
            </button>

            <button
              id="btn-deal-bridge-loan"
              type="button"
              onClick={() => onExecute(card, 'bridge_loan')}
              className="min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-gradient-to-b from-[#f6c445] to-[#e09f1f] hover:from-[#fad05e] hover:to-[#e9aa2a] text-[#1f1b16] border border-[#c78b14] border-b-[3px] border-b-[#946308] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
            >
              <div>Bridge Loan</div>
              <div className="font-mono text-[10px] font-extrabold text-[#2c241b] tabular-nums">
                +{formatCurrency(bridgeTerms.bridgeLoanMonthlyExpense)}/mo
              </div>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {!fullTerms.canAfford && (
              <div className="rounded-2xl px-3 py-2 bg-[#fdf2f2] border border-[#e5a3a3] text-[11px] font-bold text-[#b91c1c]">
                Need {formatCurrency(fullTerms.shortfall)} more Cash on Hand to
                buy this Small Deal.
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-deal-pass"
                type="button"
                onClick={onPass}
                className="min-h-[46px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer"
              >
                Pass
              </button>

              <button
                id="btn-deal-buy"
                type="button"
                disabled={!fullTerms.canAfford}
                onClick={() => onExecute(card, 'full')}
                className="min-h-[46px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] disabled:opacity-45 disabled:pointer-events-none shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
              >
                Buy ({formatCurrency(fullTerms.cashNeeded)})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
