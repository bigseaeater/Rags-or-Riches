import { useState } from 'react';
import {
  ArrowRight,
  Crown,
  Moon,
  Stethoscope,
  Store,
  Sun,
  TrendingUp,
  Truck,
  Wrench,
} from 'lucide-react';
import { STARTING_PROFILES } from '../data/gameData';
import type { GameMode, StartingProfile } from '../types/game';
import { formatCurrency } from '../utils/finance';

interface ProfileSelectModalProps {
  isDark: boolean;
  initialGameMode?: GameMode;
  onToggleTheme: () => void;
  onSelectProfile: (id: StartingProfile['id'], mode: GameMode) => void;
}

const PROFILE_ICONS: Record<StartingProfile['id'], typeof Wrench> = {
  auto_tech: Wrench,
  boutique_owner: Store,
  registered_nurse: Stethoscope,
  logistics_driver: Truck,
};

const PROFILE_MEDALLION_STYLES: Record<StartingProfile['id'], string> = {
  auto_tech:
    'from-[#dff5ea] to-[#bce8d2] border-[#79c9a2] text-[#0f764a]',
  boutique_owner:
    'from-[#fef3d6] to-[#f8dfa0] border-[#d9a84e] text-[#92400e]',
  registered_nurse:
    'from-[#dff2f8] to-[#bce2ef] border-[#7abbd1] text-[#0e6480]',
  logistics_driver:
    'from-[#fce8df] to-[#f5cbb8] border-[#d89476] text-[#9a3412]',
};

export function ProfileSelectModal({
  isDark,
  initialGameMode = 'standard',
  onToggleTheme,
  onSelectProfile,
}: ProfileSelectModalProps) {
  const [gameMode, setGameMode] = useState<GameMode>(initialGameMode);

  return (
    <div className="min-h-[100dvh] w-full tabletop-surface flex flex-col items-center justify-center p-3.5">
      <div className="modal-wood-card w-full max-w-[440px] max-h-[94dvh] overflow-y-auto thin-scroll rounded-3xl p-4.5 animate-modal-enter">
        {/* Hero Board-Emblem Top Bar */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="inline-block px-4 py-1 rounded-full bg-gradient-to-b from-[#F4CF74] via-[#E5B64C] to-[#C88E22] border border-[#9a6b14] border-b-2 border-b-[#865b0e] shadow-[0_2px_6px_rgba(35,20,3,0.24),inset_0_1px_0_rgba(255,244,205,0.8)]">
              <h1 className="font-display text-[17px] font-bold uppercase tracking-[0.1em] text-[#231403] leading-tight whitespace-nowrap">
                Rags or Riches
              </h1>
            </div>
            <p className="text-[11px] font-bold text-[#5c4e3e] mt-1 pl-1">
              36-Space Personal Finance Tabletop
            </p>
          </div>

          <button
            id="btn-landing-toggle-theme"
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#faf6ef] hover:bg-[#fdfbf7] text-[#2c241b] border border-[#d6c3a5] border-b-2 border-b-[#b89770] shadow-xs active:translate-y-[1px] transition cursor-pointer shrink-0"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[#a16207]" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Mission / Rules Summary Box */}
        <div className="modal-inner-box rounded-2xl p-3 mb-3">
          <p className="text-xs font-semibold text-[#2c241b] leading-relaxed">
            Roll around the 36-space loop—trade recurring stocks, acquire cash-flowing
            deals, dodge Tax Audits, and grow{' '}
            <strong className="font-extrabold text-[#0f764a]">
              Passive Income &gt; Total Expenses
            </strong>{' '}
            to escape the grind. Then push to{' '}
            <strong className="font-extrabold text-[#a16207]">
              {gameMode === 'millionaire'
                ? '$1,000,000 Net Worth'
                : '$15,000/mo Passive'}
            </strong>{' '}
            in Stage 2.
          </p>
        </div>

        {/* Compact Game Mode Selector */}
        <div className="mb-3">
          <div className="font-display text-[11.5px] font-bold uppercase tracking-wider text-[#2c241b] mb-1.5 pl-0.5">
            Select Game Mode
          </div>
          <div
            role="radiogroup"
            aria-label="Game mode"
            className="grid grid-cols-2 gap-2"
          >
            <button
              id="btn-mode-standard"
              type="button"
              role="radio"
              aria-checked={gameMode === 'standard'}
              onClick={() => setGameMode('standard')}
              className={`rounded-2xl px-3 py-2 text-left border transition cursor-pointer ${
                gameMode === 'standard'
                  ? 'bg-[#edf7f1] border-[#0f764a] border-b-[3px] border-b-[#0a5233] shadow-xs'
                  : 'modal-inner-box hover:bg-[#fdfbf7] border-b-2 border-b-[#bda380]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <TrendingUp
                  className={`w-3.5 h-3.5 shrink-0 ${
                    gameMode === 'standard' ? 'text-[#0f764a]' : 'text-[#5c4e3e]'
                  }`}
                />
                <span className="font-display text-[13px] font-bold text-[#1f1b16]">
                  Standard Mode
                </span>
              </div>
              <div className="text-[10px] font-bold text-[#5c4e3e] mt-0.5 leading-snug">
                Stage 2: <span className="font-mono text-[#0f764a]">$15k/mo</span> Passive
              </div>
            </button>

            <button
              id="btn-mode-millionaire"
              type="button"
              role="radio"
              aria-checked={gameMode === 'millionaire'}
              onClick={() => setGameMode('millionaire')}
              className={`rounded-2xl px-3 py-2 text-left border transition cursor-pointer ${
                gameMode === 'millionaire'
                  ? 'bg-[#fef6e2] border-[#c88e22] border-b-[3px] border-b-[#8a5d0c] shadow-xs'
                  : 'modal-inner-box hover:bg-[#fdfbf7] border-b-2 border-b-[#bda380]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Crown
                  className={`w-3.5 h-3.5 shrink-0 ${
                    gameMode === 'millionaire' ? 'text-[#a16207]' : 'text-[#5c4e3e]'
                  }`}
                />
                <span className="font-display text-[13px] font-bold text-[#1f1b16]">
                  Millionaire Mode
                </span>
              </div>
              <div className="text-[10px] font-bold text-[#5c4e3e] mt-0.5 leading-snug">
                Stage 2: <span className="font-mono text-[#a16207]">$1M</span> Net Worth
              </div>
            </button>
          </div>
        </div>

        <h2 className="font-display text-[12.5px] font-bold uppercase tracking-wider text-[#2c241b] mb-2 pl-0.5">
          Choose Your Starting Profile ({STARTING_PROFILES.length})
        </h2>

        <div className="space-y-2.5">
          {STARTING_PROFILES.map((profile) => {
            const totalBaseExp = profile.baseExpenses.reduce(
              (s, e) => s + e.amount,
              0
            );
            const totalDebtExp = profile.startingLiabilities.reduce(
              (s, l) => s + l.monthlyExpense,
              0
            );
            const totalExpenses = totalBaseExp + totalDebtExp;
            const startingPayday = profile.monthlyJobIncome - totalExpenses;
            const totalDebt = profile.startingLiabilities.reduce(
              (s, l) => s + l.balance,
              0
            );
            const Icon = PROFILE_ICONS[profile.id];
            const medallionStyle = PROFILE_MEDALLION_STYLES[profile.id];

            return (
              <button
                key={profile.id}
                id={`btn-select-profile-${profile.id}`}
                type="button"
                onClick={() => onSelectProfile(profile.id, gameMode)}
                className="modal-inner-box w-full text-left rounded-2xl p-3 border-b-[3px] border-b-[#bda380] hover:bg-[#fdfbf7] hover:border-[#0f764a] hover:border-b-[#0a5233] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f764a] hover:shadow-md active:translate-y-[1.5px] transition cursor-pointer group"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`modal-medallion w-10 h-10 rounded-full bg-gradient-to-br border-2 flex items-center justify-center shrink-0 ${medallionStyle}`}
                    >
                      <Icon className="w-4.5 h-4.5 stroke-[2.2]" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-[16px] font-bold text-[#1f1b16] leading-tight truncate">
                        {profile.title}
                      </div>
                      <div className="text-[10.5px] font-semibold text-[#5c4e3e] leading-snug">
                        {profile.tagline}
                      </div>
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-xl bg-[#f1e9dc] border border-[#d6c3a5] text-[#2c241b] group-hover:bg-[#0f764a] group-hover:border-[#0a5233] group-hover:text-white group-focus-visible:bg-[#0f764a] group-focus-visible:border-[#0a5233] group-focus-visible:text-white flex items-center justify-center shrink-0 mt-0.5 transition">
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>

                {/* Transparent Starting Statement Chips */}
                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-[#e5d8c3] text-center">
                  <div className="rounded-xl py-1 px-1 bg-[#fdfbf7] border border-[#d6c3a5]">
                    <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
                      Cash
                    </div>
                    <div className="font-mono text-[11px] font-extrabold tabular-nums text-[#1f1b16]">
                      {formatCurrency(profile.startingCash)}
                    </div>
                  </div>
                  <div className="rounded-xl py-1 px-1 bg-[#fdfbf7] border border-[#d6c3a5]">
                    <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
                      Income
                    </div>
                    <div className="font-mono text-[11px] font-extrabold tabular-nums text-[#1f1b16]">
                      {formatCurrency(profile.monthlyJobIncome)}
                    </div>
                  </div>
                  <div className="rounded-xl py-1 px-1 bg-[#fdfbf7] border border-[#d6c3a5]">
                    <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#5c4e3e]">
                      Expenses
                    </div>
                    <div className="font-mono text-[11px] font-extrabold tabular-nums text-[#b91c1c]">
                      {formatCurrency(totalExpenses)}
                    </div>
                  </div>
                  <div className="rounded-xl py-1 px-1 bg-[#edf7f1] border border-[#b7dcc6]">
                    <div className="text-[9px] font-extrabold uppercase tracking-wide text-[#0f764a]">
                      Payday
                    </div>
                    <div className="font-mono text-[11px] font-extrabold tabular-nums text-[#0f764a]">
                      {formatCurrency(startingPayday, { signed: true })}
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[9.5px] font-semibold text-[#5c4e3e]">
                  <span>
                    Debt:{' '}
                    <strong className="font-mono font-extrabold tabular-nums text-[#1f1b16]">
                      {formatCurrency(totalDebt)}
                    </strong>
                  </span>
                  {profile.startingLiabilities.map((l) => (
                    <span key={l.name}>
                      {l.name}:{' '}
                      <span className="font-mono tabular-nums text-[#2c241b]">
                        {formatCurrency(l.balance)}
                      </span>{' '}
                      ({formatCurrency(l.monthlyExpense)}/mo)
                    </span>
                  ))}
                </div>

                {/* Class Perk & Watch-Out Traits */}
                <div className="mt-2 pt-1.5 border-t border-dashed border-[#e0d2ba] space-y-1 text-[10px] leading-snug">
                  <div className="flex items-start gap-1.5">
                    <span className="px-1.5 py-0.2 rounded-md bg-[#edf7f1] border border-[#b7dcc6] text-[#0f764a] font-extrabold text-[9px] uppercase tracking-wide shrink-0">
                      Perk
                    </span>
                    <span className="font-semibold text-[#2c241b]">
                      {profile.perkDetail}
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <span className="px-1.5 py-0.2 rounded-md bg-[#fdf3e7] border border-[#e3c090] text-[#92400e] font-extrabold text-[9px] uppercase tracking-wide shrink-0">
                      Con
                    </span>
                    <span className="font-semibold text-[#5c4e3e]">
                      {profile.hazardDetail}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
