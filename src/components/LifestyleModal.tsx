import {
  Car,
  Coffee,
  Dumbbell,
  Frown,
  Heart,
  Home,
  Meh,
  Plane,
  ShieldCheck,
  Smile,
  Sparkles,
} from 'lucide-react';
import type {
  LifestyleCard,
  LifestyleChoiceOption,
  StartingProfile,
} from '../types/game';
import { formatCurrency, getEffectiveLifestyleOption } from '../utils/finance';

interface LifestyleModalProps {
  card: LifestyleCard;
  profileId?: StartingProfile['id'];
  cashOnHand: number;
  happiness: number;
  onChoose: (card: LifestyleCard, optionId: 'a' | 'b') => void;
}

function LifestyleMedallionIcon({ card }: { card: LifestyleCard }) {
  const title = card.title.toLowerCase();
  const iconClass = 'w-6 h-6 stroke-[2.2]';
  if (title.includes('getaway') || title.includes('trip') || title.includes('vacation')) {
    return <Plane className={iconClass} />;
  }
  if (title.includes('gym') || title.includes('wellness') || title.includes('fitness')) {
    return <Dumbbell className={iconClass} />;
  }
  if (title.includes('dining') || title.includes('coffee') || title.includes('treat')) {
    return <Coffee className={iconClass} />;
  }
  if (title.includes('car') || title.includes('vehicle')) {
    return <Car className={iconClass} />;
  }
  if (title.includes('living') || title.includes('home') || title.includes('apartment')) {
    return <Home className={iconClass} />;
  }
  return <Heart className={iconClass} />;
}

export function LifestyleModal({
  card,
  profileId,
  cashOnHand,
  happiness,
  onChoose,
}: LifestyleModalProps) {
  const moodTone =
    happiness >= 70 ? 'green' : happiness >= 40 ? 'amber' : 'red';
  const MoodIcon =
    moodTone === 'green' ? Smile : moodTone === 'amber' ? Meh : Frown;
  const moodTextClass =
    moodTone === 'green'
      ? 'text-[#0f764a]'
      : moodTone === 'amber'
        ? 'text-[#92400e]'
        : 'text-[#b91c1c]';

  const renderOptionButton = (option: LifestyleChoiceOption) => {
    const { effectiveCashDelta, effectiveImpactLabel, perkBadge } =
      getEffectiveLifestyleOption(profileId, option);
    const cashNeeded =
      effectiveCashDelta < 0 ? Math.abs(effectiveCashDelta) : 0;
    const canAfford = cashOnHand >= cashNeeded;
    const isPositiveMood = option.happinessDelta >= 0;
    const deltaLabel = isPositiveMood
      ? `+${option.happinessDelta}`
      : `${option.happinessDelta}`;

    return (
      <button
        key={option.id}
        id={`btn-lifestyle-${option.id}`}
        type="button"
        disabled={!canAfford}
        onClick={() => onChoose(card, option.id)}
        className={`w-full text-left rounded-2xl p-3 border border-b-[3px] transition flex items-center justify-between gap-2.5 ${
          canAfford
            ? 'bg-[#faf6ef] hover:bg-[#fdfbf7] border-[#d6c3a5] border-b-[#b89770] hover:border-[#86287c] shadow-xs active:translate-y-[1.5px] active:border-b cursor-pointer'
            : 'bg-[#efe6d8] border-[#d6c3a5] border-b-[#b89770] opacity-55 cursor-not-allowed pointer-events-none'
        }`}
      >
        <div className="min-w-0">
          {perkBadge && (
            <div className="inline-flex items-center gap-1 text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-[#edf7f1] border border-[#96cfa9] text-[#0f764a] mb-1">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              <span>{perkBadge}</span>
            </div>
          )}
          <div className="text-[13.5px] font-extrabold text-[#1f1b16] leading-snug">
            {option.label}
          </div>
          <div className="font-mono text-[11px] font-bold tabular-nums text-[#5c4e3e] mt-0.5">
            {canAfford
              ? effectiveImpactLabel
              : `${effectiveImpactLabel} · Need ${formatCurrency(cashNeeded - cashOnHand)} more`}
          </div>
        </div>

        <span
          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono text-xs font-extrabold tabular-nums border ${
            isPositiveMood
              ? 'bg-[#e6f5ed] text-[#0f764a] border-[#8ecba8]'
              : 'bg-[#fdeaea] text-[#b91c1c] border-[#e5a3a3]'
          }`}
        >
          {isPositiveMood ? (
            <Smile className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Frown className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{deltaLabel}</span>
        </span>
      </button>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lifestyle-modal-title"
      className="fixed inset-0 z-[35] flex items-center justify-center p-3.5 pb-[112px] bg-black/50 backdrop-blur-[3px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[420px] max-h-[calc(100dvh-124px)] overflow-y-auto thin-scroll rounded-3xl p-4">
        {/* Header with Coral/Purple Circular Medallion & Bold Fredoka Title */}
        <div className="flex items-start gap-3 mb-3">
          <div
            aria-hidden="true"
            className="modal-medallion w-12 h-12 rounded-full shrink-0 flex items-center justify-center border-2 mt-0.5 bg-gradient-to-br from-[#fce4f0] via-[#f4defa] to-[#e4d9fc] border-[#c492d9] text-[#7c2276]"
          >
            <LifestyleMedallionIcon card={card} />
          </div>

          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#faf6ef] text-[#7c2276] border border-[#cfa1de] mb-1">
              <Sparkles className="w-3 h-3" />
              Lifestyle Choice
            </span>
            <h2
              id="lifestyle-modal-title"
              className="font-display text-[26px] font-bold tracking-tight text-[#1f1b16] leading-[1.12]"
            >
              {card.title}
            </h2>
          </div>
        </div>

        <p className="text-xs font-semibold text-[#3f3428] leading-relaxed mb-3">
          {card.prompt}
        </p>

        {/* Compact Current Happiness Strip */}
        <div className="modal-inner-box flex items-center justify-between px-3 py-2 mb-3 rounded-xl text-[11.5px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#5c4e3e]">
            <Heart className="w-3.5 h-3.5 text-[#7c2276]" />
            Current Happiness
          </span>
          <span
            className={`inline-flex items-center gap-1 font-mono font-extrabold tabular-nums ${moodTextClass}`}
          >
            <MoodIcon className="w-3.5 h-3.5" />
            {happiness} / 100
          </span>
        </div>

        {/* Two Clear Choice Buttons */}
        <div className="space-y-2.5">
          {renderOptionButton(card.optionA)}
          {renderOptionButton(card.optionB)}
        </div>
      </div>
    </div>
  );
}
