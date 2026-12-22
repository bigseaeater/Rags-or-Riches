import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { VACANCY_MONTHLY_PENALTY } from '../data/gameData';
import type {
  FinancialSnapshot,
  OwnedAsset,
  StockDealCard,
  StockPriceVariant,
} from '../types/game';
import { formatCurrency, formatShareCurrency } from '../utils/finance';

interface StockDealModalProps {
  card: StockDealCard;
  cashOnHand: number;
  vacancyTurnsLeft: number;
  ownedPosition: OwnedAsset | null;
  financials: FinancialSnapshot;
  onBuyShares: (card: StockDealCard, shares: number) => void;
  onSellShares: (card: StockDealCard, shares: number) => void;
  onPass: () => void;
}

const VARIANT_STYLES: Record<
  StockPriceVariant,
  { pill: string; dot: string; text: string }
> = {
  crash: {
    pill: 'bg-[#e3f5ec] text-[#0f764a] border-[#86c9a5]',
    dot: 'bg-[#0f764a]',
    text: 'text-[#0f764a]',
  },
  bargain: {
    pill: 'bg-[#e8f6ee] text-[#0f764a] border-[#96cfa9]',
    dot: 'bg-[#0f764a]',
    text: 'text-[#0f764a]',
  },
  regular: {
    pill: 'bg-[#f1e9dc] text-[#4a3e30] border-[#cbb799]',
    dot: 'bg-[#5c4e3e]',
    text: 'text-[#2c241b]',
  },
  high: {
    pill: 'bg-[#fdf1d6] text-[#92400e] border-[#dfb25b]',
    dot: 'bg-[#b45309]',
    text: 'text-[#92400e]',
  },
  euphoria: {
    pill: 'bg-[#fde8e8] text-[#b91c1c] border-[#e5a3a3]',
    dot: 'bg-[#b91c1c]',
    text: 'text-[#b91c1c]',
  },
};

export function StockDealModal({
  card,
  cashOnHand,
  vacancyTurnsLeft,
  ownedPosition,
  financials,
  onBuyShares,
  onSellShares,
  onPass,
}: StockDealModalProps) {
  const maxAffordable = Math.floor(cashOnHand / card.currentPrice);
  const ownedShares = ownedPosition?.shares ?? 0;
  const hasPosition = ownedShares > 0;

  const [mode, setMode] = useState<'buy' | 'sell'>('buy');
  const [buyQtyRaw, setBuyQtyRaw] = useState<number>(() =>
    maxAffordable > 0 ? Math.max(1, Math.min(maxAffordable, Math.floor(maxAffordable * 0.5) || 1)) : 0
  );
  const [sellQtyRaw, setSellQtyRaw] = useState<number>(() => ownedShares);

  // Clamp quantities safely if player pays debt in Balance Sheet mid-modal
  const buyQty =
    maxAffordable === 0 ? 0 : Math.max(1, Math.min(maxAffordable, buyQtyRaw || 1));
  const sellQty =
    ownedShares === 0 ? 0 : Math.max(1, Math.min(ownedShares, sellQtyRaw || ownedShares));

  const variantStyle = VARIANT_STYLES[card.variant];
  const rangeSpan = Math.max(1, card.rangeMax - card.rangeMin);
  const rangePct = Math.min(
    100,
    Math.max(0, ((card.currentPrice - card.rangeMin) / rangeSpan) * 100)
  );

  // Position stats when already owned
  const avgCost =
    ownedPosition && ownedShares > 0
      ? ownedPosition.avgCostPerShare ?? ownedPosition.costBasis / ownedShares
      : 0;
  const positionMarketValue = ownedShares * card.currentPrice;
  const unrealizedPL =
    ownedPosition ? positionMarketValue - ownedPosition.costBasis : 0;

  // Buy preview math
  const buyTotalCost = buyQty * card.currentPrice;
  const buyCashAfter = cashOnHand - buyTotalCost;
  const buyDividendAdded = Number((buyQty * card.monthlyDividend).toFixed(2));
  const buyGrossPassiveAfter = Math.round(
    financials.grossPassiveIncome + buyDividendAdded
  );
  const buyVacancyPenalty =
    vacancyTurnsLeft > 0 && buyGrossPassiveAfter > 0
      ? Math.min(buyGrossPassiveAfter, VACANCY_MONTHLY_PENALTY)
      : 0;
  const buyPassiveAfter = Math.max(0, buyGrossPassiveAfter - buyVacancyPenalty);
  const buyPaydayAfter =
    financials.jobIncome + buyPassiveAfter - financials.totalExpenses;

  // Sell preview math
  const sellProceeds = sellQty * card.currentPrice;
  const sellCostBasisSold = Math.round(avgCost * sellQty);
  const sellRealizedPL = sellProceeds - sellCostBasisSold;
  const sellCashAfter = cashOnHand + sellProceeds;
  const sellDividendLost = Number((sellQty * card.monthlyDividend).toFixed(2));
  const sellGrossPassiveAfter = Math.max(
    0,
    Math.round(financials.grossPassiveIncome - sellDividendLost)
  );
  const sellVacancyPenalty =
    vacancyTurnsLeft > 0 && sellGrossPassiveAfter > 0
      ? Math.min(sellGrossPassiveAfter, VACANCY_MONTHLY_PENALTY)
      : 0;
  const sellPassiveAfter = Math.max(0, sellGrossPassiveAfter - sellVacancyPenalty);
  const sellPaydayAfter =
    financials.jobIncome + sellPassiveAfter - financials.totalExpenses;

  const buyPresets = [
    { label: '1', value: Math.min(maxAffordable, 1) },
    { label: '25%', value: Math.max(1, Math.floor(maxAffordable * 0.25)) },
    { label: '50%', value: Math.max(1, Math.floor(maxAffordable * 0.5)) },
    { label: 'MAX', value: maxAffordable },
  ];

  const sellPresets = [
    { label: '25%', value: Math.max(1, Math.floor(ownedShares * 0.25)) },
    { label: '50%', value: Math.max(1, Math.floor(ownedShares * 0.5)) },
    { label: 'ALL', value: ownedShares },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stock-modal-title"
      className="fixed inset-0 z-[35] flex items-center justify-center p-3.5 pb-[112px] bg-black/50 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[420px] max-h-[calc(100dvh-128px)] overflow-y-auto thin-scroll rounded-3xl p-4">
        {/* Header: Circular Stock Medallion + Bold Fredoka Ticker & Name */}
        <div className="flex items-start gap-3 mb-3">
          <div
            aria-hidden="true"
            className="modal-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 mt-0.5 bg-gradient-to-br from-[#dff3f8] to-[#bce2ee] border-[#78b8cd] text-[#0c5d7a]"
          >
            <TrendingUp className="w-6 h-6 stroke-[2.2]" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span
                id="stock-ticker-symbol"
                className="font-display text-[26px] font-bold tracking-tight text-[#1f1b16] leading-none"
              >
                {card.ticker}
              </span>
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#faf6ef] border border-[#8ec7d4] text-[#0c5d7a]">
                {card.stockType}
              </span>
            </div>
            <h2
              id="stock-modal-title"
              className="font-display text-[17px] font-semibold text-[#5c4e3e] leading-tight"
            >
              {card.name}
            </h2>
          </div>
        </div>

        {/* Clean Price + Range + Dividend Strip */}
        <div className="modal-inner-box rounded-2xl p-3 mb-2.5">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <span
                id="stock-current-price"
                className="font-mono text-2xl font-extrabold tabular-nums text-[#1f1b16] leading-none"
              >
                {formatShareCurrency(card.currentPrice)}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${variantStyle.pill}`}
              >
                {card.variant === 'bargain' || card.variant === 'crash' ? (
                  <TrendingDown className="w-3 h-3" />
                ) : card.variant === 'high' || card.variant === 'euphoria' ? (
                  <TrendingUp className="w-3 h-3" />
                ) : null}
                {card.variantLabel}
              </span>
            </div>

            <div className="text-right">
              <div className="text-[9.5px] font-bold uppercase tracking-wide text-[#5c4e3e]">
                Dividend
              </div>
              <div className="font-mono text-xs font-extrabold tabular-nums text-[#0f764a]">
                {card.monthlyDividend > 0
                  ? `${formatShareCurrency(card.monthlyDividend, { alwaysCents: true })}/mo`
                  : '$0/mo'}
              </div>
            </div>
          </div>

          {/* Visual Trading Range Bar */}
          <div>
            <div className="flex items-center justify-between text-[10px] font-semibold text-[#5c4e3e] mb-1">
              <span>
                Typical Range:{' '}
                <strong className="font-mono text-[#1f1b16] tabular-nums">
                  {formatShareCurrency(card.rangeMin)} – {formatShareCurrency(card.rangeMax)}
                </strong>
              </span>
              <span className="font-mono text-[9.5px] text-[#5c4e3e]">per share</span>
            </div>
            <div className="relative h-1.5 w-full rounded-full bg-[#dfd1bc]">
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-[#faf6ef] shadow-sm ${variantStyle.dot}`}
                style={{ left: `${rangePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Short 1-2 Sentence Price Story */}
        <p
          id="stock-price-story"
          className="text-xs font-semibold text-[#3f3428] leading-relaxed mb-3 px-0.5"
        >
          {card.priceStory}
        </p>

        {/* Existing Holdings Banner + Sell Existing Shares Toggle */}
        {hasPosition && (
          <div className="modal-inner-box rounded-2xl p-2.5 mb-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] font-extrabold text-[#0f764a]">
                You own {ownedShares} {card.ticker} sh (Avg {formatShareCurrency(avgCost)})
              </div>
              <div className="font-mono text-[10px] font-semibold text-[#5c4e3e] tabular-nums">
                Value {formatCurrency(positionMarketValue)} · P/L{' '}
                <strong
                  className={
                    unrealizedPL >= 0 ? 'text-[#0f764a]' : 'text-[#b91c1c]'
                  }
                >
                  {formatCurrency(unrealizedPL, { signed: true })}
                </strong>
              </div>
            </div>

            <button
              id="btn-sell-existing-shares"
              type="button"
              onClick={() => {
                if (mode === 'buy') {
                  setSellQtyRaw(ownedShares);
                  setMode('sell');
                } else {
                  setMode('buy');
                }
              }}
              className={`shrink-0 min-h-[34px] px-2.5 py-1.5 rounded-xl text-[10.5px] font-extrabold inline-flex items-center gap-1 border-b-2 transition active:translate-y-[1px] cursor-pointer ${
                mode === 'sell'
                  ? 'bg-[#2c241b] border-[#1f1b16] text-white'
                  : 'bg-gradient-to-b from-[#f6c445] to-[#e09f1f] border-[#946308] text-[#1f1b16]'
              }`}
            >
              <ArrowUpDown className="w-3 h-3" />
              <span>{mode === 'sell' ? 'Buy More' : 'Sell Existing Shares'}</span>
            </button>
          </div>
        )}

        {/* Share Quantity Slider (Buy OR Sell Mode) */}
        <div className="modal-inner-box rounded-2xl p-3 mb-3">
          {mode === 'buy' ? (
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-extrabold text-[#2c241b]">
                  Shares to Buy
                </span>
                <span className="font-mono font-extrabold text-[#1f1b16] tabular-nums">
                  {buyQty} sh{' '}
                  <span className="font-semibold text-[#5c4e3e]">
                    / {maxAffordable} max
                  </span>
                </span>
              </div>

              {maxAffordable > 0 ? (
                <>
                  <input
                    id="stock-share-slider"
                    type="range"
                    min={1}
                    max={maxAffordable}
                    step={1}
                    value={buyQty}
                    onChange={(e) => setBuyQtyRaw(Number(e.target.value))}
                    aria-label="Share quantity to buy"
                    className="w-full accent-[#0f764a] cursor-pointer mb-2"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {buyPresets.map((preset) => {
                      const active = buyQty === preset.value;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setBuyQtyRaw(preset.value)}
                          className={`py-1 rounded-xl text-[10.5px] font-extrabold border transition cursor-pointer ${
                            active
                              ? 'bg-[#0f764a] border-[#0a5233] text-white'
                              : 'bg-[#f1e9dc] border-[#d6c3a5] text-[#2c241b] hover:bg-[#e8dcc9]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="rounded-xl px-3 py-2 bg-[#fdf2f2] border border-[#e5a3a3] text-[11px] font-bold text-[#b91c1c]">
                  Need {formatCurrency(card.currentPrice - cashOnHand)} more cash
                  to buy 1 share.
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-extrabold text-[#92400e]">
                  Shares to Sell
                </span>
                <span className="font-mono font-extrabold text-[#1f1b16] tabular-nums">
                  {sellQty} sh{' '}
                  <span className="font-semibold text-[#5c4e3e]">
                    / {ownedShares} owned
                  </span>
                </span>
              </div>

              <input
                id="stock-sell-slider"
                type="range"
                min={1}
                max={ownedShares}
                step={1}
                value={sellQty}
                onChange={(e) => setSellQtyRaw(Number(e.target.value))}
                aria-label="Share quantity to sell"
                className="w-full accent-[#b45309] cursor-pointer mb-2"
              />
              <div className="grid grid-cols-3 gap-1.5">
                {sellPresets.map((preset) => {
                  const active = sellQty === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setSellQtyRaw(preset.value)}
                      className={`py-1 rounded-xl text-[10.5px] font-extrabold border transition cursor-pointer ${
                        active
                          ? 'bg-[#e09f1f] border-[#946308] text-[#1f1b16]'
                          : 'bg-[#f1e9dc] border-[#d6c3a5] text-[#2c241b] hover:bg-[#e8dcc9]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Live Impact Preview */}
        <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-3.5">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#2c241b]">
            Live Impact Preview ({mode === 'buy' ? 'Buy' : 'Sell'})
          </div>

          {mode === 'buy' ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Total Cost ({buyQty} × {formatShareCurrency(card.currentPrice)})
                </span>
                <span className="font-mono font-extrabold tabular-nums text-[#1f1b16]">
                  {formatCurrency(buyTotalCost)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash on Hand
                </span>
                <span className="font-mono font-bold tabular-nums flex items-center gap-1 text-[#1f1b16]">
                  {formatCurrency(cashOnHand)}
                  <ArrowRight className="w-3 h-3 text-[#5c4e3e]" />
                  <strong>{formatCurrency(buyCashAfter)}</strong>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Monthly Dividend
                </span>
                <span
                  className={`font-mono font-extrabold tabular-nums ${
                    buyDividendAdded > 0 ? 'text-[#0f764a]' : 'text-[#5c4e3e]'
                  }`}
                >
                  {buyDividendAdded > 0
                    ? `${formatShareCurrency(buyDividendAdded, { signed: true, suffix: '/mo' })}`
                    : '$0/mo (Growth)'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#d6c3a5]">
                <span className="font-bold text-[#2c241b]">Next Payday</span>
                <span className="font-mono font-extrabold tabular-nums text-[#0f764a] flex items-center gap-1">
                  {formatCurrency(financials.nextPayday, { signed: true })}
                  <ArrowRight className="w-3 h-3 text-[#5c4e3e]" />
                  {formatCurrency(buyPaydayAfter, { signed: true, suffix: '/mo' })}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Sale Proceeds ({sellQty} × {formatShareCurrency(card.currentPrice)})
                </span>
                <span className="font-mono font-extrabold tabular-nums text-[#0f764a]">
                  +{formatCurrency(sellProceeds)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Realized Profit / Loss
                </span>
                <span
                  className={`font-mono font-extrabold tabular-nums ${
                    sellRealizedPL >= 0 ? 'text-[#0f764a]' : 'text-[#b91c1c]'
                  }`}
                >
                  {formatCurrency(sellRealizedPL, { signed: true })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#5c4e3e]">
                  Cash on Hand
                </span>
                <span className="font-mono font-bold tabular-nums flex items-center gap-1 text-[#1f1b16]">
                  {formatCurrency(cashOnHand)}
                  <ArrowRight className="w-3 h-3 text-[#5c4e3e]" />
                  <strong>{formatCurrency(sellCashAfter)}</strong>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#d6c3a5]">
                <span className="font-bold text-[#2c241b]">Next Payday</span>
                <span className="font-mono font-extrabold tabular-nums text-[#1f1b16] flex items-center gap-1">
                  {formatCurrency(financials.nextPayday, { signed: true })}
                  <ArrowRight className="w-3 h-3 text-[#5c4e3e]" />
                  {formatCurrency(sellPaydayAfter, { signed: true, suffix: '/mo' })}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            id="btn-stock-pass"
            type="button"
            onClick={onPass}
            className="min-h-[46px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            Pass
          </button>

          {mode === 'buy' ? (
            <button
              id="btn-stock-buy"
              type="button"
              disabled={maxAffordable === 0 || buyQty <= 0}
              onClick={() => onBuyShares(card, buyQty)}
              className="min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] disabled:opacity-45 disabled:pointer-events-none shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
            >
              Buy {buyQty} sh ({formatCurrency(buyTotalCost)})
            </button>
          ) : (
            <button
              id="btn-stock-confirm-sell"
              type="button"
              disabled={sellQty <= 0}
              onClick={() => onSellShares(card, sellQty)}
              className="min-h-[46px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-gradient-to-b from-[#f6c445] to-[#e09f1f] hover:from-[#fad05e] hover:to-[#e9aa2a] text-[#1f1b16] border border-[#c78b14] border-b-[3px] border-b-[#946308] disabled:opacity-45 disabled:pointer-events-none shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
            >
              Sell {sellQty} sh (+{formatCurrency(sellProceeds)})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
