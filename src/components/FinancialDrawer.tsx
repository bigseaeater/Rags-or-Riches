import { useRef, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Banknote,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Info,
  Layers,
  Receipt,
  Wallet,
} from 'lucide-react';
import { CREDIT_POINTS_TARGET } from '../data/gameData';
import type {
  BaseExpense,
  FinancialSnapshot,
  Liability,
  OwnedAsset,
  StartingProfile,
} from '../types/game';
import {
  formatCurrency,
  formatShareCurrency,
  getAssetCategoryGroup,
} from '../utils/finance';

interface FinancialDrawerProps {
  profile: StartingProfile;
  cashOnHand: number;
  creditPoints: number;
  cashBusinessesBought: number;
  financials: FinancialSnapshot;
  baseExpenses: BaseExpense[];
  assets: OwnedAsset[];
  liabilities: Liability[];
  vacancyTurnsLeft: number;
  expanded: boolean;
  hasPendingModal?: boolean;
  onToggleExpanded: (next: boolean) => void;
  onSelectLiability: (liability: Liability) => void;
}

export function FinancialDrawer({
  profile,
  cashOnHand,
  creditPoints,
  cashBusinessesBought,
  financials,
  baseExpenses,
  assets,
  liabilities,
  vacancyTurnsLeft,
  expanded,
  hasPendingModal = false,
  onToggleExpanded,
  onSelectLiability,
}: FinancialDrawerProps) {
  const touchStartYRef = useRef<number | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'cashflow' | 'balance'>('all');
  const [debtSortMode, setDebtSortMode] = useState<'snowball' | 'monthly'>('snowball');

  const sortedLiabilities = [...liabilities].sort((a, b) =>
    debtSortMode === 'snowball'
      ? a.balance - b.balance || b.monthlyExpense - a.monthlyExpense
      : b.monthlyExpense - a.monthlyExpense || a.balance - b.balance
  );
  const creditUnlocked = creditPoints >= CREDIT_POINTS_TARGET;
  const businessLoansUnlocked = cashBusinessesBought >= 1;

  const stockAssets = assets.filter((a) => Boolean(a.stockTicker));
  const businessAssets = assets.filter(
    (a) => !a.stockTicker && getAssetCategoryGroup(a.category) === 'business'
  );
  const realEstateAssets = assets.filter(
    (a) => !a.stockTicker && getAssetCategoryGroup(a.category) === 'real_estate'
  );
  const stockAssetsTotal = stockAssets.reduce((sum, a) => sum + a.costBasis, 0);
  const businessAssetsTotal = businessAssets.reduce(
    (sum, a) => sum + a.costBasis,
    0
  );
  const realEstateAssetsTotal = realEstateAssets.reduce(
    (sum, a) => sum + a.costBasis,
    0
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const deltaY = e.changedTouches[0].clientY - touchStartYRef.current;
    touchStartYRef.current = null;
    if (deltaY < -35 && !expanded) {
      onToggleExpanded(true);
    } else if (deltaY > 45 && expanded) {
      onToggleExpanded(false);
    }
  };

  return (
    <>
      {/* Backdrop when expanded (sits above pending Deal/Event modal at z-[35]) */}
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => onToggleExpanded(false)}
          className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-[42] transition-opacity"
        />
      )}

      {/* Bottom Zone Collapsed Anchor + Expandable Sheet (always above Deal/Event backdrop) */}
      <section
        id="bottom-financial-drawer"
        aria-label="Financial Statement"
        className={`${
          expanded
            ? 'fixed inset-x-0 bottom-0 z-[45] mx-auto max-w-[480px] h-[84dvh] rounded-t-3xl shadow-[0_-18px_46px_rgba(20,14,8,0.44)]'
            : 'relative shrink-0 z-[45] rounded-t-2xl'
        } drawer-wood-tray flex flex-col transition-all duration-300 ease-out`}
      >
        {/* Drag Handle & Toggle Header */}
        <button
          id="btn-toggle-statement"
          type="button"
          onClick={() => onToggleExpanded(!expanded)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          aria-expanded={expanded}
          className="w-full px-3.5 pt-2 pb-1.5 flex flex-col items-center cursor-pointer select-none shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-[#b08d63] mb-1.5 shadow-[inset_0_1px_1px_rgba(44,36,27,0.2)]" />
          <div className="w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display text-[14px] font-bold tracking-tight text-[#1f1b16] truncate">
                Financial Statement
              </span>
              {!expanded && hasPendingModal ? (
                <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#faf6ef] border border-[#c6b090] text-[#0f764a] shrink-0">
                  Peek Balance Sheet
                </span>
              ) : (
                liabilities.length > 0 &&
                !expanded && (
                  <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#faf6ef] border border-[#c6b090] text-[#0f764a] shrink-0">
                    Tap to pay debt
                  </span>
                )
              )}
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#f6efe4] hover:bg-[#fdfbf7] border border-[#c6b090] border-b-2 border-b-[#a88d68] text-[11px] font-extrabold text-[#1f1b16] shrink-0 shadow-xs">
              <span>
                {expanded
                  ? hasPendingModal
                    ? 'Back to Card'
                    : 'Collapse'
                  : 'Expand'}
              </span>
              {expanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#0f764a]" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5 text-[#0f764a]" />
              )}
            </span>
          </div>
        </button>

        {/* Collapsed 4-Total Summary Strip (Always visible at top of drawer) */}
        <div className="grid grid-cols-4 gap-1.5 px-3 pb-2.5 shrink-0">
          <div className="modal-inner-box rounded-xl px-2 py-1.5">
            <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#5c4e3e] truncate">
              Total Inc
            </div>
            <div className="font-mono text-[12px] font-extrabold tabular-nums text-[#1f1b16]">
              {formatCurrency(financials.totalIncome)}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2 py-1.5">
            <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#5c4e3e] truncate">
              Passive
            </div>
            <div
              id="summary-passive-income"
              className="font-mono text-[12px] font-extrabold tabular-nums text-[#0f764a]"
            >
              {formatCurrency(financials.passiveIncome)}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2 py-1.5">
            <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#5c4e3e] truncate">
              Expenses
            </div>
            <div
              id="summary-total-expenses"
              className="font-mono text-[12px] font-extrabold tabular-nums text-[#b91c1c]"
            >
              {formatCurrency(financials.totalExpenses)}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2 py-1.5">
            <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#5c4e3e] truncate">
              Liabilities
            </div>
            <div
              id="summary-total-liabilities"
              className="font-mono text-[12px] font-extrabold tabular-nums text-[#b91c1c]"
            >
              {formatCurrency(financials.totalLiabilities)}
            </div>
          </div>
        </div>

        {/* Expanded 4-Quadrant Financial Statement */}
        {expanded && (
          <div className="flex-1 min-h-0 flex flex-col border-t border-[#c6a982]">
            {/* Quick Filter Tabs + Cash on Hand & Net Worth Bar */}
            <div className="px-3.5 pt-2.5 pb-2 shrink-0 space-y-2 border-b border-[#c6a982]/75">
              <div className="modal-inner-box rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]">
                <div className="inline-flex items-center gap-1.5 font-extrabold text-[#0f764a]">
                  <Banknote className="w-4 h-4 shrink-0" />
                  <span>Cash on Hand:</span>
                  <span
                    id="statement-cash-on-hand"
                    className="font-mono font-extrabold tabular-nums text-[#1f1b16]"
                  >
                    {formatCurrency(cashOnHand)}
                  </span>
                </div>
                <span className="text-[10.5px] font-mono font-bold tabular-nums text-[#5c4e3e]">
                  Net Worth:{' '}
                  <strong
                    className={
                      financials.netWorth >= 0 ? 'text-[#0f764a]' : 'text-[#b91c1c]'
                    }
                  >
                    {formatCurrency(financials.netWorth)}
                  </strong>
                </span>
              </div>

              <div className="inline-flex rounded-xl p-0.5 bg-[#d5bc98] border border-[#be9f76]">
                {(
                  [
                    ['all', 'All 4 Quadrants'],
                    ['cashflow', 'Income / Exp'],
                    ['balance', 'Assets / Debt'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold transition cursor-pointer ${
                      activeTab === key
                        ? 'bg-[#fdfbf7] text-[#1f1b16] shadow-xs border border-[#d6c3a5]'
                        : 'text-[#5c4e3e] hover:text-[#1f1b16]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto thin-scroll px-3.5 py-3 space-y-3">
              {/* Row 1: Income & Expenses */}
              {(activeTab === 'all' || activeTab === 'cashflow') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Quadrant 1: INCOME */}
                  <div className="modal-inner-box rounded-2xl p-3">
                    <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#e5d8c3]">
                      <div className="flex items-center gap-1.5 font-display text-[14px] font-bold text-[#0f764a]">
                        <Wallet className="w-4 h-4 shrink-0" />
                        <span>Income</span>
                      </div>
                      <span className="font-mono text-xs font-extrabold tabular-nums text-[#0f764a]">
                        {formatCurrency(financials.totalIncome)}/mo
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2 text-[#1f1b16]">
                        <span className="truncate font-semibold">{profile.jobIncomeLabel}</span>
                        <span className="font-mono font-bold tabular-nums shrink-0">
                          {formatCurrency(financials.baseJobIncome)}
                        </span>
                      </div>

                      {financials.happinessJobAdjustment !== 0 && (
                        <div
                          className={`flex justify-between gap-2 font-semibold ${
                            financials.happinessJobAdjustment > 0
                              ? 'text-[#0f764a]'
                              : 'text-[#b91c1c]'
                          }`}
                        >
                          <span className="truncate">
                            {financials.happinessJobAdjustment > 0
                              ? 'High Mood Bonus (+10%)'
                              : 'Low Mood Penalty (-10%)'}
                          </span>
                          <span className="font-mono font-bold tabular-nums shrink-0">
                            {formatCurrency(financials.happinessJobAdjustment, {
                              signed: true,
                            })}
                          </span>
                        </div>
                      )}

                      {assets.filter((a) => a.monthlyCashFlow > 0).length === 0 ? (
                        <div className="text-[11px] italic text-[#5c4e3e] pt-1">
                          No passive income assets yet.
                        </div>
                      ) : (
                        assets
                          .filter((a) => a.monthlyCashFlow > 0)
                          .map((asset) => (
                            <div
                              key={asset.id}
                              className="flex justify-between gap-2 text-[#0f764a]"
                            >
                              <span className="truncate font-semibold">
                                {asset.stockTicker && asset.shares
                                  ? `${asset.stockTicker} (${asset.shares} sh)`
                                  : asset.title}
                              </span>
                              <span className="font-mono font-bold tabular-nums shrink-0">
                                {formatShareCurrency(asset.monthlyCashFlow, { signed: true })}
                              </span>
                            </div>
                          ))
                      )}

                      {vacancyTurnsLeft > 0 && financials.vacancyPenalty > 0 && (
                        <div className="flex justify-between gap-2 text-[#b91c1c] pt-1 border-t border-dashed border-[#d6c3a5]">
                          <span className="truncate font-semibold">
                            Vacancy Spike ({vacancyTurnsLeft}t left)
                          </span>
                          <span className="font-mono font-bold tabular-nums shrink-0">
                            -{formatCurrency(financials.vacancyPenalty)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quadrant 2: EXPENSES */}
                  <div className="modal-inner-box rounded-2xl p-3">
                    <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#e5d8c3]">
                      <div className="flex items-center gap-1.5 font-display text-[14px] font-bold text-[#b91c1c]">
                        <Receipt className="w-4 h-4 shrink-0" />
                        <span>Expenses</span>
                      </div>
                      <span className="font-mono text-xs font-extrabold tabular-nums text-[#b91c1c]">
                        {formatCurrency(financials.totalExpenses)}/mo
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {baseExpenses.map((exp) => (
                        <div
                          key={exp.id}
                          className="flex justify-between gap-2 text-[#1f1b16]"
                        >
                          <span className="truncate font-semibold">{exp.name}</span>
                          <span className="font-mono font-bold tabular-nums shrink-0">
                            {formatCurrency(exp.amount)}
                          </span>
                        </div>
                      ))}

                      {liabilities
                        .filter((l) => l.monthlyExpense > 0)
                        .map((lib) => (
                          <div
                            key={lib.id}
                            className="flex justify-between gap-2 text-[#b91c1c]"
                          >
                            <span className="truncate font-semibold">{lib.name} Pmt</span>
                            <span className="font-mono font-bold tabular-nums shrink-0">
                              {formatCurrency(lib.monthlyExpense)}
                            </span>
                          </div>
                        ))}
                    </div>

                    <p className="mt-2 pt-1.5 border-t border-dashed border-[#d6c3a5] text-[10px] font-semibold text-[#5c4e3e] flex items-start gap-1">
                      <Info className="w-3 h-3 shrink-0 mt-0.5 text-[#5c4e3e]" />
                      <span>
                        Financed asset mortgages/notes are already netted inside each
                        asset&apos;s monthly cash flow.
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* Row 2: Assets & Liabilities */}
              {(activeTab === 'all' || activeTab === 'balance') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2">
                  {/* Quadrant 3: ASSETS (Organized by Category) */}
                  <div className="modal-inner-box rounded-2xl p-3">
                    <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#e5d8c3]">
                      <div className="flex items-center gap-1.5 font-display text-[14px] font-bold text-[#1f1b16]">
                        <Layers className="w-4 h-4 shrink-0 text-[#0f764a]" />
                        <span>Assets ({assets.length})</span>
                      </div>
                      <span
                        id="statement-total-assets"
                        className="font-mono text-xs font-extrabold tabular-nums text-[#0f764a]"
                      >
                        {formatCurrency(cashOnHand + financials.totalAssetsCost)}
                      </span>
                    </div>

                    <div id="assets-categorized-list" className="space-y-2.5">
                      {/* 1. Liquid Cash */}
                      <div>
                        <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wider text-[#5c4e3e] mb-1 px-0.5">
                          <span>Liquid Cash</span>
                          <span className="font-mono tabular-nums text-[#0f764a]">
                            {formatCurrency(cashOnHand)}
                          </span>
                        </div>
                        <div className="rounded-xl p-2 bg-[#edf7f1] border border-[#b7dcc6]">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#0f764a]">
                                Cash on Hand
                              </div>
                              <div className="text-[10px] font-semibold text-[#5c4e3e]">
                                Ready to invest or pay down debt
                              </div>
                            </div>
                            <span className="font-mono text-xs font-extrabold tabular-nums text-[#0f764a] shrink-0">
                              {formatCurrency(cashOnHand)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 2. Stocks */}
                      <div>
                        <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wider text-[#5c4e3e] mb-1 px-0.5">
                          <span>Stocks ({stockAssets.length})</span>
                          <span className="font-mono tabular-nums text-[#1f1b16]">
                            {formatCurrency(stockAssetsTotal)}
                          </span>
                        </div>
                        {stockAssets.length === 0 ? (
                          <div className="rounded-xl px-2.5 py-1.5 bg-[#fdfbf7]/70 border border-dashed border-[#d6c3a5] text-[10px] font-semibold text-[#5c4e3e]">
                            No stock positions yet.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {stockAssets.map((asset) => (
                              <div
                                key={asset.id}
                                className="rounded-xl p-2 bg-[#fdfbf7] border border-[#d6c3a5]"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-[#1f1b16] truncate">
                                      {asset.title}
                                    </div>
                                    <div className="text-[10px] font-semibold text-[#5c4e3e]">
                                      {asset.shares} sh @{' '}
                                      {formatShareCurrency(
                                        asset.avgCostPerShare ??
                                          asset.costBasis / (asset.shares || 1)
                                      )}{' '}
                                      avg · Value {formatCurrency(asset.costBasis)}
                                    </div>
                                  </div>
                                  <span
                                    className={`font-mono text-[11px] font-extrabold tabular-nums shrink-0 ${
                                      asset.monthlyCashFlow > 0
                                        ? 'text-[#0f764a]'
                                        : 'text-[#5c4e3e]'
                                    }`}
                                  >
                                    {asset.monthlyCashFlow > 0
                                      ? formatShareCurrency(asset.monthlyCashFlow, {
                                          signed: true,
                                          suffix: '/mo',
                                        })
                                      : '$0/mo'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 3. Businesses */}
                      <div>
                        <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wider text-[#5c4e3e] mb-1 px-0.5">
                          <span>Businesses ({businessAssets.length})</span>
                          <span className="font-mono tabular-nums text-[#1f1b16]">
                            {formatCurrency(businessAssetsTotal)}
                          </span>
                        </div>
                        {businessAssets.length === 0 ? (
                          <div className="rounded-xl px-2.5 py-1.5 bg-[#fdfbf7]/70 border border-dashed border-[#d6c3a5] text-[10px] font-semibold text-[#5c4e3e]">
                            No businesses owned yet.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {businessAssets.map((asset) => (
                              <div
                                key={asset.id}
                                className="rounded-xl p-2 bg-[#fdfbf7] border border-[#d6c3a5]"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-[#1f1b16] truncate">
                                      {asset.title}
                                    </div>
                                    <div className="text-[10px] font-semibold text-[#5c4e3e]">
                                      {asset.category} · Cost {formatCurrency(asset.costBasis)}
                                    </div>
                                  </div>
                                  <span className="font-mono text-[11px] font-extrabold tabular-nums text-[#0f764a] shrink-0">
                                    {formatShareCurrency(asset.monthlyCashFlow, {
                                      signed: true,
                                      suffix: '/mo',
                                    })}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 4. Real Estate / Property */}
                      <div>
                        <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-wider text-[#5c4e3e] mb-1 px-0.5">
                          <span>Real Estate / Property ({realEstateAssets.length})</span>
                          <span className="font-mono tabular-nums text-[#1f1b16]">
                            {formatCurrency(realEstateAssetsTotal)}
                          </span>
                        </div>
                        {realEstateAssets.length === 0 ? (
                          <div className="rounded-xl px-2.5 py-1.5 bg-[#fdfbf7]/70 border border-dashed border-[#d6c3a5] text-[10px] font-semibold text-[#5c4e3e]">
                            No properties owned yet.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {realEstateAssets.map((asset) => (
                              <div
                                key={asset.id}
                                className="rounded-xl p-2 bg-[#fdfbf7] border border-[#d6c3a5]"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-extrabold text-[#1f1b16] truncate">
                                      {asset.title}
                                    </div>
                                    <div className="text-[10px] font-semibold text-[#5c4e3e]">
                                      {asset.category} · Cost {formatCurrency(asset.costBasis)}
                                    </div>
                                  </div>
                                  <span className="font-mono text-[11px] font-extrabold tabular-nums text-[#0f764a] shrink-0">
                                    {formatShareCurrency(asset.monthlyCashFlow, {
                                      signed: true,
                                      suffix: '/mo',
                                    })}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quadrant 4: LIABILITIES (Interactive Paydown + Debt Sorting) */}
                  <div className="modal-inner-box rounded-2xl p-3">
                    <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#e5d8c3]">
                      <div className="flex items-center gap-1.5 font-display text-[14px] font-bold text-[#1f1b16]">
                        <CreditCard className="w-4 h-4 shrink-0 text-[#b91c1c]" />
                        <span>Liabilities ({liabilities.length})</span>
                      </div>
                      <span className="font-mono text-xs font-extrabold tabular-nums text-[#b91c1c]">
                        {formatCurrency(financials.totalLiabilities)}
                      </span>
                    </div>

                    {/* Loan Eligibility & Credit Progress Strip */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      <span
                        id="drawer-credit-points"
                        className={`inline-flex items-center gap-1 font-mono text-[10px] font-extrabold px-2 py-0.5 rounded-lg border tabular-nums ${
                          creditUnlocked
                            ? 'bg-[#edf7f1] border-[#96cfa9] text-[#0f764a]'
                            : 'bg-[#fdfbf7] border-[#d6c3a5] text-[#2c241b]'
                        }`}
                      >
                        <Award className="w-3 h-3 shrink-0" />
                        <span>
                          Credit: {creditPoints}/{CREDIT_POINTS_TARGET}
                          {creditUnlocked ? ' · Property Loans Ready' : ''}
                        </span>
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-lg border ${
                          businessLoansUnlocked
                            ? 'bg-[#edf7f1] border-[#96cfa9] text-[#0f764a]'
                            : 'bg-[#fdfbf7] border-[#d6c3a5] text-[#5c4e3e]'
                        }`}
                      >
                        {businessLoansUnlocked
                          ? 'Biz Loans: Unlocked'
                          : 'Biz Loans: Buy 1 Cash Biz'}
                      </span>
                    </div>

                    {/* Debt Sorting Toggle: Snowball vs Monthly */}
                    {liabilities.length > 0 && (
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div
                          role="group"
                          aria-label="Sort liabilities"
                          className="inline-flex rounded-xl p-0.5 bg-[#e6dac6] border border-[#d6c3a5]"
                        >
                          <button
                            id="btn-debt-sort-snowball"
                            type="button"
                            aria-pressed={debtSortMode === 'snowball'}
                            onClick={() => setDebtSortMode('snowball')}
                            className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                              debtSortMode === 'snowball'
                                ? 'bg-[#fdfbf7] text-[#1f1b16] shadow-2xs border border-[#c6b090]'
                                : 'text-[#5c4e3e] hover:text-[#1f1b16]'
                            }`}
                          >
                            Snowball
                          </button>
                          <button
                            id="btn-debt-sort-monthly"
                            type="button"
                            aria-pressed={debtSortMode === 'monthly'}
                            onClick={() => setDebtSortMode('monthly')}
                            className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                              debtSortMode === 'monthly'
                                ? 'bg-[#fdfbf7] text-[#1f1b16] shadow-2xs border border-[#c6b090]'
                                : 'text-[#5c4e3e] hover:text-[#1f1b16]'
                            }`}
                          >
                            Monthly
                          </button>
                        </div>
                        <span className="text-[9.5px] font-bold text-[#5c4e3e] truncate">
                          {debtSortMode === 'snowball'
                            ? 'Smallest balance first'
                            : 'Highest payment first'}
                        </span>
                      </div>
                    )}

                    <p className="text-[10px] font-semibold text-[#5c4e3e] mb-2">
                      Tap any liability below to pay it down partially or in full using
                      Cash on Hand.
                    </p>

                    {sortedLiabilities.length === 0 ? (
                      <div className="rounded-xl p-2.5 bg-[#edf7f1] border border-[#b7dcc6] text-xs font-extrabold text-[#0f764a]">
                        Debt-Free! Zero liabilities remaining.
                      </div>
                    ) : (
                      <div id="liabilities-list" className="space-y-1.5">
                        {sortedLiabilities.map((lib) => (
                          <button
                            key={lib.id}
                            id={`liability-row-${lib.id}`}
                            type="button"
                            onClick={() => onSelectLiability(lib)}
                            className="w-full text-left rounded-xl p-2.5 bg-[#fdfbf7] hover:bg-[#f6efe4] border border-[#d6c3a5] border-b-2 border-b-[#bda380] hover:border-[#0f764a] active:translate-y-[1px] transition flex items-center justify-between gap-2 cursor-pointer group"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#1f1b16] truncate flex items-center gap-1.5 flex-wrap">
                                <span className="truncate">{lib.name}</span>
                                {lib.isStartingDebt && (
                                  <span className="text-[8.5px] font-extrabold px-1.5 py-0.2 rounded-md bg-[#fdf5e6] border border-[#dfc18a] text-[#8a5204] shrink-0">
                                    +1 Credit
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] font-semibold text-[#5c4e3e]">
                                {lib.monthlyExpense > 0
                                  ? `${formatCurrency(lib.monthlyExpense)}/mo expense`
                                  : 'Financed asset debt (netted in cash flow)'}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="text-right">
                                <div className="font-mono text-xs font-extrabold tabular-nums text-[#b91c1c]">
                                  {formatCurrency(lib.balance)}
                                </div>
                                <div className="inline-flex items-center gap-0.5 mt-0.5 px-1.5 py-0.5 rounded-lg bg-[#0f764a] text-white text-[9.5px] font-extrabold border-b border-[#094d30] group-hover:bg-[#138c58] transition">
                                  <span>Pay Down</span>
                                  <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                </div>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
