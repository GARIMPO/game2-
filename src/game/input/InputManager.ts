import { KEY_TO_CHARACTER_ACTION } from '../animation/actionSprites';
import type { CharacterActionId, InputSnapshot } from '../types';
import { isPreventDefaultKey, mapKeyCodeToAction } from './keyboardBindings';

/**
 * Gerencia e unifica todas as fontes de entrada:
 * - Teclado (WASD / Setas em 8 direções, Shift correr, Espaço pular)
 * - Controle touch virtual (joystick analógico 360° + botões multi-touch de Correr e Pular)
 */
export class InputManager {
  private keyLeft = false;
  private keyRight = false;
  private keyUp = false;
  private keyDown = false;
  private keyJump = false;
  private keySprint = false;

  private touchVecX = 0;
  private touchVecY = 0;
  private touchJump = false;
  private touchSprint = false;

  private prevJumpHeld = false;
  private jumpQueuedPress = false;
  private jumpQueuedRelease = false;

  private enabled = true;
  private onPauseToggle?: () => void;
  private onStartShortcut?: () => void;
  private onMuteToggle?: () => void;
  private onResetShortcut?: () => void;
  private onCharacterToggle?: () => void;
  private onActionTrigger?: (actionId: CharacterActionId) => void;
  private onCommandsToggle?: () => void;
  private onInteract?: () => void;
  private onWhistle?: () => void;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundVisibilityChange: () => void;

  constructor(options?: {
    onPauseToggle?: () => void;
    onStartShortcut?: () => void;
    onMuteToggle?: () => void;
    onResetShortcut?: () => void;
    onCharacterToggle?: () => void;
    onActionTrigger?: (actionId: CharacterActionId) => void;
    onCommandsToggle?: () => void;
    onInteract?: () => void;
    onWhistle?: () => void;
  }) {
    this.onPauseToggle = options?.onPauseToggle;
    this.onStartShortcut = options?.onStartShortcut;
    this.onMuteToggle = options?.onMuteToggle;
    this.onResetShortcut = options?.onResetShortcut;
    this.onCharacterToggle = options?.onCharacterToggle;
    this.onActionTrigger = options?.onActionTrigger;
    this.onCommandsToggle = options?.onCommandsToggle;
    this.onInteract = options?.onInteract;
    this.onWhistle = options?.onWhistle;

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.clearAll.bind(this);
    this.boundVisibilityChange = () => {
      if (document.hidden) {
        this.clearAll();
      }
    };
  }

  public attach(): void {
    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);
  }

  public detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
    this.clearAll();
  }

  public setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (!enabled) {
      this.clearAll();
    }
  }

  /** Define o vetor normalizado (-1..1) do joystick analógico virtual */
  public setTouchMoveVector(x: number, y: number): void {
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      this.touchVecX = x / mag;
      this.touchVecY = y / mag;
    } else if (mag < 0.04) {
      this.touchVecX = 0;
      this.touchVecY = 0;
    } else {
      this.touchVecX = x;
      this.touchVecY = y;
    }
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public setTouchJump(active: boolean): void {
    if (active && !this.touchJump) {
      this.jumpQueuedPress = true;
    } else if (!active && this.touchJump) {
      this.jumpQueuedRelease = true;
    }
    this.touchJump = active;
  }

  public clearAll(): void {
    this.keyLeft = false;
    this.keyRight = false;
    this.keyUp = false;
    this.keyDown = false;
    this.keyJump = false;
    this.keySprint = false;
    this.touchVecX = 0;
    this.touchVecY = 0;
    this.touchJump = false;
    this.touchSprint = false;
    this.prevJumpHeld = false;
    this.jumpQueuedPress = false;
    this.jumpQueuedRelease = false;
  }

  public consumeSnapshot(): InputSnapshot {
    if (!this.enabled) {
      this.jumpQueuedPress = false;
      this.jumpQueuedRelease = false;
      return {
        moveX: 0,
        moveY: 0,
        sprintHeld: false,
        jumpHeld: false,
        jumpJustPressed: false,
        jumpJustReleased: false,
      };
    }

    const kbX = (this.keyRight ? 1 : 0) - (this.keyLeft ? 1 : 0);
    const kbY = (this.keyDown ? 1 : 0) - (this.keyUp ? 1 : 0);
    const touchMag = Math.hypot(this.touchVecX, this.touchVecY);
    const stickTriggersSprint = touchMag >= 0.82;

    let moveX = kbX + this.touchVecX;
    let moveY = kbY + this.touchVecY;

    // Normaliza vetor combinado para que diagonais tenham a mesma velocidade que eixos cardeais
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    const jumpHeld = this.keyJump || this.touchJump;
    const jumpJustPressed = this.jumpQueuedPress || (jumpHeld && !this.prevJumpHeld);
    const jumpJustReleased = this.jumpQueuedRelease || (!jumpHeld && this.prevJumpHeld);

    this.prevJumpHeld = jumpHeld;
    this.jumpQueuedPress = false;
    this.jumpQueuedRelease = false;

    return {
      moveX,
      moveY,
      sprintHeld: this.keySprint || this.touchSprint || stickTriggersSprint,
      jumpHeld,
      jumpJustPressed,
      jumpJustReleased,
    };
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (isPreventDefaultKey(e.code)) {
      e.preventDefault();
    }

    if (e.repeat) return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      this.onPauseToggle?.();
      return;
    }
    if (e.code === 'Enter') {
      this.onStartShortcut?.();
      return;
    }
    if (e.code === 'KeyM') {
      this.onMuteToggle?.();
      return;
    }
    if (e.code === 'KeyR') {
      this.onResetShortcut?.();
      return;
    }
    if (e.code === 'KeyC') {
      this.onCharacterToggle?.();
      return;
    }
    if (e.code === 'KeyH' || e.code === 'KeyK') {
      this.onCommandsToggle?.();
      return;
    }

    if (!this.enabled) {
      if (e.code === 'Space') {
        this.onStartShortcut?.();
      }
      return;
    }

    if (e.code === 'KeyB') {
      this.onInteract?.();
      return;
    }

    if (e.code === 'KeyV') {
      this.onWhistle?.();
      return;
    }

    const specialAction = KEY_TO_CHARACTER_ACTION[e.code];
    if (specialAction) {
      this.onActionTrigger?.(specialAction);
      return;
    }

    const action = mapKeyCodeToAction(e.code);
    if (!action) return;

    if (action === 'left') this.keyLeft = true;
    if (action === 'right') this.keyRight = true;
    if (action === 'up') this.keyUp = true;
    if (action === 'down') this.keyDown = true;
    if (action === 'sprint') this.keySprint = true;
    if (action === 'jump') {
      if (!this.keyJump) {
        this.jumpQueuedPress = true;
      }
      this.keyJump = true;
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const action = mapKeyCodeToAction(e.code);
    if (!action) return;

    if (action === 'left') this.keyLeft = false;
    if (action === 'right') this.keyRight = false;
    if (action === 'up') this.keyUp = false;
    if (action === 'down') this.keyDown = false;
    if (action === 'sprint') this.keySprint = false;
    if (action === 'jump') {
      if (this.keyJump) {
        this.jumpQueuedRelease = true;
      }
      this.keyJump = false;
    }
  }
}
