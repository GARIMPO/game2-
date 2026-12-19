import { CHARACTER_LIST, CHARACTER_MAP } from '../game/animation/characters';
import type { CharacterId } from '../game/types';

interface TitleOverlayProps {
  activeCharacterId: CharacterId;
  onSelectCharacter: (id: CharacterId) => void;
  onStart: () => void;
}

/**
 * Tela inicial limpa sobre a plataforma 3/4 com o personagem ativo respirando em posição frontal.
 */
export function TitleOverlay({
  activeCharacterId,
  onSelectCharacter,
  onStart,
}: TitleOverlayProps) {
  const activeName = CHARACTER_MAP[activeCharacterId].name;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-start pt-[6vh] sm:pt-[8vh]">
      <div className="flex flex-col items-center rounded-3xl border border-[#1E293B]/12 bg-[#F8FAFC]/82 px-7 py-5 text-center shadow-lg backdrop-blur-md">
        <svg
          width="260"
          height="68"
          viewBox="0 0 280 78"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={activeName}
          className="h-auto w-[212px] sm:w-[252px]"
        >
          <text
            x="140"
            y="48"
            textAnchor="middle"
            fontFamily="Bricolage Grotesque, system-ui, sans-serif"
            fontWeight="700"
            fontSize="52"
            letterSpacing="-1.5"
            fill="#1E293B"
          >
            {activeName}
          </text>
          <line x1="88" y1="62" x2="192" y2="62" stroke="#E07A5F" strokeWidth="3" strokeLinecap="round" />
        </svg>

        <p className="mt-1 text-sm font-medium text-[#475569]">
          Vila de Marcos · Casa, horta, cercado, galinheiro e praia
        </p>

        <div
          role="group"
          aria-label="Selecionar personagem"
          className="pointer-events-auto mt-4 inline-flex items-center gap-1 rounded-xl bg-[#1E293B]/8 p-1"
        >
          {CHARACTER_LIST.map((character) => {
            const isSelected = character.id === activeCharacterId;
            return (
              <button
                key={character.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectCharacter(character.id)}
                className={`motion-safe-transition min-h-[38px] min-w-[92px] cursor-pointer rounded-lg px-4 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A5F] ${
                  isSelected
                    ? 'bg-[#1E293B] text-[#F8FAFC]'
                    : 'text-[#334155] hover:bg-[#1E293B]/8'
                }`}
              >
                {character.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onStart}
          className="motion-safe-transition pointer-events-auto mt-3.5 min-h-[46px] cursor-pointer rounded-xl bg-[#1E293B] px-9 py-2.5 text-base font-semibold text-[#F8FAFC] transition-transform duration-150 hover:bg-[#334155] active:scale-96 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A5F]"
        >
          Iniciar
        </button>

        <p className="mt-3 text-xs text-[#475569]">
          WASD / Setas mover · Shift correr · Espaço pular · H comandos · C trocar
        </p>
      </div>
    </div>
  );
}
