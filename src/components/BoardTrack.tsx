import {
  AlertTriangle,
  Banknote,
  BarChart3,
  BatteryCharging,
  Briefcase,
  Dice5,
  Flame,
  Handshake,
  Heart,
  HeartHandshake,
  Percent,
  ShieldAlert,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';
import {
  BOARD_GRID_SIZE,
  BOARD_SPACES,
  BURNOUT_THRESHOLD,
} from '../data/gameData';
import type { BoardSpace, SpaceType } from '../types/game';

const TILE_GAP_PX = 2.5;

interface BoardTrackProps {
  position: number;
  pawnSlideMs: number;
  displayDice: [number, number | null];
  isDiceTumbling: boolean;
  diceRollCount: number;
  doubleDiceTurnsLeft: number;
  happiness: number;
  wellnessActive: boolean;
  isRolling: boolean;
  disabled: boolean;
  paydayFlashIndex: number | null;
  vacancyTurnsLeft: number;
  rateBumpActive: boolean;
  rateDiscountActive: boolean;
  skipNextPaydays: number;
  stage1Unlocked: boolean;
  lastLogMessage: string;
  onInspectSpace: (index: number) => void;
  onRollDice: () => void;
  onRecoverBurnout: () => void;
}

const SPACE_STYLES: Record<
  SpaceType,
  {
    tileBg: string;
    activeRing: string;
    numColor: string;
    iconColor: string;
    labelColor: string;
    icon: typeof Handshake;
  }
> = {
  // Unified Mystery Deal Opportunity: Rich Emerald Green
  deal: {
    tileBg:
      'bg-gradient-to-b from-[#1D8C5B] to-[#136A44] border-[#0D4F32]',
    activeRing: 'ring-2 ring-[#FDE68A] brightness-110',
    numColor: 'text-emerald-100/80',
    iconColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]',
    labelColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]',
    icon: Handshake,
  },
  // Payday: Warm Gold / Amber
  payday: {
    tileBg:
      'bg-gradient-to-b from-[#F0B429] to-[#CA840C] border-[#965F05]',
    activeRing: 'ring-2 ring-white brightness-105',
    numColor: 'text-[#422703]/80',
    iconColor: 'text-[#2B1702] drop-shadow-[0_1px_0_rgba(255,235,170,0.45)]',
    labelColor: 'text-[#261401]',
    icon: Banknote,
  },
  // Life / Market Event: Deep Royal Blue / Indigo-Purple
  event: {
    tileBg:
      'bg-gradient-to-b from-[#434EC9] to-[#2B2F92] border-[#1E216B]',
    activeRing: 'ring-2 ring-[#FDE68A] brightness-110',
    numColor: 'text-indigo-200/80',
    iconColor: 'text-[#FDE68A] drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]',
    labelColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]',
    icon: Zap,
  },
  // Tax Audit: Crimson Red
  tax_audit: {
    tileBg:
      'bg-gradient-to-b from-[#D22D25] to-[#9B1A15] border-[#73110D]',
    activeRing: 'ring-2 ring-[#FDE68A] brightness-110',
    numColor: 'text-rose-100/85',
    iconColor: 'text-[#FEF08A] drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]',
    labelColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]',
    icon: ShieldAlert,
  },
  // Special Jewel-Tone Spaces: Market Desk (Teal), Side Hustle (Coral), Charity (Violet)
  market: {
    tileBg:
      'bg-gradient-to-b from-[#138A9B] to-[#0A6170] border-[#064550]',
    activeRing: 'ring-2 ring-[#FDE68A] brightness-110',
    numColor: 'text-cyan-100/80',
    iconColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]',
    labelColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]',
    icon: BarChart3,
  },
  side_hustle: {
    tileBg:
      'bg-gradient-to-b from-[#E36246] to-[#BA4129] border-[#8F2E1B]',
    activeRing: 'ring-2 ring-[#FDE68A] brightness-110',
    numColor: 'text-orange-100/85',
    iconColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]',
    labelColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]',
    icon: Flame,
  },
  charity: {
    tileBg:
      'bg-gradient-to-b from-[#7E3AF2] to-[#5821B8] border-[#40158B]',
    activeRing: 'ring-2 ring-[#FDE68A] brightness-110',
    numColor: 'text-violet-200/85',
    iconColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]',
    labelColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]',
    icon: HeartHandshake,
  },
  // Lifestyle Choice: Purple / Teal jewel gradient
  lifestyle: {
    tileBg:
      'bg-gradient-to-br from-[#7C3AED] via-[#4F46E5] to-[#0D9488] border-[#372285]',
    activeRing: 'ring-2 ring-[#FDE68A] brightness-110',
    numColor: 'text-teal-100/85',
    iconColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]',
    labelColor: 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]',
    icon: Sparkles,
  },
};

/** 3D-sculpted tabletop board-game pawn that smoothly slides tile-to-tile around the 36-space track */
function PlayerPawn3D({
  position,
  slideMs,
}: {
  position: number;
  slideMs: number;
}) {
  const space = BOARD_SPACES[position] ?? BOARD_SPACES[0];
  const colIndex = space.gridCol - 1;
  const rowIndex = space.gridRow - 1;
  const totalGapPx = (BOARD_GRID_SIZE - 1) * TILE_GAP_PX;

  return (
    <div
      id="board-player-pawn"
      aria-label="Player pawn token"
      style={{
        width: `calc((100% - ${totalGapPx}px) / ${BOARD_GRID_SIZE})`,
        height: `calc((100% - ${totalGapPx}px) / ${BOARD_GRID_SIZE})`,
        transform: `translate3d(calc(${colIndex * 100}% + ${colIndex * TILE_GAP_PX}px), calc(${rowIndex * 100}% + ${rowIndex * TILE_GAP_PX}px), 0)`,
        transitionProperty: 'transform',
        transitionDuration: `${slideMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.35, 0.05, 0.25, 1)',
        willChange: slideMs > 0 ? 'transform' : 'auto',
      }}
      className="pointer-events-none absolute top-0 left-0 z-20 flex items-center justify-center"
    >
      <div className="relative w-7 h-7 -translate-y-1.5 flex items-end justify-center">
        {/* Soft elliptical ground drop shadow */}
        <span className="absolute bottom-0 w-4 h-1.5 rounded-full bg-black/60 blur-[1.5px]" />

        {/* Sculpted 3D Pawn SVG */}
        <svg
          viewBox="0 0 36 42"
          className="relative w-5.5 h-6.5 drop-shadow-[0_3px_4px_rgba(0,0,0,0.55)]"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="pawnHeadGrad" cx="35%" cy="28%" r="68%">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="45%" stopColor="#F5E6BE" />
              <stop offset="82%" stopColor="#D3A243" />
              <stop offset="100%" stopColor="#8E6116" />
            </radialGradient>
            <linearGradient id="pawnBodyGrad" x1="15%" y1="0%" x2="88%" y2="100%">
              <stop offset="0%" stopColor="#FFFBEF" />
              <stop offset="35%" stopColor="#F0D898" />
              <stop offset="72%" stopColor="#C8922E" />
              <stop offset="100%" stopColor="#7C510F" />
            </linearGradient>
            <linearGradient id="pawnBaseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8C5D14" />
              <stop offset="32%" stopColor="#F5DDA0" />
              <stop offset="68%" stopColor="#C58F2C" />
              <stop offset="100%" stopColor="#6D460B" />
            </linearGradient>
          </defs>

          {/* Flared base foot */}
          <ellipse
            cx="18"
            cy="36.5"
            rx="11.5"
            ry="3.6"
            fill="url(#pawnBaseGrad)"
            stroke="#593607"
            strokeWidth="1.2"
          />
          <path
            d="M7.8 35.5 C8.5 31.5, 11.5 30.2, 18 30.2 C24.5 30.2, 27.5 31.5, 28.2 35.5 Z"
            fill="url(#pawnBaseGrad)"
            stroke="#593607"
            strokeWidth="1"
          />

          {/* Sculpted curved conical torso */}
          <path
            d="M14.2 16.8 C13.5 23.2, 10.6 27.8, 9.6 32.5 C12.5 34, 23.5 34, 26.4 32.5 C25.4 27.8, 22.5 23.2, 21.8 16.8 Z"
            fill="url(#pawnBodyGrad)"
            stroke="#593607"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />

          {/* Collar ring */}
          <ellipse
            cx="18"
            cy="16.8"
            rx="5.4"
            ry="2.1"
            fill="#F9E7B6"
            stroke="#6B440B"
            strokeWidth="1"
          />

          {/* Spherical glossy head */}
          <circle
            cx="18"
            cy="9.8"
            r="6.6"
            fill="url(#pawnHeadGrad)"
            stroke="#593607"
            strokeWidth="1.2"
          />

          {/* Specular glossy crescent highlight on head & body */}
          <ellipse
            cx="15.5"
            cy="7.2"
            rx="2.2"
            ry="1.35"
            transform="rotate(-28 15.5 7.2)"
            fill="#FFFFFF"
            opacity="0.88"
          />
          <path
            d="M14.7 19.5 C14.1 23.8, 12.6 27.2, 11.9 30.2"
            stroke="#FFFFFF"
            strokeWidth="1.35"
            strokeLinecap="round"
            opacity="0.65"
            fill="none"
          />
        </svg>
      </div>
    </div>
  );
}

/** Visual stacked physical card deck on the tabletop board mat */
function StackedCardDeck({
  label,
  tone,
}: {
  label: 'DEALS' | 'EVENTS';
  tone: 'emerald' | 'royal';
}) {
  const isDeals = tone === 'emerald';
  const topCard = isDeals
    ? 'bg-gradient-to-br from-[#1C8B5A] to-[#0E5637] border-[#F2D184]/75'
    : 'bg-gradient-to-br from-[#3F4BC4] to-[#22267A] border-[#F2D184]/75';
  const underCard = isDeals
    ? 'bg-[#0E4A30] border-[#08301E]'
    : 'bg-[#1D2066] border-[#121445]';
  const Icon = isDeals ? Briefcase : Zap;

  return (
    <div
      aria-hidden="true"
      className={`relative w-[42px] h-[56px] shrink-0 select-none ${
        isDeals ? '-rotate-3' : 'rotate-3'
      }`}
    >
      {/* Bottom stacked card 2 */}
      <div
        className={`absolute inset-0 translate-x-[3px] translate-y-[4px] rounded-md border ${underCard} shadow-[0_3px_6px_rgba(0,0,0,0.45)]`}
      />
      {/* Middle stacked card 1 */}
      <div
        className={`absolute inset-0 translate-x-[1.5px] translate-y-[2px] rounded-md border ${underCard}`}
      />
      {/* Top printed card back */}
      <div
        className={`relative w-full h-full rounded-md border p-[3px] flex flex-col items-center justify-center ${topCard} shadow-[0_2px_5px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.28)]`}
      >
        <div className="w-full h-full rounded-[3px] border border-[#F2D184]/45 flex flex-col items-center justify-center gap-1 px-0.5">
          <Icon className="w-3.5 h-3.5 text-[#FBE19C] drop-shadow-xs" />
          <span className="text-[7px] font-extrabold tracking-widest text-[#FFF5D6] leading-none">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}

const DICE_PIP_MAP: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const DICE_FACE_SPECS: Array<{
  face: number;
  transform: (half: number) => string;
}> = [
  { face: 1, transform: (h) => `rotateY(0deg) translateZ(${h}px)` },
  { face: 6, transform: (h) => `rotateY(180deg) translateZ(${h}px)` },
  { face: 2, transform: (h) => `rotateY(90deg) translateZ(${h}px)` },
  { face: 5, transform: (h) => `rotateY(-90deg) translateZ(${h}px)` },
  { face: 3, transform: (h) => `rotateX(90deg) translateZ(${h}px)` },
  { face: 4, transform: (h) => `rotateX(-90deg) translateZ(${h}px)` },
];

const DICE_TARGET_ROTATION: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

/** True 6-sided CSS 3D ivory die with smooth GPU-composited tumble and soft felt landing */
function DieFace3D({
  id,
  value,
  tumbling,
  rollCount,
  compact,
  secondary,
}: {
  id: string;
  value: number;
  tumbling: boolean;
  rollCount: number;
  compact?: boolean;
  secondary?: boolean;
}) {
  const size = compact ? 32 : 38;
  const half = size / 2;
  const target = DICE_TARGET_ROTATION[value] ?? DICE_TARGET_ROTATION[1];
  const spinMs = secondary ? 680 : 620;
  const rotX = rollCount * 720 + target.x;
  const rotY = (secondary ? -rollCount : rollCount) * 720 + target.y;

  return (
    <div
      className="dice-scene-3d relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* Synchronized soft ground shadow on the felt tray */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-1.5 w-[88%] h-2 rounded-full bg-black/60 blur-[2.5px] ${
          tumbling
            ? secondary
              ? 'animate-dice-shadow-delayed'
              : 'animate-dice-shadow'
            : ''
        }`}
      />

      {/* Smooth toss-lift arc wrapper */}
      <div
        className={`w-full h-full dice-cube-3d ${
          tumbling
            ? secondary
              ? 'animate-dice-toss-delayed'
              : 'animate-dice-toss'
            : ''
        }`}
      >
        {/* 6-sided rotating 3D cube */}
        <div
          id={id}
          role="img"
          aria-label={`Dice showing ${value}`}
          className="relative w-full h-full dice-cube-3d"
          style={{
            transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
            transitionProperty: 'transform',
            transitionDuration: rollCount > 0 ? `${spinMs}ms` : '0ms',
            transitionTimingFunction: 'cubic-bezier(0.16, 0.92, 0.24, 1.03)',
            willChange: tumbling ? 'transform' : 'auto',
          }}
        >
          {DICE_FACE_SPECS.map(({ face, transform }) => {
            const pips = DICE_PIP_MAP[face];
            return (
              <div
                key={face}
                style={{ transform: transform(half) }}
                className={`dice-face-3d absolute inset-0 ${
                  compact ? 'rounded-[4.5px] p-[4.5px]' : 'rounded-[5.5px] p-[5.5px]'
                } grid grid-cols-3 grid-rows-3 gap-[1.5px]`}
              >
                {Array.from({ length: 9 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`${
                      compact ? 'w-[5px] h-[5px]' : 'w-[6px] h-[6px]'
                    } rounded-full m-auto ${
                      pips.includes(idx)
                        ? 'bg-[#1D1812] shadow-[inset_0_1px_1px_rgba(0,0,0,0.7),0_0.5px_0_rgba(255,255,255,0.55)] opacity-100'
                        : 'opacity-0'
                    }`}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SpaceTile({
  space,
  isCurrent,
  isPaydayFlash,
  onInspect,
}: {
  space: BoardSpace;
  isCurrent: boolean;
  isPaydayFlash: boolean;
  onInspect: () => void;
}) {
  const style = SPACE_STYLES[space.type];
  const Icon = style.icon;

  return (
    <button
      id={`board-space-${space.index}`}
      type="button"
      onClick={onInspect}
      title={`#${space.index + 1} ${space.label} — ${space.subtitle}`}
      style={{ gridRow: space.gridRow, gridColumn: space.gridCol }}
      className={`game-tile-bevel relative rounded-[5.5px] border px-0.5 py-[2px] flex flex-col items-center justify-center gap-[1px] transition-all duration-150 select-none cursor-pointer overflow-hidden ${
        style.tileBg
      } ${isCurrent ? `${style.activeRing} z-10 scale-[1.04]` : 'hover:brightness-105'} ${
        isPaydayFlash ? 'scale-[1.08] ring-2 ring-amber-200 brightness-110' : ''
      }`}
    >
      {/* Subtle corner tile number */}
      <span
        className={`absolute top-[1.5px] left-[2px] font-mono text-[5.5px] font-extrabold leading-none opacity-85 ${style.numColor}`}
      >
        {space.index + 1}
      </span>

      {/* Bold Centered Icon */}
      <Icon
        className={`w-3.5 h-3.5 stroke-[2.25] shrink-0 mt-[3px] ${style.iconColor}`}
      />

      {/* Crisp Short Label */}
      <span
        className={`w-full text-center text-[6px] font-extrabold leading-none tracking-tighter truncate ${style.labelColor}`}
      >
        {space.shortLabel}
      </span>
    </button>
  );
}

export function BoardTrack({
  position,
  pawnSlideMs,
  displayDice,
  isDiceTumbling,
  diceRollCount,
  doubleDiceTurnsLeft,
  happiness,
  wellnessActive,
  isRolling,
  disabled,
  paydayFlashIndex,
  vacancyTurnsLeft,
  rateBumpActive,
  rateDiscountActive,
  skipNextPaydays,
  stage1Unlocked,
  lastLogMessage,
  onInspectSpace,
  onRollDice,
  onRecoverBurnout,
}: BoardTrackProps) {
  const isBurnedOut = happiness < BURNOUT_THRESHOLD;
  const hasModifiers =
    isBurnedOut ||
    wellnessActive ||
    doubleDiceTurnsLeft > 0 ||
    rateDiscountActive ||
    vacancyTurnsLeft > 0 ||
    rateBumpActive ||
    skipNextPaydays > 0;
  const showTwoDice = doubleDiceTurnsLeft > 0 || displayDice[1] !== null;

  return (
    <main
      id="center-board-zone"
      className="flex-1 min-h-0 flex flex-col justify-center px-1.5 py-1.5 overflow-hidden"
    >
      {/* Active Status Modifiers Strip */}
      {hasModifiers && (
        <div className="flex flex-wrap items-center justify-center gap-1 mb-1.5 shrink-0">
          {isBurnedOut && (
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/35">
              <BatteryCharging className="w-3 h-3" />
              Burnout! Skip 1 turn → 40
            </span>
          )}
          {wellnessActive && (
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-teal-500/15 text-[#0F766E] dark:text-teal-300 border border-teal-500/30">
              <Heart className="w-3 h-3" />
              Wellness (-1 drift)
            </span>
          )}
          {doubleDiceTurnsLeft > 0 && (
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-violet-500/15 text-[#6D28D9] dark:text-violet-300 border border-violet-500/30">
              <HeartHandshake className="w-3 h-3" />
              2× Dice ({doubleDiceTurnsLeft}t)
            </span>
          )}
          {rateDiscountActive && (
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-[#13744A] dark:text-emerald-300 border border-emerald-500/30">
              <Tag className="w-3 h-3" />
              Next Deal -20% Down
            </span>
          )}
          {rateBumpActive && (
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
              <Percent className="w-3 h-3" />
              Next Deal +25% Down
            </span>
          )}
          {vacancyTurnsLeft > 0 && (
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
              <AlertTriangle className="w-3 h-3" />
              Vacancy -$200/mo ({vacancyTurnsLeft}t)
            </span>
          )}
          {skipNextPaydays > 0 && (
            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-stone-500/15 text-stone-700 dark:text-stone-300 border border-stone-500/30">
              Skip Payday ×{skipNextPaydays}
            </span>
          )}
        </div>
      )}

      {/* Walnut Wood Tabletop Outer Frame */}
      <div className="board-wood-frame w-full max-w-[392px] mx-auto aspect-square max-h-full rounded-[18px] p-[5px] flex">
        {/* Thick Beveled Cardboard Game Board Mat (10x10 = 36 outer perimeter tiles) */}
        <div
          style={{
            gridTemplateColumns: `repeat(${BOARD_GRID_SIZE}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${BOARD_GRID_SIZE}, minmax(0, 1fr))`,
            gap: `${TILE_GAP_PX}px`,
          }}
          className="board-cardboard-mat relative w-full h-full rounded-[13px] p-[4px] grid"
        >
          {BOARD_SPACES.map((space) => (
            <SpaceTile
              key={space.index}
              space={space}
              isCurrent={position === space.index}
              isPaydayFlash={paydayFlashIndex === space.index}
              onInspect={() => onInspectSpace(space.index)}
            />
          ))}

          {/* Persistent 3D Sliding Pawn Overlay aligned to the 10x10 tile grid */}
          <div className="pointer-events-none absolute inset-[4px] z-20">
            <PlayerPawn3D
              position={position}
              slideMs={isRolling ? pawnSlideMs : 0}
            />
          </div>

          {/* Central 8x8 Emerald Tabletop Centerpiece */}
          <div
            style={{
              gridRow: `2 / ${BOARD_GRID_SIZE}`,
              gridColumn: `2 / ${BOARD_GRID_SIZE}`,
            }}
            className="board-center-felt rounded-[11px] p-2.5 flex flex-col items-center justify-between text-center relative overflow-hidden"
          >
            {/* Classic Board-Game Emblem Header */}
            <div className="w-full flex flex-col items-center">
              <div className="w-full flex items-center justify-between px-0.5 mb-1">
                <span className="text-[8px] font-bold uppercase tracking-[0.16em] text-[#F5D688]/80">
                  {stage1Unlocked ? 'Stage 2' : 'Tabletop'}
                </span>
                <span
                  id="board-position-indicator"
                  className="font-mono text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-black/25 text-[#FDE68A] border border-[#F5D688]/25 tabular-nums"
                >
                  #{position + 1}/{BOARD_SPACES.length}
                </span>
              </div>

              <div className="px-3.5 py-0.5 rounded-full bg-gradient-to-b from-[#F4CF74] to-[#C88E22] border border-[#FFF2C4]/70 shadow-[0_2px_6px_rgba(0,0,0,0.4)]">
                <span className="font-display block text-[12px] font-bold uppercase tracking-[0.1em] text-[#231403] leading-tight">
                  Rags or Riches
                </span>
              </div>
            </div>

            {/* Middle Row: Stacked DEALS Deck + 3D Dice Roll Tray + Stacked EVENTS Deck */}
            <div className="w-full flex items-center justify-between gap-1.5 px-0.5 my-auto">
              <StackedCardDeck label="DEALS" tone="emerald" />

              {/* Recessed 3D Dice Roll Tray */}
              <div className="dice-tray-recess flex-1 min-w-[92px] h-[64px] rounded-2xl border border-[#C8A152]/40 px-2 flex items-center justify-center gap-3">
                <DieFace3D
                  id="board-die-1"
                  value={displayDice[0]}
                  tumbling={isDiceTumbling}
                  rollCount={diceRollCount}
                  compact={showTwoDice}
                />
                {showTwoDice && (
                  <DieFace3D
                    id="board-die-2"
                    value={displayDice[1] ?? 1}
                    tumbling={isDiceTumbling}
                    rollCount={diceRollCount}
                    compact
                    secondary
                  />
                )}
              </div>

              <StackedCardDeck label="EVENTS" tone="royal" />
            </div>

            {/* Tactile Raised Roll / Burnout Recovery Button + Status Ticker */}
            <div className="w-full flex flex-col items-center gap-1.5">
              {isBurnedOut ? (
                <button
                  id="btn-recover-burnout"
                  type="button"
                  disabled={disabled || isRolling}
                  onClick={onRecoverBurnout}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-2xl font-extrabold text-[11.5px] tracking-wide inline-flex items-center gap-1.5 bg-gradient-to-b from-[#E1483D] to-[#B42318] hover:from-[#EB5A4F] hover:to-[#C62B1F] text-white border border-rose-200/50 border-b-[3px] border-b-[#6F130D] shadow-[0_4px_12px_rgba(0,0,0,0.4)] active:translate-y-[2px] active:border-b disabled:opacity-50 disabled:pointer-events-none transition cursor-pointer"
                >
                  <BatteryCharging className="w-3.5 h-3.5" />
                  <span>Skip Turn to Recover</span>
                </button>
              ) : (
                <button
                  id="btn-roll-dice"
                  type="button"
                  disabled={disabled || isRolling}
                  onClick={onRollDice}
                  className="min-h-[38px] px-4 py-1.5 rounded-2xl font-extrabold text-[12px] tracking-wide inline-flex items-center gap-1.5 bg-gradient-to-b from-[#F5C95B] to-[#D18E14] hover:from-[#F8D373] hover:to-[#DC9A1D] text-[#231403] border border-[#FFF0BF]/70 border-b-[3px] border-b-[#875605] shadow-[0_4px_12px_rgba(0,0,0,0.35)] active:translate-y-[2px] active:border-b disabled:opacity-50 disabled:pointer-events-none transition cursor-pointer"
                >
                  <Dice5 className="w-3.5 h-3.5" />
                  <span>
                    {isDiceTumbling
                      ? 'Rolling...'
                      : isRolling
                        ? 'Moving...'
                        : doubleDiceTurnsLeft > 0
                          ? 'Roll 2 Dice'
                          : 'Roll Dice'}
                  </span>
                </button>
              )}

              <p
                id="board-status-ticker"
                className="text-[9.5px] font-medium text-[#E5F2EA]/90 leading-snug line-clamp-2 w-full px-1 min-h-[24px] flex items-center justify-center"
              >
                {lastLogMessage}
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
