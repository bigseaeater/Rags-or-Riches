import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Briefcase,
  Flame,
  HeartHandshake,
  Megaphone,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { VACANCY_RESERVE_THRESHOLD } from '../data/gameData';
import type {
  EventCard,
  FinancialSnapshot,
  Liability,
  OwnedAsset,
  StartingProfile,
} from '../types/game';
import {
  computeAssetSalePreview,
  computeCharityDonation,
  computeMaintenanceSurge,
  computeSpecialStockDividend,
  formatCurrency,
  formatShareCurrency,
  getClassEventPerk,
} from '../utils/finance';

interface EventCardModalProps {
  card: EventCard;
  profileId?: StartingProfile['id'];
  cashOnHand: number;
  assets: OwnedAsset[];
  liabilities: Liability[];
  financials: FinancialSnapshot;
  onResolve: (
    card: EventCard,
    choice:
      | 'pay_cash'
      | 'take_credit'
      | 'skip_payday'
      | 'acknowledge'
      | 'pass'
      | { type: 'sell_asset'; assetId: string }
  ) => void;
}

const TAG_BADGE_STYLES: Record<
  EventCard['tag'],
  { classes: string; icon: typeof Sparkles; medallionClasses: string }
> = {
  'Life Event': {
    classes: 'bg-[#faf6ef] border border-[#d6b274] text-[#8a5204]',
    icon: Zap,
    medallionClasses:
      'bg-gradient-to-br from-[#fef2d6] to-[#e4e7fb] border-[#d2ae6a] text-[#8a5204]',
  },
  'Market Event': {
    classes: 'bg-[#faf6ef] border border-[#a9afe8] text-[#3730a3]',
    icon: Megaphone,
    medallionClasses:
      'bg-gradient-to-br from-[#e2e5fc] to-[#fef1d4] border-[#9aa2e0] text-[#3730a3]',
  },
  'Market Desk': {
    classes: 'bg-[#faf6ef] border border-[#9cc4db] text-[#0c5d7a]',
    icon: BarChart3,
    medallionClasses:
      'bg-gradient-to-br from-[#e1e8fc] to-[#d6f0f7] border-[#8ebcd8] text-[#1e40af]',
  },
  'Side Hustle': {
    classes: 'bg-[#faf6ef] border border-[#dfb087] text-[#a33b14]',
    icon: Briefcase,
    medallionClasses:
      'bg-gradient-to-br from-[#fef0d4] to-[#fcdfd1] border-[#db9d6c] text-[#a33b14]',
  },
  Charity: {
    classes: 'bg-[#faf6ef] border border-[#dfa0bf] text-[#9d174d]',
    icon: HeartHandshake,
    medallionClasses:
      'bg-gradient-to-br from-[#fce3ef] to-[#ebe2fc] border-[#d691b8] text-[#9d174d]',
  },
};

function EventMedallionIcon({ card }: { card: EventCard }) {
  const iconClass = 'w-6 h-6 stroke-[2.2]';
  if (card.effectType === 'stock_split') return <TrendingUp className={iconClass} />;
  if (card.effectType === 'reverse_stock_split') return <TrendingDown className={iconClass} />;
  if (card.forProfileId) return <AlertTriangle className={iconClass} />;
  if (card.tag === 'Charity') return <HeartHandshake className={iconClass} />;
  if (card.tag === 'Side Hustle') return <Flame className={iconClass} />;
  if (card.tag === 'Market Desk' || card.tag === 'Market Event') {
    return <Megaphone className={iconClass} />;
  }
  if (
    card.effectType === 'side_bonus' ||
    card.effectType === 'cashback_windfall' ||
    card.effectType === 'credit_card_promo' ||
    card.effectType === 'auto_loan_refi' ||
    card.effectType === 'subscription_audit' ||
    card.effectType === 'family_note_opportunity'
  ) {
    return <Sparkles className={iconClass} />;
  }
  return <Zap className={iconClass} />;
}

const BTN_PRIMARY =
  'min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] disabled:opacity-45 disabled:pointer-events-none shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer';
const BTN_SECONDARY =
  'min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer';
const BTN_DANGER =
  'min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#b91c1c] hover:bg-[#991b1b] text-white border border-[#841414] border-b-[3px] border-b-[#6b1010] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer';
const BTN_AMBER =
  'min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-gradient-to-b from-[#f6c445] to-[#e09f1f] hover:from-[#fad05e] hover:to-[#e9aa2a] text-[#1f1b16] border border-[#c78b14] border-b-[3px] border-b-[#946308] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer';
const BTN_CHARITY =
  'min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#be185d] hover:bg-[#9d174d] text-white border border-[#831843] border-b-[3px] border-b-[#6b1236] disabled:opacity-45 disabled:pointer-events-none shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer';

export function EventCardModal({
  card,
  profileId,
  cashOnHand,
  assets,
  liabilities,
  financials,
  onResolve,
}: EventCardModalProps) {
  const creditCardLiability = liabilities.find(
    (l) => l.kind === 'credit_cards'
  );
  const carLoanLiability = liabilities.find((l) => l.kind === 'car_loan');
  const classPerk = getClassEventPerk(profileId, card.effectType);
  const tagStyle = TAG_BADGE_STYLES[card.tag];
  const TagIcon = tagStyle.icon;

  const renderPayOrDebt = (
    cashBill: number,
    monthlyDebtCost: number,
    debtLabel: string
  ) => {
    const canPay = cashOnHand >= cashBill;
    return (
      <>
        <div className="modal-inner-box rounded-2xl p-3 space-y-2 text-xs mb-4">
          <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
            Impact Preview
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#5c4e3e]">
              Current Total Debt
            </span>
            <span className="font-mono font-bold tabular-nums text-[#1f1b16]">
              {formatCurrency(financials.totalLiabilities)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#5c4e3e]">
              Option A (Pay {formatCurrency(cashBill)} Cash)
            </span>
            <span
              className={`font-mono font-bold tabular-nums ${
                canPay
                  ? 'text-[#1f1b16]'
                  : 'text-[#b91c1c]'
              }`}
            >
              {canPay
                ? `${formatCurrency(cashOnHand)} → ${formatCurrency(cashOnHand - cashBill)}`
                : `Need ${formatCurrency(cashBill - cashOnHand)} more`}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#5c4e3e]">
              Option B ({debtLabel})
            </span>
            <span className="font-mono font-bold tabular-nums text-[#b91c1c]">
              {formatCurrency(financials.totalLiabilities + cashBill)} (+
              {formatCurrency(monthlyDebtCost)}/mo)
            </span>
          </div>
          <div className="flex justify-between gap-2 pt-1 border-t border-[#d6c3a5]">
            <span className="font-semibold text-[#5c4e3e]">
              Option B Next Payday
            </span>
            <span className="font-mono font-bold tabular-nums text-[#b91c1c]">
              {formatCurrency(financials.nextPayday, { signed: true })} →{' '}
              {formatCurrency(financials.nextPayday - monthlyDebtCost, {
                signed: true,
              })}
              /mo
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            id="btn-event-pay-cash"
            type="button"
            disabled={!canPay}
            onClick={() => onResolve(card, 'pay_cash')}
            className={BTN_PRIMARY}
          >
            Pay {formatCurrency(cashBill)} Cash
          </button>
          <button
            id="btn-event-take-credit"
            type="button"
            onClick={() => onResolve(card, 'take_credit')}
            className={BTN_DANGER}
          >
            Add Debt (+{formatCurrency(monthlyDebtCost)}/mo)
          </button>
        </div>
      </>
    );
  };

  const renderPayOrSkipPayday = (cashBill: number) => {
    const canPay = cashOnHand >= cashBill;
    return (
      <>
        <div className="modal-inner-box rounded-2xl p-3 space-y-2 text-xs mb-4">
          <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
            Impact Preview
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#5c4e3e]">
              Pay {formatCurrency(cashBill)} Cash
            </span>
            <span className="font-mono font-bold text-[#1f1b16]">
              {canPay
                ? `${formatCurrency(cashOnHand)} → ${formatCurrency(cashOnHand - cashBill)}`
                : 'Insufficient Cash'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#5c4e3e]">
              Skip Next Payday
            </span>
            <span className="font-mono font-bold text-[#92400e]">
              Forfeit {formatCurrency(financials.nextPayday)} next cycle
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            id="btn-event-pay-tax"
            type="button"
            disabled={!canPay}
            onClick={() => onResolve(card, 'pay_cash')}
            className={BTN_PRIMARY}
          >
            Pay {formatCurrency(cashBill)} Cash
          </button>
          <button
            id="btn-event-skip-payday"
            type="button"
            onClick={() => onResolve(card, 'skip_payday')}
            className={BTN_SECONDARY}
          >
            Skip Next Payday
          </button>
        </div>
      </>
    );
  };

  const renderInstantCashWindfall = (
    baseAmount: number,
    perkBonus = 0,
    perkBadgeText?: string,
    perkReason?: string
  ) => {
    const totalAmount = baseAmount + perkBonus;
    return (
      <>
        {perkBonus > 0 && perkBadgeText && (
          <div className="modal-inner-box rounded-2xl p-2.5 border-[#8ecba8] bg-[#edf8f2] mb-2.5 flex items-start gap-2 text-xs text-[#0f764a]">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-extrabold">{perkBadgeText}</div>
              {perkReason && (
                <div className="text-[11px] font-semibold opacity-90">{perkReason}</div>
              )}
            </div>
          </div>
        )}
        <div className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] mb-4 flex items-center justify-between text-xs">
          <span className="font-semibold text-[#0f764a]">
            Cash on Hand
          </span>
          <span className="font-mono font-bold tabular-nums text-[#0f764a] flex items-center gap-1">
            {formatCurrency(cashOnHand)}
            <ArrowRight className="w-3 h-3 opacity-60" />
            {formatCurrency(cashOnHand + totalAmount)}
          </span>
        </div>
        <button
          id="btn-event-collect"
          type="button"
          onClick={() => onResolve(card, 'acknowledge')}
          className={`w-full ${BTN_PRIMARY}`}
        >
          Collect +{formatCurrency(totalAmount)}
        </button>
      </>
    );
  };

  const renderBody = () => {
    if (classPerk?.waived) {
      return (
        <>
          <div
            id="event-class-perk-banner"
            className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] mb-3 flex items-start gap-2.5 text-xs text-[#0f764a]"
          >
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-extrabold text-[12.5px]">{classPerk.badgeText}</div>
              <p className="text-[11.5px] font-semibold leading-snug opacity-95">
                {classPerk.reason}
              </p>
            </div>
          </div>
          <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
            <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
              Impact Preview
            </div>
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-[#5c4e3e]">Out-of-Pocket Cost</span>
              <span className="font-mono font-bold tabular-nums text-[#0f764a]">
                $0 (Waived)
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-[#5c4e3e]">Cash on Hand</span>
              <span className="font-mono font-bold tabular-nums text-[#1f1b16]">
                {formatCurrency(cashOnHand)} (Unchanged)
              </span>
            </div>
          </div>
          <button
            id="btn-event-perk-waived"
            type="button"
            onClick={() => onResolve(card, 'acknowledge')}
            className={`w-full ${BTN_PRIMARY}`}
          >
            Continue ($0)
          </button>
        </>
      );
    }

    switch (card.effectType) {
      case 'repair_or_credit':
        return renderPayOrDebt(1200, 150, 'New Total Debt');

      case 'transmission_repair':
        return renderPayOrDebt(1500, 180, 'New Total Debt');

      case 'urgent_care_bill':
        return renderPayOrDebt(750, 95, 'Medical Credit');

      case 'hazard_shop_scanner':
        return renderPayOrDebt(850, 110, 'Tool Truck Credit');

      case 'hazard_dot_tire_fee':
        return renderPayOrDebt(800, 100, 'Fleet Tire Credit');

      case 'maintenance_surge': {
        const bill = computeMaintenanceSurge(assets);
        return renderPayOrDebt(bill, Math.round(bill * 0.1), 'Credit Line');
      }

      case 'tax_or_skip_payday':
        return renderPayOrSkipPayday(800);

      case 'insurance_deductible':
        return renderPayOrSkipPayday(900);

      case 'shipping_moving_fee':
        return renderPayOrSkipPayday(650);

      case 'hazard_unsold_inventory':
        return renderPayOrSkipPayday(750);

      case 'hazard_nurse_ceu_shift': {
        const canPay = cashOnHand >= 550;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-2 text-xs mb-4">
              <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                Impact Preview
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Option A (Pay $550 + Double Shift)
                </span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    canPay ? 'text-[#b91c1c]' : 'text-[#b91c1c]'
                  }`}
                >
                  {canPay
                    ? `${formatCurrency(cashOnHand - 550)} · -12 Mood`
                    : 'Insufficient Cash'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Option B (Unpaid CEU Days)
                </span>
                <span className="font-mono font-bold tabular-nums text-[#92400e]">
                  Skip Next Payday · -4 Mood
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-event-nurse-pay"
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Pay $550 (-12 Mood)
              </button>
              <button
                id="btn-event-nurse-skip"
                type="button"
                onClick={() => onResolve(card, 'skip_payday')}
                className={BTN_SECONDARY}
              >
                Skip Payday (-4 Mood)
              </button>
            </div>
          </>
        );
      }

      case 'stock_split':
      case 'reverse_stock_split': {
        const snap = card.splitSnapshot;
        const isPositive = card.effectType === 'stock_split';
        const ownsShares = Boolean(snap && snap.beforeShares > 0);
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-2 text-xs mb-4">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#d6c3a5]">
                <div className="min-w-0">
                  <div className="font-mono font-extrabold text-sm text-[#1f1b16]">
                    {snap?.ticker ?? 'STOCK'}{' '}
                    <span className="font-sans font-semibold text-xs text-[#5c4e3e]">
                      · {snap?.stockName ?? 'Market Ticker'}
                    </span>
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full font-mono text-[11px] font-extrabold border ${
                    isPositive
                      ? 'bg-[#edf8f2] border-[#8ecba8] text-[#0f764a]'
                      : 'bg-[#fef2f2] border-[#e7a6a6] text-[#b91c1c]'
                  }`}
                >
                  {isPositive ? '2× Value' : '0.5× Value'}
                </span>
              </div>

              {ownsShares && snap ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#5c4e3e]">Holding Value</span>
                    <span className="font-mono font-bold tabular-nums text-[#1f1b16] flex items-center gap-1">
                      {formatCurrency(snap.beforeValue)}
                      <ArrowRight className="w-3 h-3 opacity-50" />
                      <span className={isPositive ? 'text-[#0f764a]' : 'text-[#b91c1c]'}>
                        {formatCurrency(snap.afterValue)}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#5c4e3e]">Shares Held</span>
                    <span className="font-mono font-bold tabular-nums text-[#1f1b16]">
                      {snap.beforeShares} sh → {snap.afterShares} sh
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-dashed border-[#d6c3a5]">
                    <span className="font-semibold text-[#2c241b]">Net Value Change</span>
                    <span
                      className={`px-2 py-0.5 rounded-lg font-mono font-extrabold tabular-nums ${
                        isPositive
                          ? 'bg-[#edf8f2] text-[#0f764a]'
                          : 'bg-[#fef2f2] text-[#b91c1c]'
                      }`}
                    >
                      {formatCurrency(snap.netDelta, { signed: true })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#5c4e3e]">Updated Net Worth</span>
                    <span className="font-mono font-bold tabular-nums text-[#1f1b16]">
                      {formatCurrency(financials.netWorth)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-xs font-semibold text-[#5c4e3e] py-1">
                  You don&apos;t own any shares of{' '}
                  <strong className="text-[#1f1b16]">{snap?.ticker ?? 'this stock'}</strong>{' '}
                  — no change to your portfolio.
                </div>
              )}
            </div>

            <button
              id="btn-event-split-continue"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${isPositive ? BTN_PRIMARY : BTN_SECONDARY}`}
            >
              Continue
            </button>
          </>
        );
      }

      case 'side_bonus':
        return renderInstantCashWindfall(
          1500,
          classPerk?.bonusCash ?? 0,
          classPerk?.badgeText,
          classPerk?.reason
        );

      case 'cashback_windfall':
        return renderInstantCashWindfall(1100);

      case 'hustle_overtime':
        return renderInstantCashWindfall(
          900,
          classPerk?.bonusCash ?? 0,
          classPerk?.badgeText,
          classPerk?.reason
        );

      case 'hustle_side_delivery':
        return renderInstantCashWindfall(
          700,
          classPerk?.bonusCash ?? 0,
          classPerk?.badgeText,
          classPerk?.reason
        );

      case 'hustle_consulting':
        return renderInstantCashWindfall(1400);

      case 'vacancy_spike': {
        const shielded = cashOnHand >= VACANCY_RESERVE_THRESHOLD;
        const passiveAfter = Math.max(0, financials.grossPassiveIncome - 200);
        return (
          <>
            {shielded ? (
              <div className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] mb-4 flex items-start gap-2 text-xs text-[#0f764a]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Cash Reserve Shield Active!</strong> Your Cash on Hand
                  ({formatCurrency(cashOnHand)}) is $2,000 or more, so this
                  vacancy spike is completely ignored.
                </div>
              </div>
            ) : (
              <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
                <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                  Impact Preview (Next 3 Turns)
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-[#5c4e3e]">
                    Passive Income
                  </span>
                  <span className="font-mono font-bold text-[#b91c1c] flex items-center gap-1">
                    {formatCurrency(financials.passiveIncome)}
                    <ArrowRight className="w-3 h-3 opacity-50" />
                    {formatCurrency(passiveAfter)}/mo
                  </span>
                </div>
                <p className="text-[10.5px] font-semibold text-[#5c4e3e]">
                  Keep $2,000+ cash on hand in future turns to shield against
                  vacancy spikes.
                </p>
              </div>
            )}

            <button
              id="btn-event-continue"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_PRIMARY}`}
            >
              {shielded ? 'Nice! Continue' : 'Accept Vacancy Impact'}
            </button>
          </>
        );
      }

      case 'rate_bump':
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 border-[#dfb25b] bg-[#fdf5e6] text-xs text-[#7c4a03] mb-4">
              Your next purchased deal (Small or Big) will require{' '}
              <strong>+25% more Cash Needed</strong> upfront. Passing on deals
              keeps the modifier active until your next purchase.
            </div>
            <button
              id="btn-event-continue"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_AMBER}`}
            >
              Got It
            </button>
          </>
        );

      case 'market_credit_crunch': {
        const shielded = cashOnHand >= 3000;
        return (
          <>
            {shielded ? (
              <div className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] mb-4 flex items-start gap-2 text-xs text-[#0f764a]">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Prime Borrower Shield!</strong> Holding{' '}
                  {formatCurrency(cashOnHand)} ($3,000+ cash) qualifies you for
                  standard terms — Credit Crunch skipped.
                </div>
              </div>
            ) : (
              <div className="modal-inner-box rounded-2xl p-3 border-[#dfb25b] bg-[#fdf5e6] text-xs text-[#7c4a03] mb-4">
                Cash is below $3,000: your next financed/business deal requires{' '}
                <strong>+25% more Cash Needed</strong> upfront.
              </div>
            )}
            <button
              id="btn-event-continue"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_PRIMARY}`}
            >
              {shielded ? 'Nice! Continue' : 'Got It'}
            </button>
          </>
        );
      }

      case 'market_rate_cut':
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] text-xs text-[#0f764a] mb-4">
              <strong>-20% Down Payment Discount</strong> activated for your
              next Small or Big Deal purchase (and clears any active +25% Rate
              Bump).
            </div>
            <button
              id="btn-event-continue"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_PRIMARY}`}
            >
              Lock In -20% Discount
            </button>
          </>
        );

      case 'hot_market_offer':
      case 'market_premium_buyer': {
        const multiplier =
          card.effectType === 'market_premium_buyer' ? 1.35 : 1.25;
        const pctLabel = Math.round(multiplier * 100);
        const eligibleAssets =
          card.effectType === 'market_premium_buyer'
            ? assets.filter((a) => !a.stockTicker)
            : assets;

        if (eligibleAssets.length === 0) {
          return (
            <>
              <div className="modal-inner-box rounded-2xl p-3 text-xs font-semibold text-[#5c4e3e] mb-4">
                No eligible assets owned yet, so this buyer offer passes with{' '}
                <strong>+$0</strong>.
              </div>
              <button
                id="btn-event-continue"
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={`w-full ${BTN_SECONDARY}`}
              >
                Continue
              </button>
            </>
          );
        }

        return (
          <>
            <div className="space-y-2 mb-3 max-h-[220px] overflow-y-auto thin-scroll pr-0.5">
              {eligibleAssets.map((asset) => {
                const sale = computeAssetSalePreview(
                  asset,
                  liabilities,
                  multiplier
                );
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() =>
                      onResolve(card, { type: 'sell_asset', assetId: asset.id })
                    }
                    className="w-full text-left modal-inner-box rounded-2xl p-3 hover:border-[#0f764a] active:scale-[0.99] transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-extrabold text-[#1f1b16] truncate">
                        {asset.title}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#0f764a] shrink-0">
                        Net {formatCurrency(sale.netCashProceeds, { signed: true })}
                      </span>
                    </div>
                    <div className="text-[10.5px] font-mono font-semibold text-[#5c4e3e]">
                      {pctLabel}% Offer {formatCurrency(sale.salePrice)} − Debt{' '}
                      {formatCurrency(sale.remainingDebt)} · Loses{' '}
                      {formatShareCurrency(sale.cashFlowRemoved)}/mo passive
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              id="btn-event-keep-assets"
              type="button"
              onClick={() => onResolve(card, 'pass')}
              className={`w-full ${BTN_SECONDARY}`}
            >
              Keep My Assets (Pass Offer)
            </button>
          </>
        );
      }

      case 'credit_card_promo': {
        if (!creditCardLiability || creditCardLiability.balance <= 0) {
          return (
            <>
              <div className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] text-xs text-[#0f764a] mb-4">
                You have <strong>$0 Credit Card debt</strong> — already free of
                card payments!
              </div>
              <button
                id="btn-event-continue"
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={`w-full ${BTN_PRIMARY}`}
              >
                Continue
              </button>
            </>
          );
        }

        const payAmount = Math.min(2000, creditCardLiability.balance);
        const newBalance = Math.max(0, creditCardLiability.balance - payAmount);
        const isFull = newBalance === 0;
        const expenseCut = isFull
          ? creditCardLiability.monthlyExpense
          : Math.min(creditCardLiability.monthlyExpense, 80);
        const canPay = cashOnHand >= payAmount;
        const cashAfterPayment = cashOnHand - payAmount;

        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                Impact Preview
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Current CC Balance
                </span>
                <span className="font-mono font-bold tabular-nums text-[#b91c1c]">
                  {formatCurrency(creditCardLiability.balance)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  New CC Balance After Promo
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0f764a]">
                  {formatCurrency(newBalance)}
                  {isFull && ' (Paid Off!)'}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-1 border-t border-dashed border-[#d6c3a5]">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash Payment
                </span>
                <span className="font-mono font-bold tabular-nums text-[#1f1b16]">
                  {formatCurrency(payAmount)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash After Payment
                </span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    canPay
                      ? 'text-[#1f1b16]'
                      : 'text-[#b91c1c]'
                  }`}
                >
                  {canPay
                    ? formatCurrency(cashAfterPayment)
                    : `Insufficient (Need ${formatCurrency(payAmount - cashOnHand)} more)`}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-1 border-t border-dashed border-[#d6c3a5]">
                <span className="font-semibold text-[#5c4e3e]">
                  Permanent Expense Cut
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0f764a]">
                  -{formatCurrency(expenseCut)}/mo
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#2c241b]">
                  Next Payday
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0f764a] flex items-center gap-1">
                  {formatCurrency(financials.nextPayday, { signed: true })}
                  <ArrowRight className="w-3 h-3 opacity-50" />
                  {formatCurrency(financials.nextPayday + expenseCut, {
                    signed: true,
                    suffix: '/mo',
                  })}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-event-pass"
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={BTN_SECONDARY}
              >
                Skip Promo
              </button>
              <button
                id="btn-event-pay-promo"
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Pay {formatCurrency(payAmount)}
              </button>
            </div>
          </>
        );
      }

      case 'auto_loan_refi': {
        if (!carLoanLiability || carLoanLiability.monthlyExpense <= 0) {
          return (
            <>
              <div className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] text-xs text-[#0f764a] mb-4">
                You have <strong>$0 Auto Loan debt</strong> — already free of
                vehicle payments!
              </div>
              <button
                id="btn-event-continue"
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={`w-full ${BTN_PRIMARY}`}
              >
                Continue
              </button>
            </>
          );
        }

        const cut = Math.min(90, carLoanLiability.monthlyExpense);
        const canPay = cashOnHand >= 400;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                Impact Preview
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Current {carLoanLiability.name}
                </span>
                <span className="font-mono font-bold text-[#b91c1c]">
                  {formatCurrency(carLoanLiability.balance)} (
                  {formatCurrency(carLoanLiability.monthlyExpense)}/mo)
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Refi Fee / Cash After
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  $400 → {canPay ? formatCurrency(cashOnHand - 400) : 'Insufficient'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Next Payday
                </span>
                <span className="font-mono font-bold text-[#0f764a]">
                  {formatCurrency(financials.nextPayday, { signed: true })} →{' '}
                  {formatCurrency(financials.nextPayday + cut, {
                    signed: true,
                    suffix: '/mo',
                  })}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={BTN_SECONDARY}
              >
                Skip Refi
              </button>
              <button
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Refi ($400)
              </button>
            </div>
          </>
        );
      }

      case 'subscription_audit': {
        const canPay = cashOnHand >= 250;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                Impact Preview
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Setup / Switching Fee
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  $250 ({canPay ? `Cash → ${formatCurrency(cashOnHand - 250)}` : 'Insufficient'})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Next Payday
                </span>
                <span className="font-mono font-bold text-[#0f764a]">
                  {formatCurrency(financials.nextPayday, { signed: true })} →{' '}
                  {formatCurrency(financials.nextPayday + 100, {
                    signed: true,
                    suffix: '/mo',
                  })}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={BTN_SECONDARY}
              >
                Skip
              </button>
              <button
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Audit ($250 → -$100/mo)
              </button>
            </div>
          </>
        );
      }

      case 'inflation_bump': {
        const canPay = cashOnHand >= 1000;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                Impact Preview
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Lock Bulk Discounts ($1,000)
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  {canPay ? `Cash → ${formatCurrency(cashOnHand - 1000)}` : 'Insufficient'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Absorb +$100/mo Inflation
                </span>
                <span className="font-mono font-bold text-[#b91c1c]">
                  Payday → {formatCurrency(financials.nextPayday - 100, { signed: true })}/mo
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Lock Discounts ($1,000)
              </button>
              <button
                type="button"
                onClick={() => onResolve(card, 'acknowledge')}
                className={BTN_DANGER}
              >
                Accept +$100/mo
              </button>
            </div>
          </>
        );
      }

      case 'family_note_opportunity': {
        const canPay = cashOnHand >= 1000;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                Impact Preview
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash After Investing $1,000
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  {canPay ? formatCurrency(cashOnHand - 1000) : 'Insufficient'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Passive Income Added
                </span>
                <span className="font-mono font-bold text-[#0f764a]">
                  +$65/mo (Family Note)
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={BTN_SECONDARY}
              >
                Decline ($0)
              </button>
              <button
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Fund $1,000 (+$65/mo)
              </button>
            </div>
          </>
        );
      }

      case 'boom_quarter':
      case 'market_bull_rally': {
        const pct = card.effectType === 'market_bull_rally' ? 0.3 : 0.2;
        const bonus = Math.round(financials.passiveIncome * pct);
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  {Math.round(pct * 100)}% of Passive ({formatCurrency(financials.passiveIncome)})
                </span>
                <span className="font-mono font-bold text-[#0f764a] flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  +{formatCurrency(bonus)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash on Hand
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  {formatCurrency(cashOnHand)} → {formatCurrency(cashOnHand + bonus)}
                </span>
              </div>
            </div>
            <button
              id="btn-event-collect"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_PRIMARY}`}
            >
              {bonus > 0 ? `Collect +${formatCurrency(bonus)}` : 'Continue'}
            </button>
          </>
        );
      }

      case 'market_special_dividend': {
        const { totalBonus, totalShares } = computeSpecialStockDividend(assets);
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Owned Stock Shares
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  {totalShares} sh
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Special Cash Payout
                </span>
                <span className="font-mono font-bold text-[#0f764a]">
                  +{formatCurrency(totalBonus)}
                </span>
              </div>
            </div>
            <button
              id="btn-event-collect"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_PRIMARY}`}
            >
              {totalBonus > 0 ? `Collect +${formatCurrency(totalBonus)}` : 'Continue'}
            </button>
          </>
        );
      }

      case 'market_rent_growth': {
        const nonStocks = assets.filter((a) => !a.stockTicker);
        const totalBoost = nonStocks.length * 75;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Eligible Property / Business Assets
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  {nonStocks.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Permanent Passive Boost
                </span>
                <span className="font-mono font-bold text-[#0f764a]">
                  +{formatCurrency(totalBoost)}/mo
                </span>
              </div>
            </div>
            <button
              id="btn-event-continue"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_PRIMARY}`}
            >
              {totalBoost > 0 ? `Apply +${formatCurrency(totalBoost)}/mo` : 'Continue'}
            </button>
          </>
        );
      }

      case 'hustle_skill_upgrade': {
        const canPay = cashOnHand >= 1200;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Tuition Cost / Cash After
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  $1,200 → {canPay ? formatCurrency(cashOnHand - 1200) : 'Insufficient'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Permanent Payday Boost
                </span>
                <span className="font-mono font-bold text-[#0f764a]">
                  {formatCurrency(financials.nextPayday, { signed: true })} →{' '}
                  {formatCurrency(financials.nextPayday + 350, {
                    signed: true,
                    suffix: '/mo',
                  })}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={BTN_SECONDARY}
              >
                Pass
              </button>
              <button
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Upgrade ($1,200)
              </button>
            </div>
          </>
        );
      }

      case 'hustle_margin_boost':
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 border-[#8ecba8] bg-[#edf8f2] mb-4 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0f764a]">
                Next Payday
              </span>
              <span className="font-mono font-bold text-[#0f764a] flex items-center gap-1">
                {formatCurrency(financials.nextPayday, { signed: true })}
                <ArrowRight className="w-3 h-3 opacity-60" />
                {formatCurrency(financials.nextPayday + 200, {
                  signed: true,
                  suffix: '/mo',
                })}
              </span>
            </div>
            <button
              id="btn-event-collect"
              type="button"
              onClick={() => onResolve(card, 'acknowledge')}
              className={`w-full ${BTN_PRIMARY}`}
            >
              Claim +$200/mo Raise
            </button>
          </>
        );

      case 'hustle_gear_flip': {
        const canPay = cashOnHand >= 600;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Upfront Capital Needed
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  $600 ({canPay ? 'Available' : 'Need more cash'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash After Immediate Flip
                </span>
                <span className="font-mono font-bold text-[#0f764a]">
                  {formatCurrency(cashOnHand)} → {formatCurrency(cashOnHand + 750)} (+$750 net)
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={BTN_SECONDARY}
              >
                Pass
              </button>
              <button
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_PRIMARY}
              >
                Flip for +$750 Net
              </button>
            </div>
          </>
        );
      }

      case 'charity_fast_track': {
        const donation = computeCharityDonation(financials.totalIncome);
        const canPay = cashOnHand >= donation;
        return (
          <>
            <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-4">
              <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
                Impact Preview
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  10% Income Donation
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  {formatCurrency(donation)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash After Donation
                </span>
                <span className="font-mono font-bold text-[#1f1b16]">
                  {canPay ? formatCurrency(cashOnHand - donation) : 'Insufficient Cash'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-[#5c4e3e]">
                  Fast-Track Perk
                </span>
                <span className="font-mono font-bold text-[#9d174d]">
                  Roll 2 Dice (2–12) × 3 turns
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-charity-pass"
                type="button"
                onClick={() => onResolve(card, 'pass')}
                className={BTN_SECONDARY}
              >
                Pass
              </button>
              <button
                id="btn-charity-donate"
                type="button"
                disabled={!canPay}
                onClick={() => onResolve(card, 'pay_cash')}
                className={BTN_CHARITY}
              >
                Donate {formatCurrency(donation)}
              </button>
            </div>
          </>
        );
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-[35] flex items-center justify-center p-3.5 pb-[112px] bg-black/50 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter w-full max-w-[420px] max-h-[calc(100dvh-128px)] overflow-y-auto thin-scroll modal-wood-card rounded-3xl p-4">
        <div className="flex items-start gap-3 mb-3">
          <div
            aria-hidden="true"
            className={`modal-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 mt-0.5 ${tagStyle.medallionClasses}`}
          >
            <EventMedallionIcon card={card} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${tagStyle.classes}`}
              >
                <TagIcon className="w-3 h-3" />
                {card.tag}
              </span>
              {card.forProfileId && (
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#fef3c7] border border-[#d6a94e] text-[#92400e]">
                  <AlertTriangle className="w-3 h-3" />
                  Class Watch-Out
                </span>
              )}
            </div>
            <h2
              id="event-modal-title"
              className="font-display text-[26px] font-bold tracking-tight text-[#1f1b16] leading-[1.12]"
            >
              {card.title}
            </h2>
          </div>
        </div>

        <p className="text-xs font-semibold text-[#3f3428] leading-relaxed mb-3.5">
          {card.description}
        </p>

        {renderBody()}
      </div>
    </div>
  );
}
