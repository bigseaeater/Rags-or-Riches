import { ArrowRight, ShieldAlert } from 'lucide-react';
import { TAX_AUDIT_PLAN_MONTHLY_RATE } from '../data/gameData';
import type { FinancialSnapshot } from '../types/game';
import { formatCurrency } from '../utils/finance';

interface TaxAuditModalProps {
  penalty: number;
  cashOnHand: number;
  financials: FinancialSnapshot;
  onResolve: (choice: 'pay_now' | 'payment_plan') => void;
}

export function TaxAuditModal({
  penalty,
  cashOnHand,
  financials,
  onResolve,
}: TaxAuditModalProps) {
  const canPayNow = cashOnHand >= penalty;
  const cashAfterPayment = cashOnHand - penalty;
  const monthlyPlanExpense = Math.round(penalty * TAX_AUDIT_PLAN_MONTHLY_RATE);
  const paydayAfterPlan = financials.nextPayday - monthlyPlanExpense;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tax-audit-modal-title"
      className="fixed inset-0 z-[35] flex items-center justify-center p-3.5 pb-[112px] bg-black/55 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[420px] max-h-[calc(100dvh-128px)] overflow-y-auto thin-scroll rounded-3xl p-4">
        {/* Header: Crimson Circular Medallion & Bold Fredoka Title */}
        <div className="flex items-start gap-3 mb-3">
          <div
            aria-hidden="true"
            className="modal-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 mt-0.5 bg-gradient-to-br from-[#fde4e4] to-[#f9c6c6] border-[#df8f8f] text-[#b91c1c]"
          >
            <ShieldAlert className="w-6 h-6 stroke-[2.2]" />
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#faf6ef] text-[#b91c1c] border border-[#e39e9e] mb-1">
              <ShieldAlert className="w-3 h-3" />
              Tax Audit Warning
            </span>
            <h2
              id="tax-audit-modal-title"
              className="font-display text-[28px] font-bold tracking-tight text-[#1f1b16] leading-[1.1]"
            >
              Tax Audit
            </h2>
          </div>
        </div>

        <p className="text-xs font-semibold text-[#3f3428] leading-relaxed mb-3.5">
          An audit flagged unreported income and missing receipts. Settle your
          penalty in cash now, or put it on a monthly payment plan.
        </p>

        {/* IMPACT PREVIEW Box */}
        <div className="modal-inner-box rounded-2xl p-3 space-y-2 text-xs mb-4">
          <div className="font-extrabold text-[10.5px] uppercase tracking-wider text-[#2c241b]">
            Impact Preview
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#5c4e3e]">Audit Penalty</span>
            <span
              id="tax-audit-penalty-amount"
              className="font-mono font-extrabold tabular-nums text-[#b91c1c]"
            >
              {formatCurrency(penalty)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#5c4e3e]">
              Cash After Payment
            </span>
            <span
              id="tax-audit-cash-after"
              className={`font-mono font-extrabold tabular-nums ${
                canPayNow ? 'text-[#1f1b16]' : 'text-[#b91c1c]'
              }`}
            >
              {canPayNow
                ? `${formatCurrency(cashOnHand)} → ${formatCurrency(cashAfterPayment)}`
                : `Insufficient (Need ${formatCurrency(penalty - cashOnHand)} more)`}
            </span>
          </div>

          <div className="pt-1.5 border-t border-dashed border-[#d6c3a5] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#5c4e3e]">
                Monthly Payment Plan Option (if financed)
              </span>
              <span
                id="tax-audit-plan-monthly"
                className="font-mono font-extrabold tabular-nums text-[#b91c1c] shrink-0"
              >
                +{formatCurrency(monthlyPlanExpense)}/mo
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#5c4e3e]">
                Next Payday (if financed)
              </span>
              <span className="font-mono font-extrabold tabular-nums text-[#b91c1c] flex items-center gap-1 shrink-0">
                {formatCurrency(financials.nextPayday, { signed: true })}
                <ArrowRight className="w-3 h-3 text-[#5c4e3e]" />
                {formatCurrency(paydayAfterPlan, {
                  signed: true,
                  suffix: '/mo',
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Two Clear Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            id="btn-audit-pay-now"
            type="button"
            disabled={!canPayNow}
            onClick={() => onResolve('pay_now')}
            className="min-h-[48px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] disabled:opacity-45 disabled:pointer-events-none shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            <div>Pay Penalty Now</div>
            <div className="font-mono text-[10px] font-semibold opacity-95 tabular-nums">
              {formatCurrency(penalty)} cash
            </div>
          </button>

          <button
            id="btn-audit-payment-plan"
            type="button"
            onClick={() => onResolve('payment_plan')}
            className="min-h-[48px] px-3 py-2 rounded-2xl font-extrabold text-xs bg-[#b91c1c] hover:bg-[#991b1b] text-white border border-[#841414] border-b-[3px] border-b-[#6b1010] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            <div>Put on Payment Plan</div>
            <div className="font-mono text-[10px] font-semibold opacity-95 tabular-nums">
              +{formatCurrency(monthlyPlanExpense)}/mo
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
