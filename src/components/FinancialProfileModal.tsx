import {
  Award,
  Flame,
  Lightbulb,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
} from 'lucide-react';
import { CREDIT_POINTS_TARGET } from '../data/gameData';
import type {
  FinancialSnapshot,
  GameMode,
  PlayerDecisionStats,
  StartingProfile,
} from '../types/game';
import {
  computeFinancialProfile,
  type FinancialProfileSummary,
} from '../utils/finance';

interface FinancialProfileModalProps {
  profile: StartingProfile;
  gameMode: GameMode;
  turn: number;
  cashOnHand: number;
  creditPoints: number;
  cashBusinessesBought: number;
  happiness: number;
  decisionStats: PlayerDecisionStats;
  financials: FinancialSnapshot;
  onClose: () => void;
}

function ArchetypeMedallionIcon({
  archetype,
}: {
  archetype: FinancialProfileSummary['archetype'];
}) {
  const iconClass = 'w-6 h-6 stroke-[2.2]';
  switch (archetype) {
    case 'Debt Destroyer':
      return <ShieldCheck className={iconClass} />;
    case 'High-Wire Risk Taker':
      return <Flame className={iconClass} />;
    case 'Bargain Hunter':
      return <TrendingUp className={iconClass} />;
    case 'Leveraged Builder':
      return <Sparkles className={iconClass} />;
    case 'Cash-First Investor':
      return <Award className={iconClass} />;
    case 'Balanced Strategist':
      return <Scale className={iconClass} />;
    default:
      return <UserRound className={iconClass} />;
  }
}

const MEDALLION_TONES: Record<FinancialProfileSummary['tone'], string> = {
  emerald: 'from-[#dff5ea] to-[#bce8d2] border-[#79c9a2] text-[#0f764a]',
  amber: 'from-[#fef3d6] to-[#f8dfa0] border-[#d9a84e] text-[#92400e]',
  teal: 'from-[#dff2f8] to-[#bce2ef] border-[#7abbd1] text-[#0e6480]',
  crimson: 'from-[#fde4e4] to-[#f5c0c0] border-[#d97d7d] text-[#b91c1c]',
  gold: 'from-[#fef3d6] to-[#f2d085] border-[#c8962e] text-[#7c4a03]',
};

export function FinancialProfileModal({
  profile,
  gameMode,
  turn,
  cashOnHand,
  creditPoints,
  cashBusinessesBought,
  happiness,
  decisionStats,
  financials,
  onClose,
}: FinancialProfileModalProps) {
  const summary = computeFinancialProfile(
    {
      cashOnHand,
      creditPoints,
      cashBusinessesBought,
      happiness,
      decisionStats,
    },
    financials
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="financial-profile-title"
      className="fixed inset-0 z-[55] flex items-center justify-center p-3.5 bg-black/55 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[410px] max-h-[88dvh] overflow-y-auto thin-scroll rounded-3xl p-4">
        {/* Header with Archetype Medallion */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              aria-hidden="true"
              className={`modal-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 bg-gradient-to-br mt-0.5 ${MEDALLION_TONES[summary.tone]}`}
            >
              <ArchetypeMedallionIcon archetype={summary.archetype} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                <span className="text-[9.5px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#faf6ef] border border-[#d6c3a5] text-[#5c4e3e]">
                  Financial Profile · Turn {turn}
                </span>
              </div>
              <h2
                id="financial-profile-title"
                className="font-display text-[24px] font-bold tracking-tight text-[#1f1b16] leading-tight"
              >
                {summary.archetype}
              </h2>
              <p className="text-[11px] font-semibold text-[#5c4e3e] leading-snug mt-0.5">
                {profile.title} ·{' '}
                {gameMode === 'millionaire' ? 'Millionaire Mode' : 'Standard Mode'}
              </p>
            </div>
          </div>

          <button
            id="btn-close-profile"
            type="button"
            onClick={onClose}
            aria-label="Close financial profile"
            className="w-8 h-8 rounded-2xl flex items-center justify-center bg-[#f6efe4] hover:bg-[#fdfbf7] text-[#2c241b] border border-[#c6b090] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Archetype Tagline */}
        <div className="modal-inner-box rounded-2xl px-3 py-2.5 mb-2.5">
          <p className="text-xs font-semibold text-[#2c241b] leading-relaxed">
            {summary.tagline}
          </p>
        </div>

        {/* Active Class Perk & Watch-Out */}
        <div
          id="profile-class-traits"
          className="modal-inner-box rounded-2xl px-3 py-2 mb-3 space-y-1.5 text-[11px] leading-snug"
        >
          <div className="flex items-start gap-1.5">
            <span className="px-1.5 py-0.5 rounded-md bg-[#edf7f1] border border-[#b7dcc6] text-[#0f764a] font-extrabold text-[9px] uppercase tracking-wide shrink-0">
              Perk
            </span>
            <span className="font-semibold text-[#1f1b16]">
              <strong>{profile.perkLabel}:</strong> {profile.perkDetail}
            </span>
          </div>
          <div className="flex items-start gap-1.5">
            <span className="px-1.5 py-0.5 rounded-md bg-[#fdf3e7] border border-[#e3c090] text-[#92400e] font-extrabold text-[9px] uppercase tracking-wide shrink-0">
              Con
            </span>
            <span className="font-semibold text-[#5c4e3e]">
              <strong>{profile.hazardLabel}:</strong> {profile.hazardDetail}
            </span>
          </div>
        </div>

        {/* Dynamic Habit Breakdown Grid */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
              Cash vs. Financed
            </div>
            <div className="font-mono text-xs font-extrabold tabular-nums text-[#1f1b16] mt-0.5">
              {decisionStats.cashDealsBought} Cash ·{' '}
              {decisionStats.financedDealsBought} Financed
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
              Debt-to-Asset Ratio
            </div>
            <div
              className={`font-mono text-xs font-extrabold tabular-nums mt-0.5 ${
                summary.debtToAssetPct <= 50
                  ? 'text-[#0f764a]'
                  : summary.debtToAssetPct <= 100
                    ? 'text-[#a16207]'
                    : 'text-[#b91c1c]'
              }`}
            >
              {summary.debtToAssetPct}%
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
              Credit Progress
            </div>
            <div
              className={`font-mono text-xs font-extrabold tabular-nums mt-0.5 ${
                creditPoints >= CREDIT_POINTS_TARGET
                  ? 'text-[#0f764a]'
                  : 'text-[#1f1b16]'
              }`}
            >
              {creditPoints}/{CREDIT_POINTS_TARGET} · {decisionStats.debtsPaidOff}{' '}
              cleared
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
              Stock Timing
            </div>
            <div className="font-mono text-xs font-extrabold tabular-nums text-[#1f1b16] mt-0.5">
              {summary.bargainStockPct !== null
                ? `${summary.bargainStockPct}% Bargain (${decisionStats.stocksBought})`
                : 'No trades yet'}
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
              Lifestyle Balance
            </div>
            <div className="font-mono text-xs font-extrabold tabular-nums text-[#1f1b16] mt-0.5">
              {decisionStats.lifestyleSpentCount} Spent ·{' '}
              {decisionStats.lifestyleSavedCount} Saved
            </div>
          </div>

          <div className="modal-inner-box rounded-xl px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
              Risk &amp; Audits
            </div>
            <div className="font-mono text-xs font-extrabold tabular-nums text-[#1f1b16] mt-0.5">
              {decisionStats.bridgeLoansTaken} Bridge ·{' '}
              {decisionStats.taxAuditsHit} Audits
            </div>
          </div>
        </div>

        {/* Personalized Tips */}
        <div className="modal-inner-box rounded-2xl p-3 mb-3">
          <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#2c241b] mb-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-[#a16207]" />
            <span>Personalized Tips</span>
          </div>
          <ul className="space-y-1.5 text-[11.5px] font-semibold text-[#3f3428] leading-snug">
            {summary.tips.map((tip) => (
              <li key={tip} className="flex items-start gap-1.5">
                <span className="text-[#0f764a] font-extrabold mt-0.2">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          id="btn-profile-done"
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
        >
          Back to Table
        </button>
      </div>
    </div>
  );
}
