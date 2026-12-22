import { useState } from 'react';
import { ArrowRight, CreditCard, X } from 'lucide-react';
import type { FinancialSnapshot, Liability } from '../types/game';
import { computePaydownPreview, formatCurrency } from '../utils/finance';

interface PaydownModalProps {
  liability: Liability;
  cashOnHand: number;
  financials: FinancialSnapshot;
  onConfirmPaydown: (liabilityId: string, amount: number) => void;
  onClose: () => void;
}

export function PaydownModal({
  liability,
  cashOnHand,
  financials,
  onConfirmPaydown,
  onClose,
}: PaydownModalProps) {
  const maxPayable = Math.min(liability.balance, cashOnHand);
  const [amount, setAmount] = useState<number>(maxPayable);

  const preview = computePaydownPreview(
    liability,
    amount,
    cashOnHand,
    financials
  );

  const presets = [
    { label: '25%', value: Math.min(maxPayable, Math.round(liability.balance * 0.25)) },
    { label: '50%', value: Math.min(maxPayable, Math.round(liability.balance * 0.5)) },
    { label: 'Max', value: maxPayable },
    { label: 'Pay Full', value: liability.balance },
  ];

  const handleNumberChange = (raw: string) => {
    const parsed = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    if (Number.isNaN(parsed)) {
      setAmount(0);
    } else {
      setAmount(Math.min(maxPayable, Math.max(0, parsed)));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paydown-modal-title"
      className="fixed inset-0 z-[60] flex items-center justify-center p-3.5 bg-black/55 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[400px] rounded-3xl p-4">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="modal-medallion w-11 h-11 rounded-full shrink-0 flex items-center justify-center border-2 bg-gradient-to-br from-[#dff5ea] to-[#bce8d2] border-[#79c9a2] text-[#0f764a]"
            >
              <CreditCard className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0f764a]">
                Pay Down Liability
              </div>
              <h2
                id="paydown-modal-title"
                className="font-display text-[24px] font-bold text-[#1f1b16] leading-tight truncate"
              >
                {liability.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close paydown dialog"
            className="w-8 h-8 rounded-2xl flex items-center justify-center bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#2c241b] border border-[#c6b090] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Balance & Cash Available */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-[#5c4e3e]">
              Current Balance
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#b91c1c]">
              {formatCurrency(liability.balance)}
            </div>
            <div className="text-[10px] font-semibold text-[#5c4e3e]">
              {liability.monthlyExpense > 0
                ? `${formatCurrency(liability.monthlyExpense)}/mo expense`
                : 'Netted in asset cash flow'}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-[#5c4e3e]">
              Cash Available
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#1f1b16]">
              {formatCurrency(cashOnHand)}
            </div>
          </div>
        </div>

        {/* Amount Input + Slider + Quick Presets */}
        <div className="modal-inner-box rounded-2xl p-3 mb-3">
          <label
            htmlFor="paydown-amount-input"
            className="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#2c241b] mb-1.5"
          >
            Payment Amount
          </label>
          <div className="relative mb-2">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono font-extrabold text-sm text-[#5c4e3e]">
              $
            </span>
            <input
              id="paydown-amount-input"
              type="text"
              inputMode="numeric"
              value={amount.toLocaleString('en-US')}
              onChange={(e) => handleNumberChange(e.target.value)}
              className="w-full pl-7 pr-3 py-2 rounded-xl font-mono text-sm font-extrabold tabular-nums bg-[#fdfbf7] border border-[#cbb799] text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#0f764a]"
            />
          </div>
          {maxPayable > 0 && (
            <input
              id="paydown-amount-slider"
              type="range"
              min={0}
              max={maxPayable}
              step={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-[#0f764a] cursor-pointer mb-2"
            />
          )}

          {/* Quick Presets */}
          <div id="paydown-quick-presets" className="grid grid-cols-4 gap-1.5">
            {presets.map((preset) => {
              const disabled = preset.value > cashOnHand || preset.value <= 0;
              const active = amount === preset.value && !disabled;
              return (
                <button
                  key={preset.label}
                  type="button"
                  disabled={disabled}
                  onClick={() => setAmount(preset.value)}
                  className={`py-1.5 rounded-xl text-[11px] font-extrabold border transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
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
        </div>

        {/* Impact Preview */}
        <div className="modal-inner-box rounded-2xl p-3 space-y-1.5 text-xs mb-3.5">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#2c241b]">
            Impact Preview
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-[#5c4e3e]">
              Remaining Balance
            </span>
            <span className="font-mono font-extrabold tabular-nums text-[#1f1b16]">
              {formatCurrency(preview.remainingBalance)}
              {preview.isFullPayoff && (
                <span className="ml-1 text-[#0f764a]">(Paid Off!)</span>
              )}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-[#5c4e3e]">
              Monthly Expense Cut
            </span>
            <span className="font-mono font-extrabold tabular-nums text-[#0f764a]">
              {preview.monthlyExpenseSaved > 0
                ? `-${formatCurrency(preview.monthlyExpenseSaved)}/mo`
                : '$0/mo'}
            </span>
          </div>
          <div className="flex justify-between pt-1 border-t border-[#d6c3a5]">
            <span className="font-bold text-[#2c241b]">Next Payday</span>
            <span className="font-mono font-extrabold tabular-nums text-[#0f764a] flex items-center gap-1">
              {formatCurrency(financials.nextPayday, { signed: true })}
              <ArrowRight className="w-3 h-3 text-[#5c4e3e]" />
              {formatCurrency(preview.paydayAfter, { signed: true, suffix: '/mo' })}
            </span>
          </div>
          {liability.monthlyExpense > 0 &&
            !preview.isFullPayoff &&
            preview.monthlyExpenseSaved === 0 && (
              <p className="text-[10px] font-semibold text-[#5c4e3e] pt-1 border-t border-dashed border-[#d6c3a5]">
                Fixed installment loan: partial paydown reduces principal; pay in
                full to eliminate the {formatCurrency(liability.monthlyExpense)}/mo
                payment.
              </p>
            )}
          {liability.kind === 'financed_asset' && (
            <p className="text-[10px] font-semibold text-[#5c4e3e] pt-1 border-t border-dashed border-[#d6c3a5]">
              Reduces Total Liabilities and increases your net cash payout if you
              sell this asset.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            id="btn-confirm-paydown"
            type="button"
            disabled={preview.payAmount <= 0}
            onClick={() => {
              onConfirmPaydown(liability.id, preview.payAmount);
              onClose();
            }}
            className="min-h-[46px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] disabled:opacity-45 disabled:pointer-events-none shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            Pay {formatCurrency(preview.payAmount)}
          </button>
        </div>
      </div>
    </div>
  );
}
