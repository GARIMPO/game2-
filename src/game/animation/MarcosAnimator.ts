import type {
  CharacterActionId,
  CharacterDefinition,
  MarcosAnimState,
  PlayerPhysicsConfig,
  PlayerState,
  SpriteFrameMeta,
} from '../types';
import { CHARACTER_ACTION_MAP } from './actionSprites';
import { CHARACTER_MAP } from './characters';

export interface RenderPose {
  state: MarcosAnimState;
  activeAction: CharacterActionId | null;
  frame: SpriteFrameMeta;
  spriteScale: number;
  fallbackBodyColor: string;
  flipX: boolean;
  scaleX: number;
  scaleY: number;
  bobOffsetY: number;
}

/**
 * Máquina de estados de animação 4 direções + 13 ações especiais de sprites
 * compartilhada entre Marcos e Clara.
 */
export class MarcosAnimator {
  private character: CharacterDefinition = CHARACTER_MAP.marcos;
  private currentState: MarcosAnimState = 'idle';
  private activeAction: CharacterActionId | null = null;
  private actionTime = 0;
  private lastActionFrameIndex = -1;
  private knockCount = 0;
  private manualPoseIndex = 0;
  private animTime = 0;
  private cycleTime = 0;
  private scaleX = 1;
  private scaleY = 1;

  public setCharacter(character: CharacterDefinition): void {
    if (this.character.id === character.id) return;
    this.character = character;
    this.manualPoseIndex = 0;
    this.actionTime = 0;
    this.lastActionFrameIndex = -1;
    this.knockCount = 0;
    // Pequeno pulso visual discreto para feedback imediato ao alternar personagem
    this.scaleX = 1.08;
    this.scaleY = 0.92;
  }

  /**
   * Aciona (ou alterna) uma ação especial de sprite.
   * - Para `idle_pose`, avança para a próxima pose extra a cada toque.
   * - Para as demais ações, repetir o mesmo comando cancela e volta ao normal.
   */
  public triggerAction(actionId: CharacterActionId): CharacterActionId | null {
    const meta = CHARACTER_ACTION_MAP[actionId];
    const frames = this.character.actions[actionId];
    if (!meta || !frames || frames.length === 0) return this.activeAction;

    if (meta.cycleManual) {
      if (this.activeAction === actionId) {
        this.manualPoseIndex = (this.manualPoseIndex + 1) % frames.length;
      } else {
        this.activeAction = actionId;
        this.manualPoseIndex = 0;
      }
    } else if (this.activeAction === actionId) {
      this.activeAction = null;
    } else {
      this.activeAction = actionId;
      this.actionTime = 0;
      this.lastActionFrameIndex = -1;
      this.knockCount = 0;
    }

    this.scaleX = 1.06;
    this.scaleY = 0.94;
    return this.activeAction;
  }

  public clearAction(): void {
    if (this.activeAction !== null) {
      this.activeAction = null;
      this.actionTime = 0;
      this.lastActionFrameIndex = -1;
      this.knockCount = 0;
    }
  }

  public clearActionIf(actionId: CharacterActionId): boolean {
    if (this.activeAction === actionId) {
      this.clearAction();
      return true;
    }
    return false;
  }

  public setForcedAction(actionId: CharacterActionId): void {
    if (this.activeAction === actionId) return;
    this.activeAction = actionId;
    this.actionTime = 0;
    this.lastActionFrameIndex = -1;
    this.knockCount = 0;
    this.scaleX = 1.08;
    this.scaleY = 0.92;
  }

  public getActiveAction(): CharacterActionId | null {
    return this.activeAction;
  }

  public reset(): void {
    this.currentState = 'idle';
    this.activeAction = null;
    this.actionTime = 0;
    this.lastActionFrameIndex = -1;
    this.knockCount = 0;
    this.manualPoseIndex = 0;
    this.animTime = 0;
    this.cycleTime = 0;
    this.scaleX = 1;
    this.scaleY = 1;
  }

  public update(
    dt: number,
    player: PlayerState,
    physics: PlayerPhysicsConfig,
    callbacks?: { onKnock?: (knockIndex: number) => void; onActionEnd?: (actionId: CharacterActionId) => void },
  ): RenderPose {
    this.animTime += dt;
    const speed = Math.hypot(player.vx, player.vy);

    // Se houver uma ação especial ativa
    if (this.activeAction) {
      const meta = CHARACTER_ACTION_MAP[this.activeAction];
      const isMoving = speed > 22;
      const isAutoSwim = this.activeAction === 'swimming' && player.isSwimming;
      if (!isAutoSwim && (!player.grounded || (isMoving && !meta.allowMove))) {
        // Movimento ou pulo cancela automaticamente poses fixas (dormir, pescar, comer, etc.)
        const ended = this.activeAction;
        this.activeAction = null;
        this.actionTime = 0;
        this.lastActionFrameIndex = -1;
        this.knockCount = 0;
        callbacks?.onActionEnd?.(ended);
      }
    }

    if (this.activeAction) {
      const meta = CHARACTER_ACTION_MAP[this.activeAction];
      const frames = this.character.actions[this.activeAction];
      this.actionTime += dt;

      const isFacingLeft =
        player.facing === 'left' ||
        player.facing === 'down_left' ||
        player.facing === 'up_left';
      const isFacingRight =
        player.facing === 'right' ||
        player.facing === 'down_right' ||
        player.facing === 'up_right';

      let frameIndex = 0;
      if (meta.cycleManual) {
        frameIndex = this.manualPoseIndex % frames.length;
      } else if (this.activeAction === 'squat') {
        frameIndex = isFacingLeft || isFacingRight ? Math.min(1, frames.length - 1) : 0;
      } else if (frames.length > 1) {
        const rawIndex = Math.floor(this.actionTime * meta.fps);
        if (meta.loop) {
          frameIndex = rawIndex % frames.length;
        } else {
          frameIndex = Math.min(frames.length - 1, rawIndex);
        }
      }

      const frame = frames[frameIndex];

      // Dispara o som TOC! exatamente no quadro de impacto da batida na porta
      if (this.activeAction === 'knocking_on_door' && frameIndex !== this.lastActionFrameIndex) {
        this.lastActionFrameIndex = frameIndex;
        if (frame.id.includes('_impact_')) {
          callbacks?.onKnock?.(this.knockCount);
          this.knockCount += 1;
          this.scaleX = 1.03;
          this.scaleY = 0.97;
        }
      } else if (frameIndex !== this.lastActionFrameIndex) {
        this.lastActionFrameIndex = frameIndex;
      }

      // Após concluir as 3 batidas e abaixar o braço, retorna suavemente ao estado normal
      if (
        this.activeAction === 'knocking_on_door' &&
        this.actionTime >= frames.length / meta.fps + 0.28
      ) {
        const ended = this.activeAction;
        this.activeAction = null;
        this.actionTime = 0;
        this.lastActionFrameIndex = -1;
        this.knockCount = 0;
        callbacks?.onActionEnd?.(ended);
      } else {
        const blend = Math.min(1, dt * 15);
        this.scaleX += (1 - this.scaleX) * blend;
        this.scaleY += (1 - this.scaleY) * blend;

        const wave = Math.sin(this.animTime * 2.8);
        const bobOffsetY =
          this.activeAction === 'cheer'
            ? Math.abs(Math.sin(this.actionTime * 7.5)) * -4.0
            : this.activeAction === 'swimming'
              ? Math.sin(this.actionTime * 5.2) * 2.2
              : this.activeAction === 'carrying' && speed > 18
                ? Math.abs(Math.sin(this.actionTime * 9.0)) * -2.2
                : wave * -0.4;

        const nativeFacing = frame.nativeFacing ?? meta.defaultFacing;
        const flipX =
          (isFacingLeft && nativeFacing === 'right') ||
          (isFacingRight && nativeFacing === 'left');

        return {
          state: speed > 14 ? 'walk' : 'idle',
          activeAction: this.activeAction,
          frame,
          spriteScale: this.character.spriteScale * (frame.scale ?? 1),
          fallbackBodyColor: this.character.fallbackBodyColor,
          flipX,
          scaleX: this.scaleX,
          scaleY: this.scaleY,
          bobOffsetY,
        };
      }
    }

    let nextState: MarcosAnimState;
    if (!player.grounded) {
      nextState = 'jump';
    } else if (player.landTimer > 0 && speed < 55) {
      nextState = 'land';
    } else if (speed >= physics.runAnimSpeedThreshold) {
      nextState = 'run';
    } else if (speed > 14) {
      nextState = 'walk';
    } else {
      nextState = 'idle';
    }

    if (nextState !== this.currentState) {
      this.currentState = nextState;
      this.cycleTime = 0;
    } else {
      const rate =
        nextState === 'walk'
          ? 0.7 + (speed / physics.walkSpeed) * 0.45
          : nextState === 'run'
            ? 0.95 + (speed / physics.runSpeed) * 0.45
            : 1;
      this.cycleTime += dt * rate;
    }

    if (player.justJumped) {
      this.scaleX = 0.88;
      this.scaleY = 1.14;
    } else if (player.justLanded) {
      const strength = Math.min(1, player.landImpactSpeed / 560);
      this.scaleX = 1 + 0.14 * strength;
      this.scaleY = 1 - 0.13 * strength;
    }

    const blend = Math.min(1, dt * 15);
    this.scaleX += (1 - this.scaleX) * blend;
    this.scaleY += (1 - this.scaleY) * blend;

    const isDiagonal =
      player.facing === 'down_right' ||
      player.facing === 'down_left' ||
      player.facing === 'up_right' ||
      player.facing === 'up_left';
    const frames = this.character.frames[this.currentState][player.facing];
    let frameIndex = 0;
    if (frames.length > 1) {
      let fps = 7.5;
      if (this.currentState === 'run') {
        if (isDiagonal) {
          fps = 10.2;
        } else if (player.facing === 'up') {
          fps = frames.length <= 2 ? 8.2 : 11.2;
        } else {
          fps = player.facing === 'down' ? 8.2 : 10.5;
        }
      } else if (this.currentState === 'walk') {
        fps = isDiagonal ? 8.0 : frames.length >= 6 ? 9.5 : 7.5;
      }
      frameIndex = Math.floor(this.cycleTime * fps) % frames.length;
    }
    const frame = frames[frameIndex];

    // Balanço suave estilo Harvest Moon / Stardew Valley
    let bobOffsetY = 0;
    let breathX = 1;
    let breathY = 1;
    if (this.currentState === 'idle') {
      const wave = Math.sin(this.animTime * 2.6);
      breathY = 1 + wave * 0.013;
      breathX = 1 - wave * 0.007;
      bobOffsetY = wave * -0.45;
    } else if (this.currentState === 'walk') {
      bobOffsetY = Math.abs(Math.sin(this.cycleTime * Math.PI * 3.75)) * -1.8;
    } else if (this.currentState === 'run') {
      bobOffsetY = Math.abs(Math.sin(this.cycleTime * Math.PI * 5.2)) * -3.0;
    }

    const flipX =
      ((player.facing === 'left' || player.facing === 'down_left') && frame.nativeFacing === 'right') ||
      ((player.facing === 'right' || player.facing === 'down_right') && frame.nativeFacing === 'left');

    return {
      state: this.currentState,
      activeAction: null,
      frame,
      spriteScale: this.character.spriteScale * (frame.scale ?? 1),
      fallbackBodyColor: this.character.fallbackBodyColor,
      flipX,
      scaleX: this.scaleX * breathX,
      scaleY: this.scaleY * breathY,
      bobOffsetY,
    };
  }

  public getState(): MarcosAnimState {
    return this.currentState;
  }
}
