import { Award, Building2, Sparkles } from 'lucide-react';

interface CreditUnlockModalProps {
  onContinue: () => void;
}

export function CreditUnlockModal({ onContinue }: CreditUnlockModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="credit-unlock-title"
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[4px]"
    >
      <div className="animate-modal-enter modal-wood-card w-full max-w-[390px] rounded-3xl p-5 text-center">
        <div className="modal-medallion w-16 h-16 mx-auto mb-3 rounded-full bg-gradient-to-br from-[#F4CF74] via-[#E5B64C] to-[#0f764a] border-2 border-[#fff0c2] text-[#1f1b16] flex items-center justify-center shadow-lg">
          <Award className="w-8 h-8 stroke-[2.2] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]" />
        </div>

        <div className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#faf6ef] border border-[#96cfa9] text-[#0f764a] mb-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Credit Score Maxed</span>
        </div>

        <h2
          id="credit-unlock-title"
          className="font-display text-[26px] font-bold tracking-tight text-[#1f1b16] leading-tight mb-2"
        >
          Credit Unlocked! (3/3)
        </h2>

        <div className="modal-inner-box rounded-2xl p-3 mb-4 text-left flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#edf7f1] border border-[#b7dcc6] text-[#0f764a] flex items-center justify-center shrink-0 mt-0.5">
            <Building2 className="w-4 h-4" />
          </div>
          <p className="text-xs font-semibold text-[#2c241b] leading-relaxed">
            You paid off all 3 starting debts. Property loans and real estate
            financing are now unlocked!
          </p>
        </div>

        <button
          id="btn-credit-unlock-continue"
          type="button"
          onClick={onContinue}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl font-extrabold text-xs bg-[#0f764a] hover:bg-[#0c623d] text-white border border-[#0a5233] border-b-[3px] border-b-[#083f27] shadow-sm active:translate-y-[1.5px] active:border-b transition cursor-pointer"
        >
          Keep Playing
        </button>
      </div>
    </div>
  );
}
