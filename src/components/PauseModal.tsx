interface PauseModalProps {
  onResume: () => void;
  onReset: () => void;
  onReturnTitle: () => void;
}

/**
 * Painel minimalista de pausa para continuar, reposicionar Marcos ou voltar ao início.
 */
export function PauseModal({ onResume, onReset, onReturnTitle }: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pausa"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0F172A]/28 px-4"
    >
      <div className="w-full max-w-[300px] rounded-2xl border border-[#1E293B]/10 bg-[#F8FAFC] p-6 text-center shadow-lg">
        <h2 className="font-display text-2xl font-bold text-[#1E293B]">Pausa</h2>
        <p className="mt-1 text-sm text-[#64748B]">Movimentação suspensa</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="motion-safe-transition min-h-[44px] w-full cursor-pointer rounded-xl bg-[#1E293B] px-5 py-2.5 text-sm font-semibold text-[#F8FAFC] transition-transform duration-100 hover:bg-[#334155] active:scale-97 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A5F]"
          >
            Continuar
          </button>

          <button
            type="button"
            onClick={onReset}
            className="motion-safe-transition min-h-[44px] w-full cursor-pointer rounded-xl border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-medium text-[#1E293B] transition-colors duration-100 hover:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A5F]"
          >
            Reiniciar posição
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[44px] w-full cursor-pointer rounded-xl px-5 py-2.5 text-sm font-medium text-[#64748B] transition-colors duration-100 hover:text-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A5F]"
          >
            Tela inicial
          </button>
        </div>
      </div>
    </div>
  );
}
