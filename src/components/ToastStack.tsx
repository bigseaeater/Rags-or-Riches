import type { ToastItem } from '../types/game';

interface ToastStackProps {
  toasts: ToastItem[];
}

export function ToastStack({ toasts }: ToastStackProps) {
  if (toasts.length === 0) return null;

  const toneClasses: Record<ToastItem['tone'], string> = {
    positive:
      'bg-[#136E47] dark:bg-emerald-500 text-white dark:text-[#07150E] border-[#0E5938] dark:border-emerald-400',
    negative:
      'bg-[#B5372A] dark:bg-rose-500 text-white border-[#952B20] dark:border-rose-400',
    gold: 'bg-[#B97204] dark:bg-amber-400 text-white dark:text-[#1C1404] border-[#965C03] dark:border-amber-300',
    neutral:
      'bg-[#26332C] dark:bg-[#2A3730] text-[#F4F1EA] border-[#1B2520] dark:border-[#3A4B42]',
  };

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-[154px] inset-x-0 z-30 flex flex-col items-center gap-1.5 px-4"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`animate-toast-enter max-w-[340px] rounded-full px-3.5 py-1.5 border shadow-[0_6px_20px_rgba(0,0,0,0.2)] flex items-center gap-2 text-xs font-bold ${toneClasses[toast.tone]}`}
        >
          <span className="font-mono tabular-nums whitespace-nowrap">
            {toast.label}
          </span>
          {toast.detail && (
            <span className="text-[11px] font-medium opacity-90 truncate">
              · {toast.detail}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
