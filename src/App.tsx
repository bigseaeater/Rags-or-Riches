import { useEffect, useState } from 'react';
import { BoardTrack } from './components/BoardTrack';
import { CashflowHeader } from './components/CashflowHeader';
import { CreditUnlockModal } from './components/CreditUnlockModal';
import { DealCardModal } from './components/DealCardModal';
import { EventCardModal } from './components/EventCardModal';
import { FinancialDrawer } from './components/FinancialDrawer';
import { FinancialProfileModal } from './components/FinancialProfileModal';
import { GameOverModal } from './components/GameOverModal';
import { LifestyleModal } from './components/LifestyleModal';
import { MilestoneBanner } from './components/MilestoneBanner';
import { PaydayShortfallModal } from './components/PaydayShortfallModal';
import { PaydownModal } from './components/PaydownModal';
import { ProfileSelectModal } from './components/ProfileSelectModal';
import { StockDealModal } from './components/StockDealModal';
import { TaxAuditModal } from './components/TaxAuditModal';
import { ToastStack } from './components/ToastStack';
import { useCashflowGame } from './hooks/useCashflowGame';
import type { Liability } from './types/game';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('rags-or-riches-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [drawerExpanded, setDrawerExpanded] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [selectedLiabilityId, setSelectedLiabilityId] = useState<string | null>(
    null
  );

  const {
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
  } = useCashflowGame();

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('rags-or-riches-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const selectedLiability: Liability | null = selectedLiabilityId
    ? state.liabilities.find((l) => l.id === selectedLiabilityId) ?? null
    : null;

  const handleToggleTheme = () => setIsDark((d) => !d);

  const handleResetOrSwitch = () => {
    setDrawerExpanded(false);
    setProfileModalOpen(false);
    setSelectedLiabilityId(null);
    openProfileSelector();
  };

  if (!state.profile) {
    return (
      <ProfileSelectModal
        isDark={isDark}
        initialGameMode={state.gameMode}
        onToggleTheme={handleToggleTheme}
        onSelectProfile={(id, mode) => {
          setDrawerExpanded(false);
          setProfileModalOpen(false);
          setSelectedLiabilityId(null);
          startGame(id, mode);
        }}
      />
    );
  }

  return (
    <div className="h-[100dvh] w-full tabletop-surface flex justify-center overflow-hidden">
      {/* Mobile-First 3-Zone Tabletop Frame (390x844 native, centered on desktop) */}
      <div className="relative h-full w-full max-w-[480px] flex flex-col overflow-hidden sm:border-x sm:border-[#DFD8CA] dark:sm:border-[#242F28] sm:shadow-[0_0_60px_rgba(0,0,0,0.12)]">
        {/* TOP ZONE (~18%): Live Cash-Flow Header */}
        <CashflowHeader
          profile={state.profile}
          gameMode={state.gameMode}
          turn={state.turn}
          cashOnHand={state.cashOnHand}
          happiness={state.happiness}
          creditPoints={state.creditPoints}
          financials={financials}
          skipNextPaydays={state.skipNextPaydays}
          kpiPulse={kpiPulse}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          onOpenProfile={() => setProfileModalOpen(true)}
          onResetOrSwitch={handleResetOrSwitch}
        />

        {/* Subtle Floating Financial Reaction Toasts */}
        <ToastStack toasts={toasts} />

        {/* CENTER ZONE (~62%): Interactive 36-Space Loop Board */}
        <BoardTrack
          position={state.position}
          pawnSlideMs={pawnSlideMs}
          displayDice={displayDice}
          isDiceTumbling={isDiceTumbling}
          diceRollCount={diceRollCount}
          doubleDiceTurnsLeft={state.doubleDiceTurnsLeft}
          happiness={state.happiness}
          wellnessActive={state.wellnessActive}
          isRolling={isRolling}
          disabled={Boolean(state.activeModal) || state.creditUnlockModalOpen}
          paydayFlashIndex={paydayFlashIndex}
          vacancyTurnsLeft={state.vacancyTurnsLeft}
          rateBumpActive={state.rateBumpActive}
          rateDiscountActive={state.rateDiscountActive}
          skipNextPaydays={state.skipNextPaydays}
          stage1Unlocked={state.stage1Unlocked}
          lastLogMessage={state.lastLogMessage}
          onInspectSpace={inspectSpace}
          onRollDice={rollDice}
          onRecoverBurnout={recoverFromBurnout}
        />

        {/* BOTTOM ZONE (~20% collapsed): Expandable Financial Statement Drawer */}
        <FinancialDrawer
          profile={state.profile}
          cashOnHand={state.cashOnHand}
          creditPoints={state.creditPoints}
          cashBusinessesBought={state.cashBusinessesBought}
          financials={financials}
          baseExpenses={state.baseExpenses}
          assets={state.assets}
          liabilities={state.liabilities}
          vacancyTurnsLeft={state.vacancyTurnsLeft}
          expanded={drawerExpanded}
          hasPendingModal={
            state.activeModal?.type === 'deal' ||
            state.activeModal?.type === 'stock_deal' ||
            state.activeModal?.type === 'event' ||
            state.activeModal?.type === 'lifestyle' ||
            state.activeModal?.type === 'tax_audit' ||
            state.activeModal?.type === 'payday_shortfall'
          }
          onToggleExpanded={setDrawerExpanded}
          onSelectLiability={(lib) => setSelectedLiabilityId(lib.id)}
        />
      </div>

      {/* Deal Card Modal */}
      {state.activeModal?.type === 'deal' && (
        <DealCardModal
          card={state.activeModal.card}
          cashOnHand={state.cashOnHand}
          creditPoints={state.creditPoints}
          cashBusinessesBought={state.cashBusinessesBought}
          rateBumpActive={state.rateBumpActive}
          rateDiscountActive={state.rateDiscountActive}
          vacancyTurnsLeft={state.vacancyTurnsLeft}
          financials={financials}
          onExecute={executeDeal}
          onPass={passDeal}
        />
      )}

      {/* Stock / ETF Deal Card Modal */}
      {state.activeModal?.type === 'stock_deal' && (() => {
        const stockCard = state.activeModal.card;
        return (
          <StockDealModal
            key={stockCard.id}
            card={stockCard}
            cashOnHand={state.cashOnHand}
            vacancyTurnsLeft={state.vacancyTurnsLeft}
            ownedPosition={
              state.assets.find((a) => a.stockTicker === stockCard.ticker) ?? null
            }
            financials={financials}
            onBuyShares={buyStockShares}
            onSellShares={sellStockShares}
            onPass={passDeal}
          />
        );
      })()}

      {/* Life / Market Event Modal */}
      {state.activeModal?.type === 'event' && (
        <EventCardModal
          card={state.activeModal.card}
          profileId={state.profile.id}
          cashOnHand={state.cashOnHand}
          assets={state.assets}
          liabilities={state.liabilities}
          financials={financials}
          onResolve={resolveEvent}
        />
      )}

      {/* Lifestyle Choice Modal */}
      {state.activeModal?.type === 'lifestyle' && (
        <LifestyleModal
          card={state.activeModal.card}
          profileId={state.profile.id}
          cashOnHand={state.cashOnHand}
          happiness={state.happiness}
          onChoose={resolveLifestyleChoice}
        />
      )}

      {/* Tax Audit Penalty Modal */}
      {state.activeModal?.type === 'tax_audit' && (
        <TaxAuditModal
          penalty={state.activeModal.penalty}
          cashOnHand={state.cashOnHand}
          financials={financials}
          onResolve={resolveTaxAudit}
        />
      )}

      {/* Payday Shortfall Safeguard Modal */}
      {state.activeModal?.type === 'payday_shortfall' && (
        <PaydayShortfallModal
          shortfall={state.activeModal.shortfall}
          assets={state.assets}
          liabilities={state.liabilities}
          onResolve={resolvePaydayShortfall}
        />
      )}

      {/* Stage 1 & Stage 2 Milestone Celebration Banners */}
      {(state.activeModal?.type === 'stage1_banner' ||
        state.activeModal?.type === 'stage2_banner') && (
        <MilestoneBanner
          stage={state.activeModal.type === 'stage1_banner' ? 'stage1' : 'stage2'}
          gameMode={state.gameMode}
          financials={financials}
          onContinue={dismissBannerModal}
          onNewGame={handleResetOrSwitch}
        />
      )}

      {/* Dynamic Financial Profile Modal */}
      {profileModalOpen && (
        <FinancialProfileModal
          profile={state.profile}
          gameMode={state.gameMode}
          turn={state.turn}
          cashOnHand={state.cashOnHand}
          creditPoints={state.creditPoints}
          cashBusinessesBought={state.cashBusinessesBought}
          happiness={state.happiness}
          decisionStats={state.decisionStats}
          financials={financials}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      {/* Interactive Liability Paydown Modal */}
      {selectedLiability && (
        <PaydownModal
          liability={selectedLiability}
          cashOnHand={state.cashOnHand}
          financials={financials}
          onConfirmPaydown={payDownLiability}
          onClose={() => setSelectedLiabilityId(null)}
        />
      )}

      {/* One-Time 3/3 Credit Unlocked Celebration Modal */}
      {state.creditUnlockModalOpen && (
        <CreditUnlockModal onContinue={dismissCreditUnlockModal} />
      )}

      {/* Instant Negative Cash Flow Game Over Modal */}
      {state.activeModal?.type === 'game_over' && (
        <GameOverModal
          reason={state.activeModal.reason}
          monthlyCashFlow={state.activeModal.monthlyCashFlow}
          turn={state.turn}
          happiness={state.happiness}
          gameMode={state.gameMode}
          financials={financials}
          onPlayAgain={handleResetOrSwitch}
        />
      )}
    </div>
  );
}
