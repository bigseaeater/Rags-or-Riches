import { AlertOctagon, RotateCcw, TrendingDown } from 'lucide-react';
import type { FinancialSnapshot, GameMode } from '../types/game';
import { formatCurrency } from '../utils/finance';

interface GameOverModalProps {
  reason: string;
  monthlyCashFlow: number;
  turn: number;
  happiness: number;
  gameMode: GameMode;
  financials: FinancialSnapshot;
  onPlayAgain: () => void;
}

export function GameOverModal({
  reason,
  monthlyCashFlow,
  turn,
  happiness,
  gameMode,
  financials,
  onPlayAgain,
}: GameOverModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65 backdrop-blur-[4px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[400px] rounded-3xl p-5 text-center">
        <div className="modal-medallion w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-[#fde4e4] to-[#f4b8b8] border-2 border-[#d97777] text-[#b91c1c] flex items-center justify-center shadow-lg">
          <AlertOctagon className="w-8 h-8 stroke-[2.2]" />
        </div>

        <div className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#faf6ef] border border-[#e5a3a3] text-[#b91c1c] mb-1.5">
          <TrendingDown className="w-3.5 h-3.5" />
          <span>
            Insolvent · {gameMode === 'millionaire' ? 'Millionaire' : 'Standard'} Mode
          </span>
        </div>

        <h2
          id="game-over-title"
          className="font-display text-[26px] font-bold tracking-tight text-[#1f1b16] leading-tight mb-1.5"
        >
          Negative Cash Flow
        </h2>

        <p className="text-xs font-semibold text-[#3f3428] leading-relaxed mb-3">
          {reason}
        </p>

        {/* Deficit Highlight Pill */}
        <div className="modal-inner-box rounded-xl px-3 py-2 mb-3 flex items-center justify-between text-xs">
          <span className="font-bold text-[#5c4e3e]">Monthly Cash Flow</span>
          <span
            id="gameover-monthly-cashflow"
            className="font-mono text-sm font-extrabold tabular-nums text-[#b91c1c]"
          >
            {formatCurrency(monthlyCashFlow, { signed: true, suffix: '/mo' })}
          </span>
        </div>

        {/* Final Run Stats */}
        <div className="grid grid-cols-2 gap-2 mb-4 text-left">
          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Final Turn
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#1f1b16]">
              Turn {turn}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Net Worth
            </div>
            <div
              className={`font-mono text-sm font-extrabold tabular-nums ${
                financials.netWorth >= 0 ? 'text-[#0f764a]' : 'text-[#b91c1c]'
              }`}
            >
              {formatCurrency(financials.netWorth)}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Passive Income
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#0f764a]">
              {formatCurrency(financials.passiveIncome)}/mo
            </div>
          </div>

          <div className="modal-inner-box rounded-xl p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wide text-[#5c4e3e]">
              Happiness
            </div>
            <div className="font-mono text-sm font-extrabold tabular-nums text-[#1f1b16]">
              {happiness}/100
            </div>
          </div>
        </div>

        <button
          id="btn-gameover-play-again"
          type="button"
          onClick={onPlayAgain}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Play Again</span>
        </button>
      </div>
    </div>
  );
}
