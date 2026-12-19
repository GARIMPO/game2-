import { ArrowUp, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface TouchControlsProps {
  visible: boolean;
  onMoveVectorChange: (x: number, y: number) => void;
  onSprintChange: (active: boolean) => void;
  onJumpChange: (active: boolean) => void;
  onFirstInteract?: () => void;
}

const MAX_STICK_RADIUS = 42;

/**
 * Display touch responsivo para celular (visão de cima estilo Harvest Moon / Zelda):
 * - Joystick virtual analógico 360° (inclinar pouco = andar, inclinar até a borda = correr).
 * - Botões independentes multi-touch de Correr e Pular (permite mover + pular ao mesmo tempo).
 */
export function TouchControls({
  visible,
  onMoveVectorChange,
  onSprintChange,
  onJumpChange,
  onFirstInteract,
}: TouchControlsProps) {
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [sprintPressed, setSprintPressed] = useState(false);
  const [jumpPressed, setJumpPressed] = useState(false);

  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const sprintPointersRef = useRef<Set<number>>(new Set());
  const jumpPointersRef = useRef<Set<number>>(new Set());

  const resetStick = useCallback(() => {
    stickPointerIdRef.current = null;
    setStickActive(false);
    setStickOffset({ x: 0, y: 0 });
    onMoveVectorChange(0, 0);
  }, [onMoveVectorChange]);

  const clearAll = useCallback(() => {
    resetStick();
    sprintPointersRef.current.clear();
    jumpPointersRef.current.clear();
    setSprintPressed(false);
    setJumpPressed(false);
    onSprintChange(false);
    onJumpChange(false);
  }, [resetStick, onSprintChange, onJumpChange]);

  useEffect(() => {
    if (!visible) {
      clearAll();
    }
  }, [visible, clearAll]);

  useEffect(() => {
    const onBlur = () => clearAll();
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      clearAll();
    };
  }, [clearAll]);

  const updateStickFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = stickBaseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width * 0.5;
      const centerY = rect.top + rect.height * 0.5;

      const dx = clientX - centerX;
      const dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, MAX_STICK_RADIUS);

      const angle = Math.atan2(dy, dx);
      const ox = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
      const oy = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

      setStickOffset({ x: ox, y: oy });
      onMoveVectorChange(ox / MAX_STICK_RADIUS, oy / MAX_STICK_RADIUS);
    },
    [onMoveVectorChange],
  );

  const handleStickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!visible) return;
    e.preventDefault();
    e.stopPropagation();
    onFirstInteract?.();
    if (stickPointerIdRef.current !== null) return;
    stickPointerIdRef.current = e.pointerId;
    setStickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Alguns navegadores móveis podem recusar captura sintética
    }
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Sem ação
    }
    resetStick();
  };

  const handleSprintPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!visible) return;
    e.preventDefault();
    e.stopPropagation();
    onFirstInteract?.();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Sem ação
    }
    const wasEmpty = sprintPointersRef.current.size === 0;
    sprintPointersRef.current.add(e.pointerId);
    if (wasEmpty) {
      setSprintPressed(true);
      onSprintChange(true);
    }
  };

  const handleSprintPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!sprintPointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Sem ação
    }
    sprintPointersRef.current.delete(e.pointerId);
    if (sprintPointersRef.current.size === 0) {
      setSprintPressed(false);
      onSprintChange(false);
    }
  };

  const handleJumpPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!visible) return;
    e.preventDefault();
    e.stopPropagation();
    onFirstInteract?.();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Sem ação
    }
    const wasEmpty = jumpPointersRef.current.size === 0;
    jumpPointersRef.current.add(e.pointerId);
    if (wasEmpty) {
      setJumpPressed(true);
      onJumpChange(true);
    }
  };

  const handleJumpPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!jumpPointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Sem ação
    }
    jumpPointersRef.current.delete(e.pointerId);
    if (jumpPointersRef.current.size === 0) {
      setJumpPressed(false);
      onJumpChange(false);
    }
  };

  if (!visible) return null;

  return (
    <div
      className="safe-area-controls pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between"
      aria-label="Controles touch na tela"
    >
      {/* Joystick virtual analógico 360° */}
      <div
        ref={stickBaseRef}
        role="application"
        aria-label="Joystick analógico de movimento"
        onPointerDown={handleStickPointerDown}
        onPointerMove={handleStickPointerMove}
        onPointerUp={handleStickPointerEnd}
        onPointerCancel={handleStickPointerEnd}
        onLostPointerCapture={handleStickPointerEnd}
        onContextMenu={(e) => e.preventDefault()}
        className={`touch-control-surface pointer-events-auto relative flex h-[126px] w-[126px] items-center justify-center rounded-full border transition-colors duration-100 sm:h-[138px] sm:w-[138px] ${
          stickActive
            ? 'border-[#F8FAFC]/80 bg-[#1E293B]/38'
            : 'border-[#F8FAFC]/45 bg-[#1E293B]/24'
        }`}
      >
        {/* Cruz discreta de orientação 4 direções */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 flex items-center justify-center opacity-30"
        >
          <div className="absolute h-full w-px bg-[#F8FAFC]" />
          <div className="absolute h-px w-full bg-[#F8FAFC]" />
        </div>

        {/* Botão/alavanca do joystick */}
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${stickOffset.x}px, ${stickOffset.y}px, 0)`,
          }}
          className={`pointer-events-none h-14 w-14 rounded-full border transition-colors duration-75 ${
            stickActive
              ? 'border-[#F8FAFC] bg-[#F8FAFC]/88 shadow-md'
              : 'border-[#F8FAFC]/65 bg-[#F8FAFC]/52'
          }`}
        />
      </div>

      {/* Botões de ação multi-touch independentes (Correr + Pular) */}
      <div className="pointer-events-auto flex items-end gap-3">
        <button
          type="button"
          aria-label="Correr"
          aria-pressed={sprintPressed}
          onPointerDown={handleSprintPointerDown}
          onPointerUp={handleSprintPointerEnd}
          onPointerCancel={handleSprintPointerEnd}
          onLostPointerCapture={handleSprintPointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          className={`touch-control-surface motion-safe-transition flex h-16 w-16 flex-col items-center justify-center rounded-full border transition-transform duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A5F] sm:h-[70px] sm:w-[70px] ${
            sprintPressed
              ? 'scale-92 border-[#F8FAFC]/95 bg-[#334155]/90 text-white'
              : 'border-[#F8FAFC]/40 bg-[#1E293B]/28 text-[#F8FAFC]/90'
          }`}
        >
          <Zap className="h-5 w-5 stroke-[2.2]" />
          <span className="mt-0.5 text-[10px] font-medium">Correr</span>
        </button>

        <button
          type="button"
          aria-label="Pular"
          aria-pressed={jumpPressed}
          onPointerDown={handleJumpPointerDown}
          onPointerUp={handleJumpPointerEnd}
          onPointerCancel={handleJumpPointerEnd}
          onLostPointerCapture={handleJumpPointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          className={`touch-control-surface motion-safe-transition flex h-20 w-20 flex-col items-center justify-center rounded-full border transition-transform duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E07A5F] sm:h-[86px] sm:w-[86px] ${
            jumpPressed
              ? 'scale-92 border-[#F8FAFC]/95 bg-[#E07A5F]/92 text-white'
              : 'border-[#F8FAFC]/42 bg-[#1E293B]/32 text-[#F8FAFC]/92'
          }`}
        >
          <ArrowUp className="h-7 w-7 stroke-[2.4]" />
          <span className="mt-0.5 text-[11px] font-medium">Pular</span>
        </button>
      </div>
    </div>
  );
}
