import {
  Award,
  Crown,
  Frown,
  Meh,
  Moon,
  RotateCcw,
  Smile,
  Sun,
  Trophy,
  UserRound,
} from 'lucide-react';
import {
  BURNOUT_THRESHOLD,
  CREDIT_POINTS_TARGET,
  MILLIONAIRE_STAGE_2_TARGET,
  STAGE_2_TARGET,
} from '../data/gameData';
import type { KpiPulse } from '../hooks/useCashflowGame';
import type { FinancialSnapshot, GameMode, StartingProfile } from '../types/game';
import { formatCurrency } from '../utils/finance';

interface CashflowHeaderProps {
  profile: StartingProfile;
  gameMode: GameMode;
  turn: number;
  cashOnHand: number;
  happiness: number;
  creditPoints: number;
  financials: FinancialSnapshot;
  skipNextPaydays: number;
  kpiPulse: KpiPulse;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenProfile: () => void;
  onResetOrSwitch: () => void;
}

export function CashflowHeader({
  profile,
  gameMode,
  turn,
  cashOnHand,
  happiness,
  creditPoints,
  financials,
  skipNextPaydays,
  kpiPulse,
  isDark,
  onToggleTheme,
  onOpenProfile,
  onResetOrSwitch,
}: CashflowHeaderProps) {
  const isStage2 = financials.stage1Complete;
  const isMillionaire = gameMode === 'millionaire';
  const isMillionaireStage2 = isStage2 && isMillionaire;
  const targetLabel = isMillionaireStage2
    ? `Stage 2 Target: ${formatCurrency(MILLIONAIRE_STAGE_2_TARGET)} Net Worth`
    : isStage2
      ? `Stage 2 Target: ${formatCurrency(STAGE_2_TARGET)}/mo`
      : `Target: ${formatCurrency(financials.totalExpenses)}/mo`;

  const happinessTone =
    happiness >= 70 ? 'green' : happiness >= 40 ? 'amber' : 'red';
  const HappinessIcon =
    happinessTone === 'green'
      ? Smile
      : happinessTone === 'amber'
        ? Meh
        : Frown;

  const happinessColor =
    happinessTone === 'green'
      ? 'text-[#0f764a]'
      : happinessTone === 'amber'
        ? 'text-[#a16207]'
        : 'text-[#b91c1c]';

  const happinessBarBg =
    happinessTone === 'green'
      ? 'bg-[#0f764a]'
      : happinessTone === 'amber'
        ? 'bg-[#d97706]'
        : 'bg-[#b91c1c]';

  const moodEffectTag =
    happiness >= 80
      ? '+10%'
      : happiness < BURNOUT_THRESHOLD
        ? 'Burnout'
        : happiness < 40
          ? '-10%'
          : null;

  const progressPercent = Math.min(
    100,
    Math.max(
      financials.freedomPercent,
      financials.freedomCurrent > 0 ? 4 : 0
    )
  );
  const creditUnlocked = creditPoints >= CREDIT_POINTS_TARGET;

  return (
    <header
      id="top-cashflow-header"
      className="header-wood-tray shrink-0 rounded-b-2xl px-3 pt-2.5 pb-2 z-20"
    >
      {/* Unified Board-Emblem Brand + Controls Row */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#F4CF74] via-[#E5B64C] to-[#C88E22] border border-[#9a6b14] border-b-2 border-b-[#865b0e] shadow-[0_2px_5px_rgba(35,20,3,0.22),inset_0_1px_0_rgba(255,244,205,0.75)] shrink-0">
          <h1 className="font-display text-[12px] font-bold uppercase tracking-[0.08em] text-[#231403] leading-tight whitespace-nowrap">
            Rags or Riches
          </h1>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            id="btn-open-profile"
            type="button"
            onClick={onOpenProfile}
            aria-label="Open dynamic financial profile"
            className="h-7.5 px-2 rounded-xl flex items-center gap-1 text-[10.5px] font-extrabold bg-[#faf6ef] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#d6c3a5] border-b-2 border-b-[#b89770] shadow-xs active:translate-y-[1px] transition cursor-pointer"
          >
            <UserRound className="w-3.5 h-3.5 text-[#0f764a] shrink-0" />
            <span>Profile</span>
          </button>
          <button
            id="btn-toggle-theme"
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="w-7.5 h-7.5 rounded-xl flex items-center justify-center bg-[#faf6ef] hover:bg-[#fdfbf7] text-[#2c241b] border border-[#d6c3a5] border-b-2 border-b-[#b89770] shadow-xs active:translate-y-[1px] transition cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#a16207]" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <button
            id="btn-new-game"
            type="button"
            onClick={onResetOrSwitch}
            aria-label="New game or switch profile"
            className="h-7.5 px-2 rounded-xl flex items-center gap-1 text-[10.5px] font-extrabold bg-[#faf6ef] hover:bg-[#fdfbf7] text-[#1f1b16] border border-[#d6c3a5] border-b-2 border-b-[#b89770] shadow-xs active:translate-y-[1px] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#5c4e3e] shrink-0" />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Full-Width Role + Turn + Credit + Mode Row (Zero Overlap on 390px) */}
      <div className="flex items-center justify-between gap-1.5 mb-2 px-0.5">
        <p className="text-[10.5px] font-bold text-[#5c4e3e] truncate leading-tight min-w-0">
          {profile.title}
        </p>
        <div className="flex items-center gap-1 shrink-0">
          <span
            id="kpi-turn-badge"
            className="font-mono text-[9.5px] font-extrabold px-1.5 py-0.2 rounded-md bg-[#faf6ef] border border-[#d6c3a5] text-[#2c241b] tabular-nums shrink-0"
          >
            Turn {turn}
          </span>
          <span
            id="kpi-credit-points"
            title={
              creditUnlocked
                ? 'Credit 3/3: Property Loans unlocked!'
                : `Pay off ${CREDIT_POINTS_TARGET - creditPoints} more starting debt${CREDIT_POINTS_TARGET - creditPoints === 1 ? '' : 's'} to unlock Property Loans`
            }
            className={`inline-flex items-center gap-0.5 font-mono text-[9.5px] font-extrabold px-1.5 py-0.2 rounded-md border tabular-nums shrink-0 ${
              creditUnlocked
                ? 'bg-[#edf7f1] border-[#96cfa9] text-[#0f764a]'
                : 'bg-[#faf6ef] border-[#d6c3a5] text-[#5c4e3e]'
            }`}
          >
            <Award className="w-2.5 h-2.5 shrink-0" />
            <span>
              Credit: {creditPoints}/{CREDIT_POINTS_TARGET}
            </span>
          </span>
          {isMillionaire && (
            <span
              id="kpi-millionaire-badge"
              className="inline-flex items-center gap-0.5 text-[9px] font-extrabold px-1.5 py-0.2 rounded-md bg-[#fef6e2] border border-[#dfc18a] text-[#92400e] shrink-0"
            >
              <Crown className="w-2.5 h-2.5 shrink-0" />
              <span>$1M</span>
            </span>
          )}
        </div>
      </div>

      {/* Primary KPIs: Cash on Hand + Next Payday + Happiness */}
      <div className="grid grid-cols-[1fr_1.18fr_0.82fr] gap-1.5 mb-2">
        <div
          key={`cash-${kpiPulse.cash}`}
          className={`modal-inner-box rounded-xl px-2 py-1.5 min-w-0 ${
            kpiPulse.cash > 0 ? 'animate-kpi-pop' : ''
          }`}
        >
          <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#5c4e3e] truncate">
            Cash
          </div>
          <div
            id="kpi-cash-on-hand"
            className="font-mono text-[15px] font-extrabold tabular-nums leading-tight text-[#1f1b16] truncate"
          >
            {formatCurrency(cashOnHand)}
          </div>
        </div>

        <div
          key={`payday-${kpiPulse.payday}`}
          className={`modal-inner-box rounded-xl px-2 py-1.5 min-w-0 ${
            kpiPulse.payday > 0 ? 'animate-kpi-pop' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#5c4e3e] truncate">
              Payday
            </span>
            {skipNextPaydays > 0 ? (
              <span className="text-[8.5px] font-extrabold px-1 rounded bg-[#fef3c7] border border-[#e5c07b] text-[#92400e] shrink-0">
                SKIP
              </span>
            ) : financials.happinessJobAdjustment !== 0 ? (
              <span
                className={`text-[8.5px] font-mono font-extrabold px-1 rounded shrink-0 ${
                  financials.happinessJobAdjustment > 0
                    ? 'bg-[#e6f5ed] text-[#0f764a]'
                    : 'bg-[#fdecec] text-[#b91c1c]'
                }`}
              >
                {financials.happinessJobAdjustment > 0 ? '+10%' : '-10%'}
              </span>
            ) : null}
          </div>
          <div
            id="kpi-next-payday"
            className={`font-mono text-[15px] font-extrabold tabular-nums leading-tight truncate ${
              financials.nextPayday >= 0 ? 'text-[#0f764a]' : 'text-[#b91c1c]'
            }`}
          >
            {formatCurrency(financials.nextPayday, { signed: true, suffix: '/mo' })}
          </div>
        </div>

        {/* Compact Happiness Meter */}
        <div
          key={`happiness-${kpiPulse.happiness}`}
          className={`modal-inner-box rounded-xl px-2 py-1.5 min-w-0 flex flex-col justify-between ${
            kpiPulse.happiness > 0 ? 'animate-kpi-pop' : ''
          }`}
          title={`Happiness: ${happiness}/100 (80+: +10% Job Pay · 20-39: -10% · <20: Burnout)`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#5c4e3e] truncate">
              Mood
            </span>
            {moodEffectTag && (
              <span
                className={`text-[8px] font-extrabold leading-none shrink-0 ${happinessColor}`}
              >
                {moodEffectTag}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 mt-0.5">
            <HappinessIcon className={`w-3.5 h-3.5 shrink-0 ${happinessColor}`} />
            <span
              id="kpi-happiness"
              className={`font-mono text-[14px] font-extrabold tabular-nums leading-none ${happinessColor}`}
            >
              {happiness}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Happiness"
            aria-valuenow={happiness}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-1 h-1.5 w-full rounded-full bg-[#e6dac6] border border-[#d6c3a5]/70 overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${happinessBarBg}`}
              style={{ width: `${Math.max(happiness, happiness > 0 ? 4 : 0)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Freedom Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-[10px] mb-2">
          <div className="flex items-center gap-1 font-display text-[11.5px] font-bold text-[#1f1b16]">
            {isMillionaireStage2 ? (
              <Crown className="w-3.5 h-3.5 text-[#a16207] shrink-0" />
            ) : isStage2 ? (
              <Trophy className="w-3.5 h-3.5 text-[#a16207] shrink-0" />
            ) : null}
            <span>
              {isMillionaireStage2
                ? 'Stage 2 · Millionaire Goal'
                : isStage2
                  ? 'Stage 2 · Freedom Goal'
                  : 'Freedom Progress'}
            </span>
          </div>
          <div
            key={`passive-${kpiPulse.passive}`}
            className={`font-mono font-bold tabular-nums text-[#3f3326] ${
              kpiPulse.passive > 0 ? 'animate-kpi-pop' : ''
            }`}
          >
            <span
              className={`font-extrabold ${
                financials.freedomCurrent >= 0 ? 'text-[#0f764a]' : 'text-[#b91c1c]'
              }`}
            >
              {formatCurrency(financials.freedomCurrent)}
            </span>
            <span className="mx-0.5 text-[#5c4e3e]">/</span>
            <span>{formatCurrency(financials.freedomTarget)}</span>
            <span className="ml-1 text-[9px] text-[#5c4e3e] font-extrabold">
              ({financials.freedomPercent}%)
            </span>
          </div>
        </div>

        <div className="relative">
          <div
            role="progressbar"
            aria-valuenow={financials.freedomPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={targetLabel}
            className="h-2.5 w-full rounded-full bg-[#faf6ef] border border-[#c6ae8a] shadow-[inset_0_1px_2px_rgba(44,36,27,0.16)] overflow-hidden p-[1px]"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                isStage2
                  ? 'bg-gradient-to-r from-[#d97706] to-[#0f764a]'
                  : 'bg-gradient-to-r from-[#0f764a] to-[#22a06b]'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Clamped leading-edge running-person indicator */}
          <div className="pointer-events-none absolute inset-y-0 left-[9px] right-[9px]">
            <span
              id="freedom-progress-runner"
              aria-hidden="true"
              className="absolute top-1/2 -translate-x-1/2 -translate-y-[74%] transition-all duration-500 ease-out"
              style={{ left: `${progressPercent}%` }}
            >
              <svg
                viewBox="0 0 24 24"
                className={`w-[17px] h-[17px] ${
                  financials.freedomPercent >= 100
                    ? 'animate-runner-celebrate text-[#0f764a]'
                    : 'text-[#1f1b16]'
                } drop-shadow-[0_1px_1px_rgba(250,246,239,0.95)]`}
                fill="none"
              >
                <circle cx="15.5" cy="4.8" r="2.2" fill="currentColor" />
                <path
                  d="M6.8 11.2L10.3 9.2L13.4 9.5L16 11.4L18.8 9.8"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M13.1 9.5L10.6 14.2"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <path
                  d="M10.6 14.2L14.8 15.4L16.4 20.6"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M10.6 14.2L7.8 17.5L4.8 17.1"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
