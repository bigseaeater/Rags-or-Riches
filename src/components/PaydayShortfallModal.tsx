import { AlertTriangle } from 'lucide-react';
import type { Liability, OwnedAsset } from '../types/game';
import { computeAssetSalePreview, formatCurrency } from '../utils/finance';

interface PaydayShortfallModalProps {
  shortfall: number;
  assets: OwnedAsset[];
  liabilities: Liability[];
  onResolve: (
    action:
      | { type: 'bridge_loan' }
      | { type: 'sell_asset'; assetId: string }
      | { type: 'skip_restructure' }
  ) => void;
}

export function PaydayShortfallModal({
  shortfall,
  assets,
  liabilities,
  onResolve,
}: PaydayShortfallModalProps) {
  const bridgeMonthly = Math.max(1, Math.round(shortfall * 0.1));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortfall-modal-title"
      className="fixed inset-0 z-[35] flex items-center justify-center p-3.5 pb-[112px] bg-black/60 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[420px] max-h-[calc(100dvh-128px)] overflow-y-auto thin-scroll rounded-3xl p-4">
        <div className="flex items-start gap-3 mb-3">
          <div
            aria-hidden="true"
            className="modal-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 mt-0.5 bg-gradient-to-br from-[#fde4e4] to-[#fef0d4] border-[#df978f] text-[#b91c1c]"
          >
            <AlertTriangle className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#faf6ef] border border-[#e39e9e] text-[#b91c1c] mb-1">
              Cash Shortfall
            </span>
            <h2
              id="shortfall-modal-title"
              className="font-display text-[25px] font-bold leading-[1.12] text-[#1f1b16]"
            >
              Payday Shortfall ({formatCurrency(shortfall)})
            </h2>
          </div>
        </div>

        <p className="text-xs font-semibold text-[#3f3428] leading-relaxed mb-3.5">
          Your monthly expenses exceed your income, and Cash on Hand cannot drop
          below <strong>$0</strong>. Choose how to cover this{' '}
          <strong className="font-mono tabular-nums text-[#b91c1c]">{formatCurrency(shortfall)}</strong>{' '}
          shortfall:
        </p>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onResolve({ type: 'bridge_loan' })}
            className="w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl font-extrabold text-xs text-left bg-gradient-to-b from-[#f6c445] to-[#e09f1f] hover:from-[#fad05e] hover:to-[#e9aa2a] border border-[#c78b14] border-b-[3px] border-b-[#946308] text-[#1f1b16] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            <div>Take Emergency Bridge Loan ({formatCurrency(shortfall)})</div>
            <div className="text-[10.5px] font-bold text-[#2c241b]">
              Adds {formatCurrency(shortfall)} liability &amp; +
              {formatCurrency(bridgeMonthly)}/mo expense (10%/mo). Cash stays $0.
            </div>
          </button>

          {assets.length > 0 && (
            <div className="pt-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5c4e3e] mb-1.5">
                Or Liquidate an Asset (100% Cost Basis)
              </div>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto thin-scroll">
                {assets.map((asset) => {
                  const sale = computeAssetSalePreview(asset, liabilities, 1.0);
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() =>
                        onResolve({ type: 'sell_asset', assetId: asset.id })
                      }
                      className="modal-inner-box w-full text-left rounded-2xl p-2.5 border-b-[3px] border-b-[#b89770] hover:border-[#0f764a] active:translate-y-[1px] transition cursor-pointer"
                    >
                      <div className="flex justify-between text-xs font-extrabold text-[#1f1b16]">
                        <span className="truncate">{asset.title}</span>
                        <span className="font-mono tabular-nums text-[#0f764a] shrink-0">
                          +{formatCurrency(Math.max(0, sale.netCashProceeds))} cash
                        </span>
                      </div>
                      <div className="text-[10px] font-semibold text-[#5c4e3e]">
                        Removes {formatCurrency(asset.monthlyCashFlow)}/mo passive &amp;{' '}
                        {formatCurrency(sale.remainingDebt)} linked debt
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => onResolve({ type: 'skip_restructure' })}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            Skip Payday Cycle (Hold Cash at $0)
          </button>
        </div>
      </div>
    </div>
  );
}
