import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BIG_DEALS,
  BOARD_SPACES,
  BOARD_START_INDEX,
  buildEventDeckForProfile,
  buildSmallDealDeck,
  BURNOUT_RECOVERY_HAPPINESS,
  BURNOUT_THRESHOLD,
  CHARITY_CARD,
  CORE_SPLIT_TICKERS,
  CREDIT_POINTS_TARGET,
  generateStockDealCard,
  LIFESTYLE_CARDS,
  MARKET_DESK_EVENTS,
  MILLIONAIRE_STAGE_2_TARGET,
  MYSTERY_SMALL_DEAL_PROBABILITY,
  PAYDAY_HAPPINESS_DRIFT,
  SIDE_HUSTLE_EVENTS,
  STAGE_2_TARGET,
  STARTING_HAPPINESS,
  STARTING_PROFILES,
  STOCK_DEFINITIONS,
  TAX_AUDIT_PLAN_MONTHLY_RATE,
  VACANCY_RESERVE_THRESHOLD,
  WELLNESS_HAPPINESS_DRIFT,
} from '../data/gameData';
import type {
  ActiveModal,
  DealPurchaseMode,
  EventCard,
  GameMode,
  GameState,
  Liability,
  LifestyleCard,
  OwnedAsset,
  PlayerDecisionStats,
  StandardDealCard,
  StartingProfile,
  StockDealCard,
  StockSplitSnapshot,
  ToastItem,
} from '../types/game';
import {
  clampHappiness,
  computeAssetSalePreview,
  computeCharityDonation,
  computeFinancials,
  computeMaintenanceSurge,
  computePaydownPreview,
  computeSpecialStockDividend,
  computeTaxAuditPenalty,
  formatCurrency,
  formatShareCurrency,
  getClassEventPerk,
  getDealAssetClass,
  getEffectiveDealTerms,
  getEffectiveLifestyleOption,
  shuffleDeck,
} from '../utils/finance';

let idCounter = 1;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

function createEmptyDecisionStats(): PlayerDecisionStats {
  return {
    cashDealsBought: 0,
    financedDealsBought: 0,
    stocksBought: 0,
    bargainStocksBought: 0,
    debtsPaidOff: 0,
    lifestyleSpentCount: 0,
    lifestyleSavedCount: 0,
    taxAuditsHit: 0,
    bridgeLoansTaken: 0,
  };
}

function createInitialState(
  profile: StartingProfile | null,
  gameMode: GameMode = 'standard'
): GameState {
  if (!profile) {
    return {
      profile: null,
      gameMode,
      jobIncomeBonus: 0,
      happiness: STARTING_HAPPINESS,
      wellnessActive: false,
      creditPoints: 0,
      creditUnlockCelebrated: false,
      creditUnlockModalOpen: false,
      cashBusinessesBought: 0,
      decisionStats: createEmptyDecisionStats(),
      turn: 0,
      position: BOARD_START_INDEX, // Space 36 (Payday / Start)
      cashOnHand: 0,
      baseExpenses: [],
      assets: [],
      liabilities: [],
      smallDeck: shuffleDeck(buildSmallDealDeck()),
      bigDeck: shuffleDeck(BIG_DEALS),
      eventDeck: shuffleDeck(buildEventDeckForProfile(null)),
      marketDeck: shuffleDeck(MARKET_DESK_EVENTS),
      hustleDeck: shuffleDeck(SIDE_HUSTLE_EVENTS),
      lifestyleDeck: shuffleDeck(LIFESTYLE_CARDS),
      vacancyTurnsLeft: 0,
      rateBumpActive: false,
      rateDiscountActive: false,
      doubleDiceTurnsLeft: 0,
      skipNextPaydays: 0,
      stage1Unlocked: false,
      stage2Unlocked: false,
      lastDiceRoll: null,
      lastLogMessage: 'Choose a starting profile to begin.',
      activeModal: null,
      queuedMilestone: null,
    };
  }

  return {
    profile,
    gameMode,
    jobIncomeBonus: 0,
    happiness: STARTING_HAPPINESS,
    wellnessActive: false,
    creditPoints: 0,
    creditUnlockCelebrated: false,
    creditUnlockModalOpen: false,
    cashBusinessesBought: 0,
    decisionStats: createEmptyDecisionStats(),
    turn: 0,
    position: BOARD_START_INDEX, // Space 36 (Payday / Start)
    cashOnHand: profile.startingCash,
    baseExpenses: profile.baseExpenses.map((e) => ({ ...e })),
    assets: [],
    liabilities: profile.startingLiabilities.map((l) => ({
      ...l,
      id: nextId('lib'),
      isStartingDebt: true,
    })),
    smallDeck: shuffleDeck(buildSmallDealDeck()),
    bigDeck: shuffleDeck(BIG_DEALS),
    eventDeck: shuffleDeck(buildEventDeckForProfile(profile.id)),
    marketDeck: shuffleDeck(MARKET_DESK_EVENTS),
    hustleDeck: shuffleDeck(SIDE_HUSTLE_EVENTS),
    lifestyleDeck: shuffleDeck(LIFESTYLE_CARDS),
    vacancyTurnsLeft: 0,
    rateBumpActive: false,
    rateDiscountActive: false,
    doubleDiceTurnsLeft: 0,
    skipNextPaydays: 0,
    stage1Unlocked: false,
    stage2Unlocked: false,
    lastDiceRoll: null,
    lastLogMessage: `Started as ${profile.title} (${gameMode === 'millionaire' ? 'Millionaire Mode' : 'Standard Mode'}). Roll to enter the ${BOARD_SPACES.length}-space loop!`,
    activeModal: null,
    queuedMilestone: null,
  };
}

const SAVE_STORAGE_KEY = 'rags-or-riches-save-v1';
const SAVE_SCHEMA_VERSION = 1;

function clearSavedGameState(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore storage errors (e.g. private browsing quota)
  }
}

function loadSavedGameState(): GameState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      version?: number;
      state?: Partial<GameState>;
    };
    if (parsed.version !== SAVE_SCHEMA_VERSION || !parsed.state?.profile?.id) {
      return null;
    }
    const matchedProfile = STARTING_PROFILES.find(
      (p) => p.id === parsed.state?.profile?.id
    );
    if (!matchedProfile) return null;

    const saved = parsed.state;
    const gameMode: GameMode =
      saved.gameMode === 'millionaire' ? 'millionaire' : 'standard';
    const base = createInitialState(matchedProfile, gameMode);

    const safePosition =
      typeof saved.position === 'number' &&
      saved.position >= 0 &&
      saved.position < BOARD_SPACES.length
        ? Math.floor(saved.position)
        : base.position;

    return {
      ...base,
      ...saved,
      profile: matchedProfile,
      gameMode,
      position: safePosition,
      turn: typeof saved.turn === 'number' && saved.turn >= 0 ? saved.turn : 0,
      cashOnHand:
        typeof saved.cashOnHand === 'number' && Number.isFinite(saved.cashOnHand)
          ? saved.cashOnHand
          : base.cashOnHand,
      happiness:
        typeof saved.happiness === 'number'
          ? clampHappiness(saved.happiness)
          : base.happiness,
      creditPoints:
        typeof saved.creditPoints === 'number'
          ? Math.max(0, Math.min(CREDIT_POINTS_TARGET, saved.creditPoints))
          : 0,
      cashBusinessesBought:
        typeof saved.cashBusinessesBought === 'number'
          ? Math.max(0, saved.cashBusinessesBought)
          : 0,
      decisionStats: {
        ...createEmptyDecisionStats(),
        ...(saved.decisionStats ?? {}),
      },
      baseExpenses: Array.isArray(saved.baseExpenses)
        ? saved.baseExpenses
        : base.baseExpenses,
      assets: Array.isArray(saved.assets) ? saved.assets : [],
      liabilities: Array.isArray(saved.liabilities)
        ? saved.liabilities
        : base.liabilities,
      smallDeck:
        Array.isArray(saved.smallDeck) && saved.smallDeck.length > 0
          ? saved.smallDeck
          : base.smallDeck,
      bigDeck:
        Array.isArray(saved.bigDeck) && saved.bigDeck.length > 0
          ? saved.bigDeck
          : base.bigDeck,
      eventDeck:
        Array.isArray(saved.eventDeck) && saved.eventDeck.length > 0
          ? saved.eventDeck
          : base.eventDeck,
      marketDeck:
        Array.isArray(saved.marketDeck) && saved.marketDeck.length > 0
          ? saved.marketDeck
          : base.marketDeck,
      hustleDeck:
        Array.isArray(saved.hustleDeck) && saved.hustleDeck.length > 0
          ? saved.hustleDeck
          : base.hustleDeck,
      lifestyleDeck:
        Array.isArray(saved.lifestyleDeck) && saved.lifestyleDeck.length > 0
          ? saved.lifestyleDeck
          : base.lifestyleDeck,
    };
  } catch {
    return null;
  }
}

export interface KpiPulse {
  cash: number;
  passive: number;
  payday: number;
  happiness: number;
}

export function useCashflowGame() {
  const [state, setState] = useState<GameState>(
    () => loadSavedGameState() ?? createInitialState(null)
  );
  const [isRolling, setIsRolling] = useState(false);
  const [isDiceTumbling, setIsDiceTumbling] = useState(false);
  const [diceRollCount, setDiceRollCount] = useState(0);
  const [pawnSlideMs, setPawnSlideMs] = useState(685);
  const [displayDice, setDisplayDice] = useState<[number, number | null]>([4, null]);
  const [paydayFlashIndex, setPaydayFlashIndex] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [kpiPulse, setKpiPulse] = useState<KpiPulse>({
    cash: 0,
    passive: 0,
    payday: 0,
    happiness: 0,
  });

  const timersRef = useRef<number[]>([]);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Persist active game progress automatically between browser refreshes
  useEffect(() => {
    if (isRolling) return;
    if (!state.profile) {
      clearSavedGameState();
      return;
    }
    try {
      window.localStorage.setItem(
        SAVE_STORAGE_KEY,
        JSON.stringify({
          version: SAVE_SCHEMA_VERSION,
          savedAt: Date.now(),
          state,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [state, isRolling]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const financials = useMemo(() => computeFinancials(state), [state]);

  const prevMetricsRef = useRef({
    cash: state.cashOnHand,
    passive: financials.passiveIncome,
    payday: financials.nextPayday,
    happiness: state.happiness,
    profileId: state.profile?.id ?? null,
  });

  useEffect(() => {
    const prev = prevMetricsRef.current;
    const currentProfileId = state.profile?.id ?? null;

    if (prev.profileId === currentProfileId && currentProfileId !== null) {
      const cashChanged = prev.cash !== state.cashOnHand;
      const passiveChanged = prev.passive !== financials.passiveIncome;
      const paydayChanged = prev.payday !== financials.nextPayday;
      const happinessChanged = prev.happiness !== state.happiness;

      if (cashChanged || passiveChanged || paydayChanged || happinessChanged) {
        setKpiPulse((p) => ({
          cash: cashChanged ? p.cash + 1 : p.cash,
          passive: passiveChanged ? p.passive + 1 : p.passive,
          payday: paydayChanged ? p.payday + 1 : p.payday,
          happiness: happinessChanged ? p.happiness + 1 : p.happiness,
        }));
      }
    }

    prevMetricsRef.current = {
      cash: state.cashOnHand,
      passive: financials.passiveIncome,
      payday: financials.nextPayday,
      happiness: state.happiness,
      profileId: currentProfileId,
    };
  }, [
    state.cashOnHand,
    state.happiness,
    state.profile?.id,
    financials.passiveIncome,
    financials.nextPayday,
  ]);

  const pushToast = useCallback(
    (label: string, tone: ToastItem['tone'] = 'neutral', detail?: string) => {
      const id = nextId('toast');
      setToasts((prev) => [{ id, label, detail, tone }, ...prev].slice(0, 2));
      const t = window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3000);
      timersRef.current.push(t);
    },
    []
  );

  const checkAndAttachMilestone = useCallback(
    (nextState: GameState, allowImmediateModal: boolean): GameState => {
      const snap = computeFinancials(nextState);

      // Rule: Negative monthly cash flow (Total Income - Total Expenses < $0) = Instant Game Over
      if (nextState.profile && snap.nextPayday < 0) {
        return {
          ...nextState,
          activeModal: {
            type: 'game_over',
            reason:
              'Your monthly expenses exceeded your total monthly income, dropping your monthly cash flow below $0.',
            monthlyCashFlow: snap.nextPayday,
          },
          queuedMilestone: null,
          lastLogMessage: `Game Over: Insolvent (${formatCurrency(snap.nextPayday, { signed: true })}/mo).`,
        };
      }

      if (!nextState.stage1Unlocked && snap.passiveIncome > snap.totalExpenses) {
        return {
          ...nextState,
          stage1Unlocked: true,
          activeModal:
            allowImmediateModal && !nextState.activeModal
              ? { type: 'stage1_banner' }
              : nextState.activeModal,
          queuedMilestone:
            allowImmediateModal && !nextState.activeModal ? null : 'stage1',
        };
      }

      const stage2TargetMet =
        nextState.gameMode === 'millionaire'
          ? snap.netWorth >= MILLIONAIRE_STAGE_2_TARGET
          : snap.passiveIncome >= STAGE_2_TARGET;

      if (
        nextState.stage1Unlocked &&
        !nextState.stage2Unlocked &&
        stage2TargetMet
      ) {
        return {
          ...nextState,
          stage2Unlocked: true,
          activeModal:
            allowImmediateModal && !nextState.activeModal
              ? { type: 'stage2_banner' }
              : nextState.activeModal,
          queuedMilestone:
            allowImmediateModal && !nextState.activeModal ? null : 'stage2',
        };
      }
      return nextState;
    },
    []
  );

  const finishTurnTick = useCallback(
    (
      current: GameState,
      hadVacancyBeforeTurn: boolean
    ): { next: GameState; vacancyEnded: boolean } => {
      let next = { ...current };
      let vacancyEnded = false;

      if (hadVacancyBeforeTurn && next.vacancyTurnsLeft > 0) {
        const remaining = next.vacancyTurnsLeft - 1;
        next.vacancyTurnsLeft = remaining;
        if (remaining === 0) {
          vacancyEnded = true;
        }
      }
      if (!next.activeModal && next.queuedMilestone) {
        const milestone = next.queuedMilestone;
        next = {
          ...next,
          queuedMilestone: null,
          activeModal:
            milestone === 'stage1'
              ? { type: 'stage1_banner' }
              : { type: 'stage2_banner' },
        };
      }
      return {
        next: checkAndAttachMilestone(next, true),
        vacancyEnded,
      };
    },
    [checkAndAttachMilestone]
  );

  const startGame = useCallback(
    (profileId: StartingProfile['id'], gameMode: GameMode = 'standard') => {
      clearTimers();
      setIsRolling(false);
      setIsDiceTumbling(false);
      setDiceRollCount(0);
      setPaydayFlashIndex(null);
      setDisplayDice([4, null]);
      setToasts([]);
      const profile =
        STARTING_PROFILES.find((p) => p.id === profileId) ?? STARTING_PROFILES[0];
      const fresh = createInitialState(profile, gameMode);
      stateRef.current = fresh;
      setState(fresh);
      pushToast(
        profile.title,
        'neutral',
        `${gameMode === 'millionaire' ? 'Millionaire' : 'Standard'} · Cash ${formatCurrency(profile.startingCash)}`
      );
    },
    [clearTimers, pushToast]
  );

  const openProfileSelector = useCallback(() => {
    clearTimers();
    clearSavedGameState();
    setIsRolling(false);
    setIsDiceTumbling(false);
    setDiceRollCount(0);
    setPaydayFlashIndex(null);
    setDisplayDice([4, null]);
    const empty = createInitialState(null, stateRef.current.gameMode);
    stateRef.current = empty;
    setState(empty);
  }, [clearTimers]);

  const inspectSpace = useCallback((spaceIndex: number) => {
    const space = BOARD_SPACES[spaceIndex];
    if (!space) return;
    setState((prev) => ({
      ...prev,
      lastLogMessage: `#${space.index + 1} ${space.label}: ${space.subtitle}`,
    }));
  }, []);

  const rollDice = useCallback(() => {
    const current = stateRef.current;
    if (
      !current.profile ||
      isRolling ||
      current.activeModal ||
      current.happiness < BURNOUT_THRESHOLD
    ) {
      return;
    }

    setIsRolling(true);
    setIsDiceTumbling(true);
    const useDouble = current.doubleDiceTurnsLeft > 0;
    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = useDouble ? Math.floor(Math.random() * 6) + 1 : null;
    const rolled = die1 + (die2 ?? 0);
    const startPos = current.position;
    const hadVacancy = current.vacancyTurnsLeft > 0;
    const slideMs = (rolled > 6 ? 130 : 185) + 500;
    const diceSettleMs = useDouble ? 680 : 620;
    setPawnSlideMs(slideMs);
    setDisplayDice([die1, die2]);
    setDiceRollCount((c) => c + 1);

    const diceStopTimer = window.setTimeout(() => {
      setIsDiceTumbling(false);
    }, diceSettleMs);
    timersRef.current.push(diceStopTimer);

    const startHopTimer = window.setTimeout(() => {
      const pathIndices: number[] = [];
      for (let i = 1; i <= rolled; i += 1) {
        pathIndices.push((startPos + i) % BOARD_SPACES.length);
      }

      let shortfallNeeded = 0;
      let uncollectedPaydays = 0;
      let totalPaydayAdded = 0;
      let skippedCount = 0;

      pathIndices.forEach((tileIdx, stepIdx) => {
        const hopTimer = window.setTimeout(() => {
          const isPaydayTile = BOARD_SPACES[tileIdx].type === 'payday';

          if (isPaydayTile) {
            setPaydayFlashIndex(tileIdx);
            const clearFlash = window.setTimeout(() => {
              setPaydayFlashIndex(null);
            }, slideMs);
            timersRef.current.push(clearFlash);

            const cur = stateRef.current;
            const snap = computeFinancials(cur);
            const driftPerPayday = cur.wellnessActive
              ? WELLNESS_HAPPINESS_DRIFT
              : PAYDAY_HAPPINESS_DRIFT;
            const nextHappiness = clampHappiness(cur.happiness + driftPerPayday);

            if (cur.skipNextPaydays > 0) {
              skippedCount += 1;
              const stepped: GameState = {
                ...cur,
                position: tileIdx,
                lastDiceRoll: rolled,
                skipNextPaydays: cur.skipNextPaydays - 1,
                happiness: nextHappiness,
              };
              stateRef.current = stepped;
              setState(stepped);
              pushToast('Payday Skipped', 'neutral', 'Deferred bill settled');
            } else if (cur.cashOnHand + snap.nextPayday < 0) {
              if (shortfallNeeded === 0) {
                shortfallNeeded = Math.abs(cur.cashOnHand + snap.nextPayday);
              } else {
                uncollectedPaydays += 1;
              }
              const stepped: GameState = {
                ...cur,
                position: tileIdx,
                lastDiceRoll: rolled,
                happiness: nextHappiness,
              };
              stateRef.current = stepped;
              setState(stepped);
            } else {
              const nextCash = cur.cashOnHand + snap.nextPayday;
              totalPaydayAdded += snap.nextPayday;
              const stepped: GameState = {
                ...cur,
                position: tileIdx,
                lastDiceRoll: rolled,
                cashOnHand: nextCash,
                happiness: nextHappiness,
              };
              stateRef.current = stepped;
              setState(stepped);

              pushToast(
                `${formatCurrency(snap.nextPayday, { signed: true })} Payday!`,
                snap.nextPayday >= 0 ? 'positive' : 'negative',
                `Cash ${formatCurrency(nextCash)} · Mood ${driftPerPayday}`
              );
              if (
                cur.happiness >= BURNOUT_THRESHOLD &&
                nextHappiness < BURNOUT_THRESHOLD
              ) {
                pushToast(
                  'Burnout Warning!',
                  'negative',
                  'Skip next turn to recover to 40'
                );
              }
            }
          } else {
            const cur = stateRef.current;
            const stepped: GameState = {
              ...cur,
              position: tileIdx,
              lastDiceRoll: rolled,
            };
            stateRef.current = stepped;
            setState(stepped);
          }

          if (stepIdx === pathIndices.length - 1) {
            const settleTimer = window.setTimeout(() => {
              setIsRolling(false);

              const prev = stateRef.current;
              const cashOnHand = prev.cashOnHand;
              const nextHappiness = prev.happiness;
              const skipNextPaydays = prev.skipNextPaydays;
              const landedSpace = BOARD_SPACES[tileIdx];
              const nextTurn = prev.turn + 1;
              const nextDoubleDice = useDouble
                ? Math.max(0, prev.doubleDiceTurnsLeft - 1)
                : prev.doubleDiceTurnsLeft;

              if (shortfallNeeded > 0) {
                const nextState: GameState = {
                  ...prev,
                  position: tileIdx,
                  lastDiceRoll: rolled,
                  turn: nextTurn,
                  cashOnHand,
                  happiness: nextHappiness,
                  skipNextPaydays,
                  doubleDiceTurnsLeft: nextDoubleDice,
                  lastLogMessage: `Shortfall ${formatCurrency(shortfallNeeded)}. Resolve without negative cash.`,
                  activeModal: {
                    type: 'payday_shortfall',
                    shortfall: shortfallNeeded,
                    paydaysRemaining: uncollectedPaydays,
                  },
                };
                stateRef.current = nextState;
                setState(nextState);
                return;
              }

              const applyStockSplitIfNeeded = (
                drawnCard: EventCard,
                currentAssets: OwnedAsset[]
              ): {
                card: EventCard;
                assets: OwnedAsset[];
                splitToast?: {
                  label: string;
                  tone: ToastItem['tone'];
                  detail: string;
                };
              } => {
                if (
                  drawnCard.effectType !== 'stock_split' &&
                  drawnCard.effectType !== 'reverse_stock_split'
                ) {
                  return { card: drawnCard, assets: currentAssets };
                }

                const ticker =
                  CORE_SPLIT_TICKERS[
                    Math.floor(Math.random() * CORE_SPLIT_TICKERS.length)
                  ];
                const stockDef = STOCK_DEFINITIONS[ticker];
                const multiplier: 2 | 0.5 =
                  drawnCard.effectType === 'stock_split' ? 2 : 0.5;
                const held = currentAssets.find(
                  (a) => a.stockTicker === ticker
                );

                const beforeShares = held?.shares ?? 0;
                const beforeValue = Math.round(held?.costBasis ?? 0);
                const afterValue =
                  beforeValue > 0 ? Math.round(beforeValue * multiplier) : 0;
                const afterShares =
                  beforeShares > 0
                    ? multiplier === 2
                      ? beforeShares * 2
                      : Math.max(1, Math.round(beforeShares * 0.5))
                    : 0;
                const netDelta = afterValue - beforeValue;

                const snapshot: StockSplitSnapshot = {
                  ticker,
                  stockName: stockDef.name,
                  multiplier,
                  beforeShares,
                  afterShares,
                  beforeValue,
                  afterValue,
                  netDelta,
                };

                if (!held || beforeShares === 0) {
                  return {
                    card: { ...drawnCard, splitSnapshot: snapshot },
                    assets: currentAssets,
                  };
                }

                const updatedAssets = currentAssets.map((asset) => {
                  if (asset.id !== held.id) return asset;
                  const divPerShare =
                    asset.dividendPerShare ?? stockDef.monthlyDividend;
                  return {
                    ...asset,
                    shares: afterShares,
                    costBasis: afterValue,
                    avgCostPerShare: Number(
                      (afterValue / afterShares).toFixed(2)
                    ),
                    monthlyCashFlow: Number(
                      (afterShares * divPerShare).toFixed(2)
                    ),
                  };
                });

                return {
                  card: { ...drawnCard, splitSnapshot: snapshot },
                  assets: updatedAssets,
                  splitToast: {
                    label: `${ticker} ${multiplier === 2 ? '2× Split!' : 'Reverse Split'}`,
                    tone: netDelta >= 0 ? 'gold' : 'negative',
                    detail: `${formatCurrency(netDelta, { signed: true })} holding value`,
                  },
                };
              };

              let smallDeck = prev.smallDeck;
              let bigDeck = prev.bigDeck;
              let eventDeck = prev.eventDeck;
              let marketDeck = prev.marketDeck;
              let hustleDeck = prev.hustleDeck;
              let lifestyleDeck = prev.lifestyleDeck;
              let nextAssets = prev.assets;
              let activeModal: ActiveModal = null;
              let logMsg = `Rolled ${rolled} → ${landedSpace.label}`;
              let splitToastToPush:
                | { label: string; tone: ToastItem['tone']; detail: string }
                | undefined;

              if (landedSpace.type === 'deal') {
                const drawSmall = Math.random() < MYSTERY_SMALL_DEAL_PROBABILITY;
                if (drawSmall) {
                  if (smallDeck.length === 0) {
                    smallDeck = shuffleDeck(buildSmallDealDeck());
                  }
                  const [entry, ...rest] = smallDeck;
                  smallDeck = rest;
                  if (entry.entryType === 'stock') {
                    const stockCard = generateStockDealCard(entry.ticker);
                    activeModal = { type: 'stock_deal', card: stockCard };
                    logMsg = `Rolled ${rolled} → Deal: ${stockCard.ticker} @ ${formatShareCurrency(stockCard.currentPrice)}`;
                  } else {
                    activeModal = { type: 'deal', card: entry.card };
                    logMsg = `Rolled ${rolled} → Deal: Small Deal`;
                  }
                } else {
                  if (bigDeck.length === 0) bigDeck = shuffleDeck(BIG_DEALS);
                  const [card, ...rest] = bigDeck;
                  bigDeck = rest;
                  activeModal = { type: 'deal', card };
                  logMsg = `Rolled ${rolled} → Deal: Big Deal`;
                }
              } else if (landedSpace.type === 'event') {
                if (eventDeck.length === 0)
                  eventDeck = shuffleDeck(
                    buildEventDeckForProfile(prev.profile?.id)
                  );
                const [drawn, ...rest] = eventDeck;
                eventDeck = rest;
                const splitRes = applyStockSplitIfNeeded(drawn, nextAssets);
                nextAssets = splitRes.assets;
                splitToastToPush = splitRes.splitToast;
                activeModal = { type: 'event', card: splitRes.card };
                logMsg = splitRes.card.splitSnapshot
                  ? `Rolled ${rolled} → ${splitRes.card.splitSnapshot.ticker} ${splitRes.card.title}`
                  : `Rolled ${rolled} → ${splitRes.card.tag}`;
              } else if (landedSpace.type === 'lifestyle') {
                if (lifestyleDeck.length === 0)
                  lifestyleDeck = shuffleDeck(LIFESTYLE_CARDS);
                const [card, ...rest] = lifestyleDeck;
                lifestyleDeck = rest;
                activeModal = { type: 'lifestyle', card };
                logMsg = `Rolled ${rolled} → Lifestyle Choice`;
              } else if (landedSpace.type === 'market') {
                if (marketDeck.length === 0)
                  marketDeck = shuffleDeck(MARKET_DESK_EVENTS);
                const [drawn, ...rest] = marketDeck;
                marketDeck = rest;
                const splitRes = applyStockSplitIfNeeded(drawn, nextAssets);
                nextAssets = splitRes.assets;
                splitToastToPush = splitRes.splitToast;
                activeModal = { type: 'event', card: splitRes.card };
                logMsg = splitRes.card.splitSnapshot
                  ? `Rolled ${rolled} → ${splitRes.card.splitSnapshot.ticker} ${splitRes.card.title}`
                  : `Rolled ${rolled} → Market Desk`;
              } else if (landedSpace.type === 'side_hustle') {
                if (hustleDeck.length === 0)
                  hustleDeck = shuffleDeck(SIDE_HUSTLE_EVENTS);
                const [card, ...rest] = hustleDeck;
                hustleDeck = rest;
                activeModal = { type: 'event', card };
                logMsg = `Rolled ${rolled} → Side Hustle`;
              } else if (landedSpace.type === 'charity') {
                activeModal = { type: 'event', card: CHARITY_CARD };
                logMsg = `Rolled ${rolled} → Charity Fast-Track`;
              } else if (landedSpace.type === 'tax_audit') {
                const { penalty } = computeTaxAuditPenalty(cashOnHand);
                activeModal = {
                  type: 'tax_audit',
                  penalty,
                  cashAtLanding: cashOnHand,
                };
                logMsg = `Rolled ${rolled} → Tax Audit (${formatCurrency(penalty)})`;
              } else {
                logMsg =
                  skippedCount > 0
                    ? `Rolled ${rolled} → Payday skipped`
                    : `Rolled ${rolled} → Payday ${formatCurrency(totalPaydayAdded, { signed: true })}!`;
              }

              const nextDecisionStats: PlayerDecisionStats =
                landedSpace.type === 'tax_audit'
                  ? {
                      ...prev.decisionStats,
                      taxAuditsHit: prev.decisionStats.taxAuditsHit + 1,
                    }
                  : prev.decisionStats;

              let updated: GameState = {
                ...prev,
                position: tileIdx,
                lastDiceRoll: rolled,
                turn: nextTurn,
                cashOnHand,
                happiness: nextHappiness,
                skipNextPaydays,
                doubleDiceTurnsLeft: nextDoubleDice,
                decisionStats: nextDecisionStats,
                assets: nextAssets,
                smallDeck,
                bigDeck,
                eventDeck,
                marketDeck,
                hustleDeck,
                lifestyleDeck,
                activeModal,
                lastLogMessage: logMsg,
              };

              if (splitToastToPush) {
                pushToast(
                  splitToastToPush.label,
                  splitToastToPush.tone,
                  splitToastToPush.detail
                );
              }

              let vacancyEnded = false;
              if (landedSpace.type === 'payday') {
                const res = finishTurnTick(updated, hadVacancy);
                updated = res.next;
                vacancyEnded = res.vacancyEnded;
              } else if (hadVacancy && updated.vacancyTurnsLeft > 0) {
                const remaining = updated.vacancyTurnsLeft - 1;
                updated.vacancyTurnsLeft = remaining;
                if (remaining === 0) {
                  vacancyEnded = true;
                }
              }

              if (vacancyEnded) {
                pushToast(
                  'Vacancy Spike Ended',
                  'positive',
                  'Passive cash flow restored'
                );
              }

              updated = checkAndAttachMilestone(
                updated,
                landedSpace.type === 'payday'
              );
              stateRef.current = updated;
              setState(updated);
            }, slideMs + 80);
            timersRef.current.push(settleTimer);
          }
        }, stepIdx * slideMs);
        timersRef.current.push(hopTimer);
      });
    }, diceSettleMs + 40);
    timersRef.current.push(startHopTimer);
  }, [checkAndAttachMilestone, finishTurnTick, isRolling, pushToast]);

  const passDeal = useCallback(() => {
    const prev = stateRef.current;
    const label =
      prev.activeModal?.type === 'deal'
        ? prev.activeModal.card.title
        : prev.activeModal?.type === 'stock_deal'
          ? `${prev.activeModal.card.ticker} @ ${formatShareCurrency(prev.activeModal.card.currentPrice)}`
          : 'Deal';
    const { next } = finishTurnTick(
      {
        ...prev,
        activeModal: null,
        lastLogMessage: `Passed: ${label}`,
      },
      false
    );
    stateRef.current = next;
    setState(next);
  }, [finishTurnTick]);

  const executeDeal = useCallback(
    (card: StandardDealCard, mode: DealPurchaseMode) => {
      const prev = stateRef.current;
      const assetClass = getDealAssetClass(card);
      const usesFinancing =
        mode === 'bridge_loan' || (mode === 'full' && card.debt > 0);

      if (usesFinancing) {
        if (
          assetClass === 'real_estate' &&
          prev.creditPoints < CREDIT_POINTS_TARGET
        ) {
          return;
        }
        if (assetClass === 'business' && prev.cashBusinessesBought < 1) {
          return;
        }
      }

      const snap = computeFinancials(prev);
      const terms = getEffectiveDealTerms(
        card,
        mode,
        prev.cashOnHand,
        prev.rateBumpActive,
        prev.rateDiscountActive,
        snap,
        prev.vacancyTurnsLeft
      );

      if (!terms.canAfford) return;

      const assetId = nextId('asset');
      const newLiabilities: Liability[] = [...prev.liabilities];
      let linkedLiabilityId: string | undefined;

      if (terms.financedDebtAdded > 0) {
        linkedLiabilityId = nextId('lib');
        newLiabilities.push({
          id: linkedLiabilityId,
          name: `${card.title} Financing`,
          kind: 'financed_asset',
          balance: terms.financedDebtAdded,
          monthlyExpense: 0,
          linkedAssetId: assetId,
        });
      }

      if (terms.bridgeLoanAdded > 0) {
        newLiabilities.push({
          id: nextId('bridge'),
          name: `Bridge Loan (${card.title})`,
          kind: 'bridge_loan',
          balance: terms.bridgeLoanAdded,
          monthlyExpense: terms.bridgeLoanMonthlyExpense,
        });
      }

      const newAsset: OwnedAsset = {
        id: assetId,
        dealId: card.id,
        title: card.title,
        category: card.category,
        tier: card.tier,
        costBasis: terms.totalCost,
        monthlyCashFlow: terms.netMonthlyCashFlowAdded,
        ownershipPct: 100,
        linkedLiabilityId,
      };

      const isAllCashPurchase =
        terms.financedDebtAdded === 0 && terms.bridgeLoanAdded === 0;
      const boughtBusinessInCash =
        assetClass === 'business' && isAllCashPurchase;
      const nextCashBusinessesBought = boughtBusinessInCash
        ? prev.cashBusinessesBought + 1
        : prev.cashBusinessesBought;
      const unlockedBusinessLoans =
        boughtBusinessInCash && prev.cashBusinessesBought === 0;

      const nextStats: PlayerDecisionStats = {
        ...prev.decisionStats,
        cashDealsBought:
          prev.decisionStats.cashDealsBought + (isAllCashPurchase ? 1 : 0),
        financedDealsBought:
          prev.decisionStats.financedDealsBought + (isAllCashPurchase ? 0 : 1),
        bridgeLoansTaken:
          prev.decisionStats.bridgeLoansTaken +
          (terms.bridgeLoanAdded > 0 ? 1 : 0),
      };

      const { next } = finishTurnTick(
        {
          ...prev,
          cashOnHand: terms.cashAfter,
          cashBusinessesBought: nextCashBusinessesBought,
          decisionStats: nextStats,
          assets: [...prev.assets, newAsset],
          liabilities: newLiabilities,
          rateBumpActive: mode === 'cash' ? prev.rateBumpActive : false,
          rateDiscountActive: mode === 'cash' ? prev.rateDiscountActive : false,
          activeModal: null,
          lastLogMessage:
            mode === 'bridge_loan'
              ? `Bridge Loan · +${formatCurrency(terms.netMonthlyCashFlowAdded)}/mo passive`
              : mode === 'cash'
                ? `Bought in Cash · +${formatCurrency(terms.netMonthlyCashFlowAdded)}/mo passive`
                : `Bought · +${formatCurrency(terms.netMonthlyCashFlowAdded)}/mo passive`,
        },
        false
      );

      stateRef.current = next;
      setState(next);

      pushToast(
        `+${formatCurrency(terms.netMonthlyCashFlowAdded)}/mo Passive`,
        'positive',
        mode === 'bridge_loan'
          ? `Bridge +${formatCurrency(terms.bridgeLoanMonthlyExpense)}/mo exp`
          : `Cash ${formatCurrency(terms.cashAfter)}`
      );

      if (unlockedBusinessLoans) {
        pushToast(
          'Business Loans Unlocked!',
          'gold',
          'Bought 1st business in cash'
        );
      }
    },
    [finishTurnTick, pushToast]
  );

  const buyStockShares = useCallback(
    (card: StockDealCard, sharesToBuy: number) => {
      const prev = stateRef.current;
      const qty = Math.floor(sharesToBuy);
      if (qty <= 0) return;

      const totalCost = qty * card.currentPrice;
      if (totalCost > prev.cashOnHand) return;

      const existing = prev.assets.find((a) => a.stockTicker === card.ticker);
      const updatedAssets: OwnedAsset[] = existing
        ? prev.assets.map((asset) => {
            if (asset.id !== existing.id) return asset;
            const totalShares = (asset.shares ?? 0) + qty;
            const totalBasis = asset.costBasis + totalCost;
            const totalMonthlyDividend = Number(
              (totalShares * card.monthlyDividend).toFixed(2)
            );
            return {
              ...asset,
              title: `${card.ticker} · ${card.name}`,
              shares: totalShares,
              costBasis: totalBasis,
              avgCostPerShare: Number((totalBasis / totalShares).toFixed(2)),
              monthlyCashFlow: totalMonthlyDividend,
              dividendPerShare: card.monthlyDividend,
            };
          })
        : [
            ...prev.assets,
            {
              id: nextId(`stock-${card.ticker.toLowerCase()}`),
              dealId: card.id,
              title: `${card.ticker} · ${card.name}`,
              category: card.stockType,
              tier: 'small',
              costBasis: totalCost,
              monthlyCashFlow: Number((qty * card.monthlyDividend).toFixed(2)),
              ownershipPct: 100,
              stockTicker: card.ticker,
              stockType: card.stockType,
              shares: qty,
              avgCostPerShare: card.currentPrice,
              dividendPerShare: card.monthlyDividend,
            },
          ];

      const dividendAdded = Number((qty * card.monthlyDividend).toFixed(2));
      const cashAfter = prev.cashOnHand - totalCost;
      const isBargainRange =
        card.variant === 'crash' || card.variant === 'bargain';

      const { next } = finishTurnTick(
        {
          ...prev,
          cashOnHand: cashAfter,
          decisionStats: {
            ...prev.decisionStats,
            stocksBought: prev.decisionStats.stocksBought + 1,
            bargainStocksBought:
              prev.decisionStats.bargainStocksBought + (isBargainRange ? 1 : 0),
          },
          assets: updatedAssets,
          activeModal: null,
          lastLogMessage: `Bought ${qty} ${card.ticker} @ ${formatShareCurrency(card.currentPrice)} (${formatCurrency(totalCost)})`,
        },
        false
      );

      stateRef.current = next;
      setState(next);

      pushToast(
        dividendAdded > 0
          ? `+${formatShareCurrency(dividendAdded)}/mo Div`
          : `Bought ${qty} ${card.ticker}`,
        'positive',
        `${qty} sh @ ${formatShareCurrency(card.currentPrice)} · Cash ${formatCurrency(cashAfter)}`
      );
    },
    [finishTurnTick, pushToast]
  );

  const sellStockShares = useCallback(
    (card: StockDealCard, sharesToSell: number) => {
      const prev = stateRef.current;
      const existing = prev.assets.find((a) => a.stockTicker === card.ticker);
      if (!existing || !existing.shares || existing.shares <= 0) return;

      const qty = Math.min(existing.shares, Math.floor(sharesToSell));
      if (qty <= 0) return;

      const proceeds = qty * card.currentPrice;
      const avgCost = existing.avgCostPerShare ?? existing.costBasis / existing.shares;
      const costSold = Math.round(avgCost * qty);
      const realizedProfit = proceeds - costSold;
      const remainingShares = existing.shares - qty;

      const updatedAssets: OwnedAsset[] =
        remainingShares === 0
          ? prev.assets.filter((a) => a.id !== existing.id)
          : prev.assets.map((asset) => {
              if (asset.id !== existing.id) return asset;
              const remainingBasis = Math.max(0, asset.costBasis - costSold);
              return {
                ...asset,
                shares: remainingShares,
                costBasis: remainingBasis,
                avgCostPerShare: Number((remainingBasis / remainingShares).toFixed(2)),
                monthlyCashFlow: Number(
                  (remainingShares * (asset.dividendPerShare ?? card.monthlyDividend)).toFixed(2)
                ),
              };
            });

      const cashAfter = prev.cashOnHand + proceeds;

      const { next } = finishTurnTick(
        {
          ...prev,
          cashOnHand: cashAfter,
          assets: updatedAssets,
          activeModal: null,
          lastLogMessage: `Sold ${qty} ${card.ticker} @ ${formatShareCurrency(card.currentPrice)} (${formatCurrency(realizedProfit, { signed: true })} P/L)`,
        },
        false
      );

      stateRef.current = next;
      setState(next);

      pushToast(
        `+${formatCurrency(proceeds)} Cash`,
        realizedProfit >= 0 ? 'gold' : 'neutral',
        `Sold ${qty} ${card.ticker} (${formatCurrency(realizedProfit, { signed: true })} P/L)`
      );
    },
    [finishTurnTick, pushToast]
  );

  const resolveEvent = useCallback(
    (
      card: EventCard,
      choice:
        | 'pay_cash'
        | 'take_credit'
        | 'skip_payday'
        | 'acknowledge'
        | 'pass'
        | { type: 'sell_asset'; assetId: string }
    ) => {
      const prev = stateRef.current;
      const snap = computeFinancials(prev);
      const classPerk = getClassEventPerk(prev.profile?.id, card.effectType);
      let next: GameState = { ...prev, activeModal: null };
      let toastToPush: {
        label: string;
        tone: ToastItem['tone'];
        detail?: string;
      } | null = null;

      if (classPerk?.waived) {
        next.lastLogMessage = `${card.title}: ${classPerk.badgeText}`;
        const { next: finalState } = finishTurnTick(next, false);
        stateRef.current = finalState;
        setState(finalState);
        pushToast(classPerk.badgeText, 'gold', classPerk.reason);
        return;
      }

      switch (card.effectType) {
        case 'repair_or_credit': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 1200) {
            next.cashOnHand = prev.cashOnHand - 1200;
            next.lastLogMessage = 'Paid $1,200 repair / medical bill.';
            toastToPush = { label: '-$1,200 Cash', tone: 'negative', detail: 'Bill paid' };
          } else {
            next.liabilities = [
              ...prev.liabilities,
              {
                id: nextId('evcredit'),
                name: 'Emergency Credit Liability',
                kind: 'credit_event',
                balance: 1200,
                monthlyExpense: 150,
              },
            ];
            next.lastLogMessage = 'Added $1,200 Credit Debt (+$150/mo).';
            toastToPush = { label: '+$150/mo Expense', tone: 'negative', detail: '$1,200 debt added' };
          }
          break;
        }

        case 'transmission_repair': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 1500) {
            next.cashOnHand = prev.cashOnHand - 1500;
            next.lastLogMessage = 'Paid $1,500 cash for Transmission Overhaul.';
            toastToPush = { label: '-$1,500 Cash', tone: 'negative', detail: 'Transmission fixed' };
          } else {
            next.liabilities = [
              ...prev.liabilities,
              {
                id: nextId('evcredit'),
                name: 'Auto Repair Credit',
                kind: 'credit_event',
                balance: 1500,
                monthlyExpense: 180,
              },
            ];
            next.lastLogMessage = 'Financed $1,500 Auto Repair (+$180/mo).';
            toastToPush = { label: '+$180/mo Expense', tone: 'negative', detail: '$1,500 debt added' };
          }
          break;
        }

        case 'tax_or_skip_payday': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 800) {
            next.cashOnHand = prev.cashOnHand - 800;
            next.lastLogMessage = 'Paid $800 Tax / Insurance True-Up.';
            toastToPush = { label: '-$800 Cash', tone: 'negative', detail: 'Tax True-Up paid' };
          } else {
            next.skipNextPaydays = prev.skipNextPaydays + 1;
            next.lastLogMessage = 'Next Payday skipped for Tax True-Up.';
            toastToPush = { label: 'Next Payday Skipped', tone: 'neutral', detail: 'Saved $800 cash' };
          }
          break;
        }

        case 'insurance_deductible': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 900) {
            next.cashOnHand = prev.cashOnHand - 900;
            next.lastLogMessage = 'Paid $900 Insurance Deductible.';
            toastToPush = { label: '-$900 Cash', tone: 'negative', detail: 'Claim settled' };
          } else {
            next.skipNextPaydays = prev.skipNextPaydays + 1;
            next.lastLogMessage = 'Skipped next Payday for Insurance Claim.';
            toastToPush = { label: 'Next Payday Skipped', tone: 'neutral', detail: 'Saved $900 cash' };
          }
          break;
        }

        case 'vacancy_spike': {
          if (prev.cashOnHand >= VACANCY_RESERVE_THRESHOLD) {
            next.lastLogMessage = '$2k+ reserve shielded Vacancy Spike!';
            toastToPush = { label: 'Reserve Shield Active', tone: 'positive', detail: 'Vacancy ignored' };
          } else {
            next.vacancyTurnsLeft = 3;
            next.lastLogMessage = 'Vacancy Spike: -$200/mo for 3 turns.';
            toastToPush = { label: '-$200/mo Vacancy', tone: 'negative', detail: 'Next 3 turns' };
          }
          break;
        }

        case 'rate_bump': {
          next.rateBumpActive = true;
          next.rateDiscountActive = false;
          next.lastLogMessage = 'Rate Bump: next deal +25% down.';
          toastToPush = { label: 'Rate Bump Active', tone: 'negative', detail: 'Next deal +25% down' };
          break;
        }

        case 'market_credit_crunch': {
          if (prev.cashOnHand >= 3000) {
            next.lastLogMessage = '$3k+ cash reserve dodged Credit Crunch!';
            toastToPush = { label: 'Prime Borrower Shield', tone: 'positive', detail: 'Credit Crunch ignored' };
          } else {
            next.rateBumpActive = true;
            next.rateDiscountActive = false;
            next.lastLogMessage = 'Credit Crunch: next deal +25% down.';
            toastToPush = { label: 'Rate Bump Active', tone: 'negative', detail: 'Next deal +25% down' };
          }
          break;
        }

        case 'market_rate_cut': {
          next.rateDiscountActive = true;
          next.rateBumpActive = false;
          next.lastLogMessage = 'Fed Rate Cut: next deal -20% down!';
          toastToPush = { label: '-20% Down Active', tone: 'positive', detail: 'Fed Rate Cut ready' };
          break;
        }

        case 'hot_market_offer':
        case 'market_premium_buyer': {
          const multiplier = card.effectType === 'market_premium_buyer' ? 1.35 : 1.25;
          if (typeof choice === 'object' && choice.type === 'sell_asset') {
            const target = prev.assets.find((a) => a.id === choice.assetId);
            if (target) {
              const preview = computeAssetSalePreview(target, prev.liabilities, multiplier);
              const cashGain = preview.netCashProceeds;
              next.cashOnHand = Math.max(0, prev.cashOnHand + cashGain);
              next.assets = prev.assets.filter((a) => a.id !== target.id);
              if (target.linkedLiabilityId) {
                next.liabilities = prev.liabilities.filter(
                  (l) => l.id !== target.linkedLiabilityId
                );
              }
              next.lastLogMessage = `Sold asset (${Math.round(multiplier * 100)}%) for ${formatCurrency(cashGain, { signed: true })} net.`;
              toastToPush = {
                label: `${formatCurrency(cashGain, { signed: true })} Cash`,
                tone: cashGain >= 0 ? 'gold' : 'negative',
                detail: `-${formatShareCurrency(target.monthlyCashFlow)}/mo passive`,
              };
            }
          } else {
            next.lastLogMessage = 'Passed buyer offer · Kept assets.';
          }
          break;
        }

        case 'side_bonus': {
          const bonusCash = 1500 + (classPerk?.bonusCash ?? 0);
          next.cashOnHand = prev.cashOnHand + bonusCash;
          next.lastLogMessage = classPerk?.bonusCash
            ? `Collected +${formatCurrency(bonusCash)} Side Bonus (includes +${formatCurrency(classPerk.bonusCash)} Class Perk)!`
            : 'Collected +$1,500 Side Bonus!';
          toastToPush = {
            label: `+${formatCurrency(bonusCash)} Cash`,
            tone: classPerk?.bonusCash ? 'gold' : 'positive',
            detail: classPerk?.bonusCash
              ? `Includes +${formatCurrency(classPerk.bonusCash)} Route Insider perk`
              : 'Side Bonus / Refund',
          };
          break;
        }

        case 'cashback_windfall': {
          next.cashOnHand = prev.cashOnHand + 1100;
          next.lastLogMessage = 'Collected +$1,100 Cashback Windfall!';
          toastToPush = { label: '+$1,100 Cash', tone: 'positive', detail: 'Rebates cleared' };
          break;
        }

        case 'credit_card_promo': {
          const cc = prev.liabilities.find((l) => l.kind === 'credit_cards');
          if (choice === 'pay_cash' && cc && cc.balance > 0) {
            const payAmount = Math.min(2000, cc.balance);
            if (prev.cashOnHand >= payAmount) {
              const remainingBalance = cc.balance - payAmount;
              const isPaidOff = remainingBalance === 0;
              const expenseCut = isPaidOff
                ? cc.monthlyExpense
                : Math.min(cc.monthlyExpense, 80);
              const newMonthly = Math.max(0, cc.monthlyExpense - expenseCut);
              const earnedCreditPoint = isPaidOff && Boolean(cc.isStartingDebt);
              const nextCreditPoints = earnedCreditPoint
                ? Math.min(CREDIT_POINTS_TARGET, prev.creditPoints + 1)
                : prev.creditPoints;
              const triggeredCreditCelebration =
                earnedCreditPoint &&
                prev.creditPoints < CREDIT_POINTS_TARGET &&
                nextCreditPoints >= CREDIT_POINTS_TARGET &&
                !prev.creditUnlockCelebrated;

              next.cashOnHand = prev.cashOnHand - payAmount;
              next.creditPoints = nextCreditPoints;
              if (triggeredCreditCelebration) {
                next.creditUnlockCelebrated = true;
                next.creditUnlockModalOpen = true;
              }
              if (isPaidOff) {
                next.decisionStats = {
                  ...prev.decisionStats,
                  debtsPaidOff: prev.decisionStats.debtsPaidOff + 1,
                };
              }
              next.liabilities = isPaidOff
                ? prev.liabilities.filter((l) => l.id !== cc.id)
                : prev.liabilities.map((l) =>
                    l.id === cc.id
                      ? { ...l, balance: remainingBalance, monthlyExpense: newMonthly }
                      : l
                  );
              next.lastLogMessage = earnedCreditPoint
                ? `CC Promo paid off ${cc.name}! Credit ${nextCreditPoints}/${CREDIT_POINTS_TARGET}.`
                : `CC Promo: paid ${formatCurrency(payAmount)} (-${formatCurrency(expenseCut)}/mo).`;
              toastToPush = earnedCreditPoint
                ? {
                    label:
                      nextCreditPoints >= CREDIT_POINTS_TARGET
                        ? 'Property Loans Unlocked!'
                        : `+1 Credit (${nextCreditPoints}/${CREDIT_POINTS_TARGET})`,
                    tone: 'gold',
                    detail: `${cc.name} cleared · -${formatCurrency(expenseCut)}/mo`,
                  }
                : {
                    label: `+${formatCurrency(expenseCut)}/mo Payday`,
                    tone: 'positive',
                    detail: `Expenses cut ${formatCurrency(expenseCut)}/mo`,
                  };
            }
          } else {
            next.lastLogMessage = cc ? 'Skipped Credit Card Promo.' : 'No Credit Card debt!';
          }
          break;
        }

        case 'auto_loan_refi': {
          const car = prev.liabilities.find((l) => l.kind === 'car_loan');
          if (choice === 'pay_cash' && car && car.monthlyExpense > 0 && prev.cashOnHand >= 400) {
            const cut = Math.min(90, car.monthlyExpense);
            next.cashOnHand = prev.cashOnHand - 400;
            next.liabilities = prev.liabilities.map((l) =>
              l.id === car.id ? { ...l, monthlyExpense: l.monthlyExpense - cut } : l
            );
            next.lastLogMessage = `Refinanced ${car.name} (-${formatCurrency(cut)}/mo).`;
            toastToPush = {
              label: `+${formatCurrency(cut)}/mo Payday`,
              tone: 'positive',
              detail: `${car.name} refinanced`,
            };
          } else {
            next.lastLogMessage = car ? 'Skipped Auto Loan Refinance.' : 'No Auto Loan to refi!';
          }
          break;
        }

        case 'subscription_audit': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 250) {
            next.cashOnHand = prev.cashOnHand - 250;
            next.baseExpenses = prev.baseExpenses.map((e, idx) =>
              idx === 0 ? { ...e, amount: Math.max(200, e.amount - 100) } : e
            );
            next.lastLogMessage = 'Cut -$100/mo from Living Expenses!';
            toastToPush = { label: '+$100/mo Payday', tone: 'positive', detail: 'Living expenses trimmed' };
          } else {
            next.lastLogMessage = 'Kept current subscriptions.';
          }
          break;
        }

        case 'inflation_bump': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 1000) {
            next.cashOnHand = prev.cashOnHand - 1000;
            next.lastLogMessage = 'Locked bulk discounts ($1,000) · Expenses flat.';
            toastToPush = { label: '-$1,000 Cash', tone: 'neutral', detail: 'Avoided +$100/mo inflation' };
          } else {
            next.baseExpenses = prev.baseExpenses.map((e, idx) =>
              idx === 0 ? { ...e, amount: e.amount + 100 } : e
            );
            next.lastLogMessage = 'Inflation Bump: +$100/mo Living Expenses.';
            toastToPush = { label: '+$100/mo Expense', tone: 'negative', detail: 'Cost-of-living rise' };
          }
          break;
        }

        case 'family_note_opportunity': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 1000) {
            next.cashOnHand = prev.cashOnHand - 1000;
            next.assets = [
              ...prev.assets,
              {
                id: nextId('note'),
                dealId: card.id,
                title: 'Family Repayment Note',
                category: 'Private Note',
                tier: 'small',
                costBasis: 1000,
                monthlyCashFlow: 65,
                ownershipPct: 100,
              },
            ];
            next.lastLogMessage = 'Funded Family Note (+$65/mo passive).';
            toastToPush = { label: '+$65/mo Passive', tone: 'positive', detail: 'Family Note added' };
          } else {
            next.lastLogMessage = 'Declined Family Note ($0).';
          }
          break;
        }

        case 'maintenance_surge': {
          const bill = computeMaintenanceSurge(prev.assets);
          if (choice === 'pay_cash' && prev.cashOnHand >= bill) {
            next.cashOnHand = prev.cashOnHand - bill;
            next.lastLogMessage = `Paid ${formatCurrency(bill)} maintenance surge.`;
            toastToPush = { label: `-${formatCurrency(bill)} Cash`, tone: 'negative', detail: 'Maintenance paid' };
          } else {
            const monthly = Math.round(bill * 0.1);
            next.liabilities = [
              ...prev.liabilities,
              {
                id: nextId('maint'),
                name: 'Maintenance Credit Line',
                kind: 'bridge_loan',
                balance: bill,
                monthlyExpense: monthly,
              },
            ];
            next.lastLogMessage = `Financed ${formatCurrency(bill)} maintenance (+${formatCurrency(monthly)}/mo).`;
            toastToPush = {
              label: `+${formatCurrency(monthly)}/mo Expense`,
              tone: 'negative',
              detail: `${formatCurrency(bill)} credit line`,
            };
          }
          break;
        }

        case 'boom_quarter':
        case 'market_bull_rally': {
          const pct = card.effectType === 'market_bull_rally' ? 0.3 : 0.2;
          const bonus = Math.round(snap.passiveIncome * pct);
          next.cashOnHand = prev.cashOnHand + bonus;
          next.lastLogMessage =
            bonus > 0
              ? `${card.title}: +${formatCurrency(bonus)} bonus!`
              : `${card.title}: $0 (build passive income first).`;
          toastToPush = {
            label: bonus > 0 ? `+${formatCurrency(bonus)} Cash` : '$0 Bonus',
            tone: bonus > 0 ? 'gold' : 'neutral',
            detail: bonus > 0 ? `${Math.round(pct * 100)}% passive payout` : 'Buy assets first',
          };
          break;
        }

        case 'market_special_dividend': {
          const { totalBonus, totalShares } = computeSpecialStockDividend(prev.assets);
          next.cashOnHand = prev.cashOnHand + totalBonus;
          next.lastLogMessage =
            totalBonus > 0
              ? `Special Dividend: +${formatCurrency(totalBonus)} (${totalShares} sh)!`
              : 'Special Dividend: $0 (no stock shares held).';
          toastToPush = {
            label: totalBonus > 0 ? `+${formatCurrency(totalBonus)} Cash` : '$0 Dividend',
            tone: totalBonus > 0 ? 'gold' : 'neutral',
            detail: totalShares > 0 ? `${totalShares} shares paid` : 'Hold stocks to earn',
          };
          break;
        }

        case 'market_rent_growth': {
          const nonStocks = prev.assets.filter((a) => !a.stockTicker);
          if (nonStocks.length > 0) {
            const totalBoost = nonStocks.length * 75;
            next.assets = prev.assets.map((a) =>
              a.stockTicker ? a : { ...a, monthlyCashFlow: a.monthlyCashFlow + 75 }
            );
            next.lastLogMessage = `Rent Growth: +${formatCurrency(totalBoost)}/mo across ${nonStocks.length} asset(s)!`;
            toastToPush = {
              label: `+${formatCurrency(totalBoost)}/mo Passive`,
              tone: 'gold',
              detail: `+$75/mo on ${nonStocks.length} asset(s)`,
            };
          } else {
            next.lastLogMessage = 'Rent Growth: no properties/businesses owned yet.';
            toastToPush = { label: '$0 Rent Growth', tone: 'neutral', detail: 'No non-stock assets yet' };
          }
          break;
        }

        case 'hustle_overtime': {
          const totalGain = 900 + (classPerk?.bonusCash ?? 0);
          next.cashOnHand = prev.cashOnHand + totalGain;
          next.lastLogMessage = classPerk?.bonusCash
            ? `Weekend Overtime: +${formatCurrency(totalGain)} (incl. +${formatCurrency(classPerk.bonusCash)} Route Insider bonus)!`
            : 'Weekend Overtime: +$900 cash!';
          toastToPush = {
            label: `+${formatCurrency(totalGain)} Cash`,
            tone: classPerk?.bonusCash ? 'gold' : 'positive',
            detail: classPerk?.bonusCash ? classPerk.badgeText : 'Overtime shift complete',
          };
          break;
        }

        case 'hustle_side_delivery': {
          const totalGain = 700 + (classPerk?.bonusCash ?? 0);
          next.cashOnHand = prev.cashOnHand + totalGain;
          next.lastLogMessage = classPerk?.bonusCash
            ? `Express Side Delivery: +${formatCurrency(totalGain)} (incl. +${formatCurrency(classPerk.bonusCash)} Route Insider bonus)!`
            : 'Express Side Delivery: +$700 cash!';
          toastToPush = {
            label: `+${formatCurrency(totalGain)} Cash`,
            tone: classPerk?.bonusCash ? 'gold' : 'positive',
            detail: classPerk?.bonusCash ? classPerk.badgeText : 'Local courier run complete',
          };
          break;
        }

        case 'stock_split':
        case 'reverse_stock_split': {
          const s = card.splitSnapshot;
          if (s && s.beforeShares > 0) {
            next.lastLogMessage = `${card.title}: ${s.ticker} ${formatCurrency(s.beforeValue)} → ${formatCurrency(s.afterValue)} (${formatCurrency(s.netDelta, { signed: true })}).`;
          } else if (s) {
            next.lastLogMessage = `${card.title}: ${s.ticker} (no shares owned).`;
          } else {
            next.lastLogMessage = `${card.title} acknowledged.`;
          }
          break;
        }

        case 'urgent_care_bill': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 750) {
            next.cashOnHand = prev.cashOnHand - 750;
            next.lastLogMessage = 'Paid $750 Urgent Care Clinic bill.';
            toastToPush = { label: '-$750 Cash', tone: 'negative', detail: 'Medical bill paid' };
          } else {
            next.liabilities = [
              ...prev.liabilities,
              {
                id: nextId('medcredit'),
                name: 'Medical Credit Plan',
                kind: 'credit_cards',
                balance: 750,
                monthlyExpense: 95,
              },
            ];
            next.lastLogMessage = 'Added $750 Medical Credit Plan (+$95/mo expense).';
            toastToPush = { label: '+$95/mo Expense', tone: 'negative', detail: '$750 Medical Credit' };
          }
          break;
        }

        case 'shipping_moving_fee': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 650) {
            next.cashOnHand = prev.cashOnHand - 650;
            next.lastLogMessage = 'Paid $650 moving & delivery fee.';
            toastToPush = { label: '-$650 Cash', tone: 'negative', detail: 'Freight fee paid' };
          } else {
            next.skipNextPaydays = prev.skipNextPaydays + 1;
            next.lastLogMessage = 'Deferred freight fee — next Payday will be skipped.';
            toastToPush = { label: 'Next Payday Skipped', tone: 'negative', detail: 'Freight balance deferred' };
          }
          break;
        }

        case 'hazard_shop_scanner': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 850) {
            next.cashOnHand = prev.cashOnHand - 850;
            next.lastLogMessage = 'Paid $850 for diagnostic scanner upgrade.';
            toastToPush = { label: '-$850 Cash', tone: 'negative', detail: 'Shop tool upgrade paid' };
          } else {
            next.liabilities = [
              ...prev.liabilities,
              {
                id: nextId('toolcredit'),
                name: 'Tool Truck Credit',
                kind: 'credit_cards',
                balance: 850,
                monthlyExpense: 110,
              },
            ];
            next.lastLogMessage = 'Added $850 Tool Truck Credit (+$110/mo expense).';
            toastToPush = { label: '+$110/mo Expense', tone: 'negative', detail: '$850 Tool Truck Credit' };
          }
          break;
        }

        case 'hazard_unsold_inventory': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 750) {
            next.cashOnHand = prev.cashOnHand - 750;
            next.lastLogMessage = 'Absorbed $750 seasonal inventory markdown.';
            toastToPush = { label: '-$750 Cash', tone: 'negative', detail: 'Inventory markdown cleared' };
          } else {
            next.skipNextPaydays = prev.skipNextPaydays + 1;
            next.lastLogMessage = 'Markdown loss — next Payday will be skipped.';
            toastToPush = { label: 'Next Payday Skipped', tone: 'negative', detail: 'Unsold inventory write-down' };
          }
          break;
        }

        case 'hazard_dot_tire_fee': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 800) {
            next.cashOnHand = prev.cashOnHand - 800;
            next.lastLogMessage = 'Paid $800 DOT inspection & tire replacement.';
            toastToPush = { label: '-$800 Cash', tone: 'negative', detail: 'DOT & tires cleared' };
          } else {
            next.liabilities = [
              ...prev.liabilities,
              {
                id: nextId('fleetcredit'),
                name: 'Fleet Tire Credit',
                kind: 'credit_cards',
                balance: 800,
                monthlyExpense: 100,
              },
            ];
            next.lastLogMessage = 'Added $800 Fleet Tire Credit (+$100/mo expense).';
            toastToPush = { label: '+$100/mo Expense', tone: 'negative', detail: '$800 Fleet Tire Credit' };
          }
          break;
        }

        case 'hazard_nurse_ceu_shift': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 550) {
            next.cashOnHand = prev.cashOnHand - 550;
            next.happiness = clampHappiness(prev.happiness - 12);
            next.lastLogMessage = 'Paid $550 CEU fee & worked double-shift (-12 Happiness).';
            toastToPush = {
              label: '-$550 · -12 Mood',
              tone: 'negative',
              detail: next.happiness < BURNOUT_THRESHOLD ? 'Burnout triggered!' : 'License & shift covered',
            };
          } else {
            next.skipNextPaydays = prev.skipNextPaydays + 1;
            next.happiness = clampHappiness(prev.happiness - 4);
            next.lastLogMessage = 'Took unpaid CEU days — skipped next Payday (-4 Happiness).';
            toastToPush = {
              label: 'Skip Payday · -4 Mood',
              tone: 'negative',
              detail: 'Protected recovery time',
            };
          }
          break;
        }

        case 'hustle_consulting': {
          next.cashOnHand = prev.cashOnHand + 1400;
          next.lastLogMessage = 'Consulting Sprint: +$1,400 cash!';
          toastToPush = { label: '+$1,400 Cash', tone: 'positive', detail: 'Contract paid' };
          break;
        }

        case 'hustle_skill_upgrade': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 1200) {
            next.cashOnHand = prev.cashOnHand - 1200;
            next.jobIncomeBonus = prev.jobIncomeBonus + 350;
            next.lastLogMessage = 'Skill Upgrade: +$350/mo permanent income!';
            toastToPush = { label: '+$350/mo Income', tone: 'gold', detail: 'Permanent raise unlocked' };
          } else {
            next.lastLogMessage = 'Passed on Skill Upgrade.';
          }
          break;
        }

        case 'hustle_margin_boost': {
          next.jobIncomeBonus = prev.jobIncomeBonus + 200;
          next.lastLogMessage = 'Raise / Margin Boost: +$200/mo income!';
          toastToPush = { label: '+$200/mo Income', tone: 'positive', detail: 'Permanent Payday boost' };
          break;
        }

        case 'hustle_gear_flip': {
          if (choice === 'pay_cash' && prev.cashOnHand >= 600) {
            next.cashOnHand = prev.cashOnHand + 750; // -600 + 1350
            next.lastLogMessage = 'Gear Flip succeeded: +$750 net profit!';
            toastToPush = { label: '+$750 Net Cash', tone: 'gold', detail: 'Bought $600 → Sold $1,350' };
          } else {
            next.lastLogMessage = 'Passed on Gear Flip.';
          }
          break;
        }

        case 'charity_fast_track': {
          const donation = computeCharityDonation(snap.totalIncome);
          if (choice === 'pay_cash' && prev.cashOnHand >= donation) {
            next.cashOnHand = prev.cashOnHand - donation;
            next.doubleDiceTurnsLeft = prev.doubleDiceTurnsLeft + 3;
            next.lastLogMessage = `Donated ${formatCurrency(donation)} · 2× Dice unlocked for 3 turns!`;
            toastToPush = {
              label: '2× Dice Unlocked!',
              tone: 'gold',
              detail: `Next 3 turns roll 2d6 (-${formatCurrency(donation)})`,
            };
          } else {
            next.lastLogMessage = 'Passed on Charity Fast-Track.';
          }
          break;
        }
      }

      const { next: finalState } = finishTurnTick(next, false);
      stateRef.current = finalState;
      setState(finalState);

      if (toastToPush) {
        pushToast(toastToPush.label, toastToPush.tone, toastToPush.detail);
      }
    },
    [finishTurnTick, pushToast]
  );

  const payDownLiability = useCallback(
    (liabilityId: string, amount: number) => {
      const prev = stateRef.current;
      const liability = prev.liabilities.find((l) => l.id === liabilityId);
      if (!liability) return;
      const snap = computeFinancials(prev);
      const preview = computePaydownPreview(
        liability,
        amount,
        prev.cashOnHand,
        snap
      );
      if (preview.payAmount <= 0) return;

      const updatedLiabilities = preview.isFullPayoff
        ? prev.liabilities.filter((l) => l.id !== liabilityId)
        : prev.liabilities.map((l) =>
            l.id === liabilityId
              ? {
                  ...l,
                  balance: preview.remainingBalance,
                  monthlyExpense: preview.newMonthlyExpense,
                }
              : l
          );

      const earnedCreditPoint =
        preview.isFullPayoff && Boolean(liability.isStartingDebt);
      const nextCreditPoints = earnedCreditPoint
        ? Math.min(CREDIT_POINTS_TARGET, prev.creditPoints + 1)
        : prev.creditPoints;
      const triggeredCreditCelebration =
        earnedCreditPoint &&
        prev.creditPoints < CREDIT_POINTS_TARGET &&
        nextCreditPoints >= CREDIT_POINTS_TARGET &&
        !prev.creditUnlockCelebrated;

      const nextStats: PlayerDecisionStats = preview.isFullPayoff
        ? {
            ...prev.decisionStats,
            debtsPaidOff: prev.decisionStats.debtsPaidOff + 1,
          }
        : prev.decisionStats;

      const next = checkAndAttachMilestone(
        {
          ...prev,
          cashOnHand: preview.cashAfter,
          creditPoints: nextCreditPoints,
          creditUnlockCelebrated:
            prev.creditUnlockCelebrated || triggeredCreditCelebration,
          creditUnlockModalOpen:
            prev.creditUnlockModalOpen || triggeredCreditCelebration,
          decisionStats: nextStats,
          liabilities: updatedLiabilities,
          lastLogMessage: earnedCreditPoint
            ? `Paid off ${liability.name}! Credit ${nextCreditPoints}/${CREDIT_POINTS_TARGET}.`
            : preview.isFullPayoff
              ? `Paid off ${liability.name} in full!`
              : `Paid ${formatCurrency(preview.payAmount)} on ${liability.name}.`,
        },
        !prev.activeModal
      );

      stateRef.current = next;
      setState(next);

      if (earnedCreditPoint) {
        pushToast(
          nextCreditPoints >= CREDIT_POINTS_TARGET
            ? 'Property Loans Unlocked!'
            : `+1 Credit (${nextCreditPoints}/${CREDIT_POINTS_TARGET})`,
          'gold',
          preview.monthlyExpenseSaved > 0
            ? `${liability.name} cleared · +${formatCurrency(preview.monthlyExpenseSaved)}/mo`
            : `${liability.name} paid off`
        );
      } else if (preview.monthlyExpenseSaved > 0) {
        pushToast(
          `+${formatCurrency(preview.monthlyExpenseSaved)}/mo Payday`,
          'positive',
          preview.isFullPayoff
            ? `${liability.name} paid off`
            : `Balance ${formatCurrency(preview.remainingBalance)}`
        );
      } else {
        pushToast(
          `-${formatCurrency(preview.payAmount)} Debt`,
          'positive',
          preview.isFullPayoff
            ? `${liability.name} paid off`
            : `Left ${formatCurrency(preview.remainingBalance)}`
        );
      }
    },
    [checkAndAttachMilestone, pushToast]
  );

  const resolvePaydayShortfall = useCallback(
    (
      action:
        | { type: 'bridge_loan' }
        | { type: 'sell_asset'; assetId: string }
        | { type: 'skip_restructure' }
    ) => {
      const prev = stateRef.current;
      if (prev.activeModal?.type !== 'payday_shortfall') return;
      const { shortfall } = prev.activeModal;

      if (action.type === 'bridge_loan') {
        const monthlyInterest = Math.max(1, Math.round(shortfall * 0.1));
        const next = checkAndAttachMilestone(
          {
            ...prev,
            cashOnHand: 0,
            decisionStats: {
              ...prev.decisionStats,
              bridgeLoansTaken: prev.decisionStats.bridgeLoansTaken + 1,
            },
            liabilities: [
              ...prev.liabilities,
              {
                id: nextId('bridge'),
                name: 'Emergency Bridge Loan',
                kind: 'bridge_loan',
                balance: shortfall,
                monthlyExpense: monthlyInterest,
              },
            ],
            activeModal: null,
            lastLogMessage: `Covered ${formatCurrency(shortfall)} via Bridge Loan.`,
          },
          true
        );
        stateRef.current = next;
        setState(next);
        pushToast(
          `Bridge Loan ${formatCurrency(shortfall)}`,
          'negative',
          `+${formatCurrency(monthlyInterest)}/mo exp`
        );
        return;
      }

      if (action.type === 'sell_asset') {
        const target = prev.assets.find((a) => a.id === action.assetId);
        if (!target) return;
        const preview = computeAssetSalePreview(target, prev.liabilities, 1.0);
        const cashAfterSale = Math.max(0, prev.cashOnHand + preview.netCashProceeds);
        const remainingAfterShortfall = cashAfterSale - shortfall;

        const updatedAssets = prev.assets.filter((a) => a.id !== target.id);
        const updatedLiabilities = target.linkedLiabilityId
          ? prev.liabilities.filter((l) => l.id !== target.linkedLiabilityId)
          : prev.liabilities;

        if (remainingAfterShortfall >= 0) {
          const next = checkAndAttachMilestone(
            {
              ...prev,
              cashOnHand: remainingAfterShortfall,
              assets: updatedAssets,
              liabilities: updatedLiabilities,
              activeModal: null,
              lastLogMessage: `Sold asset to cover Payday shortfall.`,
            },
            true
          );
          stateRef.current = next;
          setState(next);
          pushToast(
            'Shortfall Covered',
            'neutral',
            `Cash ${formatCurrency(remainingAfterShortfall)}`
          );
          return;
        }

        const next: GameState = {
          ...prev,
          cashOnHand: 0,
          assets: updatedAssets,
          liabilities: updatedLiabilities,
          activeModal: {
            ...prev.activeModal,
            shortfall: Math.abs(remainingAfterShortfall),
          },
          lastLogMessage: `Remaining shortfall: ${formatCurrency(Math.abs(remainingAfterShortfall))}.`,
        };
        stateRef.current = next;
        setState(next);
        return;
      }

      const next = checkAndAttachMilestone(
        {
          ...prev,
          cashOnHand: 0,
          activeModal: null,
          lastLogMessage: 'Skipped negative Payday · Cash held at $0.',
        },
        true
      );
      stateRef.current = next;
      setState(next);
      pushToast('Payday Skipped', 'neutral', 'Cash held at $0');
    },
    [checkAndAttachMilestone, pushToast]
  );

  const resolveTaxAudit = useCallback(
    (choice: 'pay_now' | 'payment_plan') => {
      const prev = stateRef.current;
      if (prev.activeModal?.type !== 'tax_audit') return;
      const { penalty } = prev.activeModal;

      if (choice === 'pay_now') {
        if (prev.cashOnHand < penalty) return;
        const cashAfter = prev.cashOnHand - penalty;
        const { next } = finishTurnTick(
          {
            ...prev,
            cashOnHand: cashAfter,
            activeModal: null,
            lastLogMessage: `Paid ${formatCurrency(penalty)} Tax Audit penalty in cash.`,
          },
          false
        );
        stateRef.current = next;
        setState(next);
        pushToast(
          `-${formatCurrency(penalty)} Cash`,
          'negative',
          'Tax Audit paid in full'
        );
        return;
      }

      const monthlyPlan = Math.round(penalty * TAX_AUDIT_PLAN_MONTHLY_RATE);
      const { next } = finishTurnTick(
        {
          ...prev,
          liabilities: [
            ...prev.liabilities,
            {
              id: nextId('audit'),
              name: 'Tax Audit Plan',
              kind: 'tax_audit_plan',
              balance: penalty,
              monthlyExpense: monthlyPlan,
            },
          ],
          activeModal: null,
          lastLogMessage: `Tax Audit Plan added (${formatCurrency(penalty)} · +${formatCurrency(monthlyPlan)}/mo).`,
        },
        false
      );
      stateRef.current = next;
      setState(next);
      pushToast(
        `+${formatCurrency(monthlyPlan)}/mo Expense`,
        'negative',
        `Tax Audit Plan (${formatCurrency(penalty)})`
      );
    },
    [finishTurnTick, pushToast]
  );

  const resolveLifestyleChoice = useCallback(
    (card: LifestyleCard, optionId: 'a' | 'b') => {
      const prev = stateRef.current;
      const option = optionId === 'a' ? card.optionA : card.optionB;
      const { effectiveCashDelta, effectiveImpactLabel, perkBadge } =
        getEffectiveLifestyleOption(prev.profile?.id, option);

      if (effectiveCashDelta < 0) {
        if (prev.cashOnHand < Math.abs(effectiveCashDelta)) return;
      }

      const nextCash = Math.max(0, prev.cashOnHand + effectiveCashDelta);
      const nextHappiness = clampHappiness(prev.happiness + option.happinessDelta);
      let nextBaseExpenses = prev.baseExpenses;

      if (option.monthlyExpenseDelta && option.monthlyExpenseDelta !== 0) {
        if (option.monthlyExpenseDelta > 0) {
          const label = option.expenseName ?? card.title;
          const existingIdx = prev.baseExpenses.findIndex(
            (e) => e.name === label
          );
          if (existingIdx >= 0) {
            nextBaseExpenses = prev.baseExpenses.map((e, i) =>
              i === existingIdx
                ? { ...e, amount: e.amount + option.monthlyExpenseDelta! }
                : e
            );
          } else {
            nextBaseExpenses = [
              ...prev.baseExpenses,
              {
                id: nextId('exp'),
                name: label,
                amount: option.monthlyExpenseDelta,
              },
            ];
          }
        } else {
          // Expense cut: reduce Living / Taxes (first base expense), floored at $200
          nextBaseExpenses = prev.baseExpenses.map((e, idx) =>
            idx === 0
              ? { ...e, amount: Math.max(200, e.amount + option.monthlyExpenseDelta!) }
              : e
          );
        }
      }

      const nextLiabilities = option.liabilityAdded
        ? [
            ...prev.liabilities,
            {
              id: nextId('life-lib'),
              name: option.liabilityAdded.name,
              kind: 'car_loan' as const,
              balance: option.liabilityAdded.balance,
              monthlyExpense: option.liabilityAdded.monthlyExpense,
            },
          ]
        : prev.liabilities;

      const nextWellness = prev.wellnessActive || Boolean(option.unlocksWellness);
      const moodSigned =
        option.happinessDelta >= 0
          ? `+${option.happinessDelta}`
          : `${option.happinessDelta}`;
      const spentForHappiness =
        effectiveCashDelta < 0 ||
        (option.monthlyExpenseDelta ?? 0) > 0 ||
        Boolean(option.liabilityAdded);

      const { next } = finishTurnTick(
        {
          ...prev,
          cashOnHand: nextCash,
          happiness: nextHappiness,
          wellnessActive: nextWellness,
          decisionStats: {
            ...prev.decisionStats,
            lifestyleSpentCount:
              prev.decisionStats.lifestyleSpentCount + (spentForHappiness ? 1 : 0),
            lifestyleSavedCount:
              prev.decisionStats.lifestyleSavedCount + (spentForHappiness ? 0 : 1),
          },
          baseExpenses: nextBaseExpenses,
          liabilities: nextLiabilities,
          activeModal: null,
          lastLogMessage: `${option.label} (${moodSigned} Happiness · ${effectiveImpactLabel})`,
        },
        false
      );

      stateRef.current = next;
      setState(next);

      pushToast(
        perkBadge ? `${moodSigned} Mood · Perk!` : `${moodSigned} Happiness`,
        perkBadge ? 'gold' : option.happinessDelta >= 0 ? 'positive' : 'neutral',
        nextHappiness < BURNOUT_THRESHOLD
          ? 'Burnout! Skip next turn to recover'
          : perkBadge ?? effectiveImpactLabel
      );
    },
    [finishTurnTick, pushToast]
  );

  const recoverFromBurnout = useCallback(() => {
    const prev = stateRef.current;
    if (!prev.profile || isRolling || prev.activeModal) return;
    if (prev.happiness >= BURNOUT_THRESHOLD) return;

    const hadVacancy = prev.vacancyTurnsLeft > 0;
    const { next, vacancyEnded } = finishTurnTick(
      {
        ...prev,
        turn: prev.turn + 1,
        happiness: BURNOUT_RECOVERY_HAPPINESS,
        lastLogMessage: 'Skipped turn to recover from Burnout · Happiness reset to 40.',
      },
      hadVacancy
    );

    stateRef.current = next;
    setState(next);

    pushToast(
      `Recovered · Mood ${BURNOUT_RECOVERY_HAPPINESS}`,
      'positive',
      'Skipped 1 turn to clear Burnout'
    );
    if (vacancyEnded) {
      pushToast('Vacancy Spike Ended', 'positive', 'Passive cash flow restored');
    }
  }, [finishTurnTick, isRolling, pushToast]);

  const dismissBannerModal = useCallback(() => {
    setState((prev) => {
      if (
        prev.activeModal?.type === 'stage1_banner' ||
        prev.activeModal?.type === 'stage2_banner'
      ) {
        return { ...prev, activeModal: null };
      }
      return prev;
    });
  }, []);

  const dismissCreditUnlockModal = useCallback(() => {
    setState((prev) =>
      prev.creditUnlockModalOpen
        ? { ...prev, creditUnlockModalOpen: false }
        : prev
    );
  }, []);

  return {
    state,
    financials,
    isRolling,
    isDiceTumbling,
    diceRollCount,
    pawnSlideMs,
    displayDice,
    paydayFlashIndex,
    toasts,
    kpiPulse,
    startGame,
    openProfileSelector,
    inspectSpace,
    rollDice,
    recoverFromBurnout,
    passDeal,
    executeDeal,
    buyStockShares,
    sellStockShares,
    resolveEvent,
    resolveLifestyleChoice,
    resolveTaxAudit,
    payDownLiability,
    resolvePaydayShortfall,
    dismissBannerModal,
    dismissCreditUnlockModal,
  };
}
