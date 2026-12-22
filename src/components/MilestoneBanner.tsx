import { Award, Sparkles, Trophy } from 'lucide-react';
import { MILLIONAIRE_STAGE_2_TARGET, STAGE_2_TARGET } from '../data/gameData';
import type { FinancialSnapshot, GameMode } from '../types/game';
import { formatCurrency } from '../utils/finance';

interface MilestoneBannerProps {
  stage: 'stage1' | 'stage2';
  gameMode: GameMode;
  financials: FinancialSnapshot;
  onContinue: () => void;
  onNewGame: () => void;
}

export function MilestoneBanner({
  stage,
  gameMode,
  financials,
  onContinue,
  onNewGame,
}: MilestoneBannerProps) {
  const isStage1 = stage === 'stage1';
  const isMillionaire = gameMode === 'millionaire';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="milestone-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[4px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[400px] rounded-3xl p-5 text-center">
        <div className="modal-medallion w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-[#0f764a] via-[#179460] to-[#e09f1f] border-2 border-[#f6d98c] text-white flex items-center justify-center shadow-lg">
          {isStage1 ? <Trophy className="w-7 h-7" /> : <Award className="w-7 h-7" />}
        </div>

        <div className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#faf6ef] border border-[#96cfa9] text-[#0f764a] mb-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {isStage1
              ? 'Rags or Riches · Stage 1 Cleared'
              : isMillionaire
                ? 'Millionaire Mode · Grand Victory'
                : 'Rags or Riches · Grand Victory'}
          </span>
        </div>

        <h2
          id="milestone-title"
          className="font-display text-2xl font-bold tracking-tight text-[#1f1b16] leading-tight mb-2"
        >
          {isStage1
            ? 'Stage 1 Complete: You Escaped the Grind!'
            : isMillionaire
              ? 'Millionaire Status Achieved!'
              : 'Stage 2 Complete: Rags or Riches Champion!'}
        </h2>

        <p className="text-xs font-semibold text-[#3f3428] leading-relaxed mb-4">
          {isStage1
            ? isMillionaire
              ? `Your Passive Income (${formatCurrency(financials.passiveIncome)}/mo) now exceeds Total Monthly Expenses (${formatCurrency(financials.totalExpenses)}/mo)! Stage 2 is now live: grow your Net Worth to ${formatCurrency(MILLIONAIRE_STAGE_2_TARGET)}.`
              : `Your Passive Income (${formatCurrency(financials.passiveIncome)}/mo) now exceeds your Total Monthly Expenses (${formatCurrency(financials.totalExpenses)}/mo)! Your target bar has been raised to Stage 2: ${formatCurrency(STAGE_2_TARGET)}/mo Passive Income.`
            : isMillionaire
              ? `Incredible run! Your Net Worth reached ${formatCurrency(financials.netWorth)}, crossing the ${formatCurrency(MILLIONAIRE_STAGE_2_TARGET)} Millionaire Mode goal.`
              : `Incredible run! Your Passive Income reached ${formatCurrency(financials.passiveIncome)}/mo, surpassing the ${formatCurrency(STAGE_2_TARGET)}/mo Stage 2 freedom target.`}
        </p>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-[#5c4e3e]">
              Passive Income
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#0f764a]">
              {formatCurrency(financials.passiveIncome)}/mo
            </div>
          </div>
          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-[#5c4e3e]">
              {isMillionaire ? 'Net Worth' : 'Total Expenses'}
            </div>
            <div
              className={`font-mono text-sm font-extrabold tabular-nums ${
                isMillionaire && financials.netWorth >= 0
                  ? 'text-[#0f764a]'
                  : 'text-[#1f1b16]'
              }`}
            >
              {isMillionaire
                ? formatCurrency(financials.netWorth)
                : `${formatCurrency(financials.totalExpenses)}/mo`}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <button
            id="btn-milestone-continue"
            type="button"
            onClick={onContinue}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
          >
            {isStage1
              ? isMillionaire
                ? 'Continue to Stage 2 ($1M Net Worth)'
                : 'Continue to Stage 2 ($15,000/mo)'
              : 'Keep Playing Sandbox'}
          </button>
          {!isStage1 && (
            <button
              type="button"
              onClick={onNewGame}
              className="w-full min-h-[44px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#c6b090] border-b-[3px] border-b-[#a88d68] shadow-xs active:translate-y-[1.5px] active:border-b transition cursor-pointer"
            >
              Start New Run
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
