import {
  CHARACTER_MAP,
  getAllCharacterSpriteFrames,
  getNextCharacterId,
} from './animation/characters';
import { MarcosAnimator, type RenderPose } from './animation/MarcosAnimator';
import { SpriteLoader } from './animation/SpriteLoader';
import { SoundFX } from './audio/SoundFX';
import { ARENA_CONFIG, PLAYER_PHYSICS_CONFIG } from './config';
import { InputManager } from './input/InputManager';
import { PlayerPhysics } from './physics/PlayerPhysics';
import { GameRenderer } from './render/GameRenderer';
import { ParticlePool } from './render/ParticlePool';
import type { CharacterActionId, CharacterId, GameMode, TelemetrySnapshot } from './types';
import { ChimneySmoke } from './world/ChimneySmoke';
import { updateChickens } from './world/chickenCoop';
import {
  createInitialDogState,
  getDogTelemetryState,
  updatePetDog,
  whistleForDog,
} from './world/petDog';
import { updatePigpen } from './world/pigpen';
import {
  TREE_SWING_META,
  dismountSwing,
  getSwingInteractionState,
  mountSwing,
  updateTreeSwing,
} from './world/treeSwing';
import { HOUSE_MARCOS_META, getAllWorldSpriteFrames } from './world/worldAssets';
import {
  SWIM_ENTER_DEPTH,
  SWIM_EXIT_DEPTH,
  createWorldMap,
  getWaterDepthAt,
  isWorldBlocked,
  updateWorldCrabs,
  type GeneratedWorld,
} from './world/worldMap';

export interface GameEngineCallbacks {
  onTelemetry?: (snapshot: TelemetrySnapshot) => void;
  onModeRequest?: (action: 'start' | 'pause-toggle') => void;
  onMuteChange?: (muted: boolean) => void;
  onCharacterChange?: (characterId: CharacterId) => void;
  onActionChange?: (actionId: CharacterActionId | null) => void;
  onCommandsToggle?: () => void;
}

/**
 * Loop principal isolado a 60fps para movimentação 2.5D top-down (Harvest Moon / Zelda).
 * Conecta Input -> Física -> Animação -> Partículas/Áudio -> Renderização Canvas.
 */
export class GameEngine {
  public readonly input: InputManager;
  public readonly sound: SoundFX;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private physics: PlayerPhysics;
  private animator: MarcosAnimator;
  private sprites: SpriteLoader;
  private particles: ParticlePool;
  private renderer: GameRenderer;
  private world: GeneratedWorld;
  private smoke: ChimneySmoke;
  private callbacks: GameEngineCallbacks;

  private mode: GameMode = 'TITLE_MENU';
  private inputBlocked = false;
  private activeCharacterId: CharacterId = 'marcos';
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private viewportWidth = 1;
  private viewportHeight = 1;
  private telemetryTimer = 0;
  private lastTelemetryKey = '';
  private lastPose: RenderPose | null = null;

  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: GameEngineCallbacks = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Não foi possível inicializar o contexto 2D do Canvas.');
    }
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.sound = new SoundFX();
    this.input = new InputManager({
      onPauseToggle: () => this.callbacks.onModeRequest?.('pause-toggle'),
      onStartShortcut: () => {
        if (this.mode === 'TITLE_MENU') {
          this.callbacks.onModeRequest?.('start');
        }
      },
      onMuteToggle: () => {
        const muted = this.sound.toggleMute();
        this.callbacks.onMuteChange?.(muted);
      },
      onResetShortcut: () => {
        if (this.mode === 'PLAYING') {
          this.resetPlayer();
        }
      },
      onCharacterToggle: () => {
        if (this.mode !== 'PAUSED') {
          this.cycleCharacter();
        }
      },
      onActionTrigger: (actionId) => {
        if (this.mode === 'PLAYING') {
          this.triggerAction(actionId);
        }
      },
      onCommandsToggle: () => {
        if (this.mode === 'PLAYING') {
          this.callbacks.onCommandsToggle?.();
        }
      },
      onInteract: () => {
        if (this.mode === 'PLAYING') {
          this.toggleSwing();
        }
      },
      onWhistle: () => {
        if (this.mode === 'PLAYING') {
          this.whistleDog();
        }
      },
    });

    this.world = createWorldMap();

    const houseDrawW = HOUSE_MARCOS_META.width * HOUSE_MARCOS_META.scale;
    const houseDrawH = HOUSE_MARCOS_META.height * HOUSE_MARCOS_META.scale;
    const houseLeft = HOUSE_MARCOS_META.worldX - houseDrawW * 0.5;
    const houseTop = HOUSE_MARCOS_META.worldBaseY - houseDrawH;
    const chimneyWorldX = houseLeft + HOUSE_MARCOS_META.chimneyOffsetX * HOUSE_MARCOS_META.scale;
    const chimneyWorldY = houseTop + HOUSE_MARCOS_META.chimneyOffsetY * HOUSE_MARCOS_META.scale;
    this.smoke = new ChimneySmoke(chimneyWorldX, chimneyWorldY);

    this.physics = new PlayerPhysics(
      PLAYER_PHYSICS_CONFIG,
      ARENA_CONFIG,
      this.world.spawnX,
      this.world.spawnY,
    );
    this.animator = new MarcosAnimator();
    this.sprites = new SpriteLoader();
    this.particles = new ParticlePool();
    this.renderer = new GameRenderer();
  }

  public start(): void {
    this.updateCanvasSize();
    this.renderer.resetCamera(
      this.physics.state.x,
      this.physics.state.y,
      this.viewportWidth,
      this.viewportHeight,
      ARENA_CONFIG,
    );
    this.input.attach();
    this.input.setEnabled(this.mode === 'PLAYING' && !this.inputBlocked);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(() => this.updateCanvasSize());
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', this.handleWindowResize);
    }

    void this.sprites.preload([
      ...getAllCharacterSpriteFrames(),
      ...getAllWorldSpriteFrames(),
    ]);

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
    this.emitTelemetry(true);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.input.detach();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    } else {
      window.removeEventListener('resize', this.handleWindowResize);
    }
  }

  public setMode(mode: GameMode): void {
    this.mode = mode;
    this.input.setEnabled(mode === 'PLAYING' && !this.inputBlocked);
    if (mode !== 'PLAYING') {
      this.input.clearAll();
    }
  }

  public setInputBlocked(blocked: boolean): void {
    if (this.inputBlocked === blocked) return;
    this.inputBlocked = blocked;
    this.input.setEnabled(this.mode === 'PLAYING' && !this.inputBlocked);
    if (blocked) {
      this.input.clearAll();
    }
  }

  public resetPlayer(): void {
    if (this.world.swing.occupied) {
      dismountSwing(this.world.swing);
    }
    this.world.dog = createInitialDogState();
    this.physics.reset(this.world.spawnX, this.world.spawnY);
    this.animator.reset();
    this.particles.clear();
    this.renderer.resetCamera(
      this.physics.state.x,
      this.physics.state.y,
      this.viewportWidth,
      this.viewportHeight,
      ARENA_CONFIG,
    );
    this.callbacks.onActionChange?.(null);
    this.emitTelemetry(true);
  }

  public whistleDog(): void {
    this.sound.unlock();
    this.sound.playWhistle();
    whistleForDog(this.world.dog);
    this.emitTelemetry(true);
  }

  public toggleSwing(): boolean {
    const swing = this.world.swing;
    if (this.physics.state.isSwimming) return false;

    if (swing.occupied) {
      dismountSwing(swing);
      this.physics.reset(TREE_SWING_META.dismountX, TREE_SWING_META.dismountY);
      this.physics.state.facing = 'down';
      this.animator.clearAction();
      this.sound.unlock();
      this.sound.playStep(0.6);
      this.emitTelemetry(true);
      return false;
    }

    if (swing.playerNear && swing.cooldown <= 0) {
      this.animator.clearAction();
      this.callbacks.onActionChange?.(null);
      mountSwing(swing);
      this.physics.state.vx = 0;
      this.physics.state.vy = 0;
      this.physics.state.vz = 0;
      this.physics.state.z = 0;
      this.physics.state.grounded = true;
      this.physics.state.facing = 'down';
      this.sound.unlock();
      this.sound.playSwingCreak();
      this.emitTelemetry(true);
      return true;
    }
    return false;
  }

  public unlockAudio(): void {
    this.sound.unlock();
  }

  public setCharacter(characterId: CharacterId): void {
    const next = CHARACTER_MAP[characterId];
    if (!next || this.activeCharacterId === characterId) return;
    this.activeCharacterId = characterId;
    this.animator.setCharacter(next);
    this.lastPose = this.animator.update(0, this.physics.state, PLAYER_PHYSICS_CONFIG);
    this.callbacks.onCharacterChange?.(characterId);
    this.emitTelemetry(true);
  }

  public cycleCharacter(): CharacterId {
    const nextId = getNextCharacterId(this.activeCharacterId);
    this.setCharacter(nextId);
    return nextId;
  }

  public triggerAction(actionId: CharacterActionId): CharacterActionId | null {
    // Se estiver no balanço, desce suavemente antes de executar outra ação
    if (this.world.swing.occupied) {
      dismountSwing(this.world.swing);
      this.physics.reset(TREE_SWING_META.dismountX, TREE_SWING_META.dismountY);
    }
    // Nadar (4) só funciona automaticamente dentro do mar fundo
    if (actionId === 'swimming') {
      if (!this.physics.state.isSwimming) {
        return this.animator.getActiveAction();
      }
      return 'swimming';
    }
    // Enquanto estiver nadando no mar fundo, não permite ações de terra firme (dormir, sentar, bater porta etc.)
    if (this.physics.state.isSwimming) {
      return 'swimming';
    }
    this.sound.unlock();
    const next = this.animator.triggerAction(actionId);
    this.lastPose = this.animator.update(0, this.physics.state, PLAYER_PHYSICS_CONFIG);
    this.callbacks.onActionChange?.(next);
    this.emitTelemetry(true);
    return next;
  }

  public clearAction(): void {
    // Não cancela nado manualmente enquanto o personagem ainda está no mar fundo
    if (this.physics.state.isSwimming) {
      return;
    }
    this.animator.clearAction();
    this.lastPose = this.animator.update(0, this.physics.state, PLAYER_PHYSICS_CONFIG);
    this.callbacks.onActionChange?.(null);
    this.emitTelemetry(true);
  }

  public toggleMute(): boolean {
    this.sound.unlock();
    const muted = this.sound.toggleMute();
    this.callbacks.onMuteChange?.(muted);
    return muted;
  }

  private handleWindowResize = (): void => {
    this.updateCanvasSize();
  };

  private updateCanvasSize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;

    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.viewportWidth = Math.max(1, Math.round(rect.width));
    this.viewportHeight = Math.max(1, Math.round(rect.height));

    this.canvas.width = Math.round(this.viewportWidth * dpr);
    this.canvas.height = Math.round(this.viewportHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    this.tick(dt);
    this.rafId = requestAnimationFrame(this.loop);
  };

  private tick(dt: number): void {
    if (this.mode === 'PLAYING') {
      this.worldTime += dt;
      this.smoke.update(dt);
      updateWorldCrabs(this.world, dt);
      updatePigpen(
        this.world.pigpen,
        this.physics.state.x,
        this.physics.state.y,
        PLAYER_PHYSICS_CONFIG.footRadiusX,
        PLAYER_PHYSICS_CONFIG.footRadiusY,
        dt,
        (open) => this.sound.playGateToggle(open),
      );
      updateChickens(this.world.chickens, dt);
      updateTreeSwing(
        this.world.swing,
        this.physics.state.x,
        this.physics.state.y,
        dt,
        () => this.sound.playSwingCreak(),
      );
      updatePetDog(
        this.world.dog,
        this.physics.state.x,
        this.physics.state.y,
        this.physics.state.facing,
        dt,
        (x, y, rx, ry) => isWorldBlocked(this.world, x, y, rx, ry),
        (x, y) => getWaterDepthAt(this.world, x, y),
        () => this.sound.playDogBark(),
      );

      const snapshot = this.input.consumeSnapshot();

      // Se estiver no balanço: mover ou pular desce suavemente para a grama
      if (this.world.swing.occupied) {
        const moveMag = Math.hypot(snapshot.moveX, snapshot.moveY);
        if (moveMag > 0.25 || snapshot.jumpJustPressed) {
          dismountSwing(this.world.swing);
          this.physics.reset(TREE_SWING_META.dismountX, TREE_SWING_META.dismountY);
          this.physics.state.facing = 'down';
          this.emitTelemetry(true);
        } else {
          // Mantém o personagem posicionado suavemente no balanço
          this.physics.state.x = TREE_SWING_META.dismountX;
          this.physics.state.y = TREE_SWING_META.dismountY - 26;
          this.physics.state.vx = 0;
          this.physics.state.vy = 0;
          this.physics.state.z = 0;
          this.physics.state.grounded = true;

          this.particles.update(dt);
          const pose = this.animator.update(dt, this.physics.state, PLAYER_PHYSICS_CONFIG);
          this.lastPose = pose;
          this.renderer.updateCamera(
            dt,
            this.physics.state,
            this.viewportWidth,
            this.viewportHeight,
            ARENA_CONFIG,
          );
          this.renderer.render(
            this.ctx,
            this.viewportWidth,
            this.viewportHeight,
            ARENA_CONFIG,
            this.physics.state,
            pose,
            this.sprites,
            this.particles,
            this.world,
            this.smoke,
            this.worldTime,
            this.activeCharacterId,
          );
          this.telemetryTimer += dt;
          if (this.telemetryTimer >= 0.065) {
            this.telemetryTimer = 0;
            this.emitTelemetry(false);
          }
          return;
        }
      }

      const prevDepth = this.physics.state.waterDepth;
      const prevSwimming = this.physics.state.isSwimming;
      const speedMultiplier = prevSwimming
        ? 0.78
        : prevDepth > 0.02
          ? 1 - prevDepth * 0.36
          : 1;
      const disableJump = prevSwimming || prevDepth > 0.5;

      const player = this.physics.update(
        dt,
        snapshot,
        {
          onJump: () => {
            this.sound.playJump();
            this.particles.emitJump(this.physics.state.x, this.physics.state.y);
          },
          onLand: (impactSpeed) => {
            if (impactSpeed > 120) {
              if (this.physics.state.waterDepth > 0.06) {
                this.sound.playSplash(Math.min(0.85, impactSpeed / 420));
                this.particles.emitWaterSplash(
                  this.physics.state.x,
                  this.physics.state.y,
                  Math.min(0.9, impactSpeed / 420),
                );
              } else {
                this.sound.playLand(impactSpeed);
                this.particles.emitLand(this.physics.state.x, this.physics.state.y, impactSpeed);
              }
            }
          },
          onStep: (speedRatio) => {
            const speed = Math.hypot(this.physics.state.vx, this.physics.state.vy) || 1;
            const dirX = this.physics.state.vx / speed;
            const dirY = this.physics.state.vy / speed;
            if (this.physics.state.waterDepth > 0.08 || this.physics.state.isSwimming) {
              this.sound.playWaterStep(speedRatio, this.physics.state.isSwimming);
              this.particles.emitWaterWake(
                this.physics.state.x,
                this.physics.state.y,
                dirX,
                dirY,
                this.physics.state.isSwimming,
              );
            } else {
              this.sound.playStep(speedRatio);
              this.particles.emitStep(this.physics.state.x, this.physics.state.y, dirX, dirY);
            }
          },
        },
        (x, y, rx, ry) => isWorldBlocked(this.world, x, y, rx, ry),
        { speedMultiplier, disableJump },
      );

      // Profundidade progressiva do mar e ativação automática da animação de nadar
      const targetDepth = getWaterDepthAt(this.world, player.x, player.y);
      const blendRate = targetDepth > player.waterDepth ? 9 : 11;
      player.waterDepth += (targetDepth - player.waterDepth) * Math.min(1, dt * blendRate);
      if (Math.abs(targetDepth - player.waterDepth) < 0.004) {
        player.waterDepth = targetDepth;
      }

      if (!player.isSwimming && player.waterDepth >= 0.94 && targetDepth >= SWIM_ENTER_DEPTH && player.grounded) {
        player.isSwimming = true;
        this.animator.setForcedAction('swimming');
        this.sound.playSplash(0.85);
        this.particles.emitWaterSplash(player.x, player.y, 0.95);
        this.callbacks.onActionChange?.('swimming');
        this.emitTelemetry(true);
      } else if (player.isSwimming && targetDepth < SWIM_EXIT_DEPTH) {
        player.isSwimming = false;
        if (this.animator.clearActionIf('swimming')) {
          this.callbacks.onActionChange?.(null);
        }
        this.emitTelemetry(true);
      }

      this.particles.update(dt);
      const pose = this.animator.update(dt, player, PLAYER_PHYSICS_CONFIG, {
        onKnock: (knockIndex) => {
          this.sound.playDoorKnock(knockIndex);
        },
        onActionEnd: () => {
          this.callbacks.onActionChange?.(null);
        },
      });
      this.lastPose = pose;
      this.renderer.updateCamera(
        dt,
        player,
        this.viewportWidth,
        this.viewportHeight,
        ARENA_CONFIG,
      );
      this.renderer.render(
        this.ctx,
        this.viewportWidth,
        this.viewportHeight,
        ARENA_CONFIG,
        player,
        pose,
        this.sprites,
        this.particles,
        this.world,
        this.smoke,
        this.worldTime,
        this.activeCharacterId,
      );

      this.telemetryTimer += dt;
      if (this.telemetryTimer >= 0.065) {
        this.telemetryTimer = 0;
        this.emitTelemetry(false);
      }
    } else if (this.mode === 'TITLE_MENU') {
      this.worldTime += dt;
      this.smoke.update(dt);
      updateWorldCrabs(this.world, dt);
      updatePigpen(
        this.world.pigpen,
        this.physics.state.x,
        this.physics.state.y,
        PLAYER_PHYSICS_CONFIG.footRadiusX,
        PLAYER_PHYSICS_CONFIG.footRadiusY,
        dt,
      );
      updateChickens(this.world.chickens, dt);
      updateTreeSwing(this.world.swing, this.physics.state.x, this.physics.state.y, dt);
      updatePetDog(
        this.world.dog,
        this.physics.state.x,
        this.physics.state.y,
        this.physics.state.facing,
        dt,
      );

      const idlePose = this.animator.update(dt, this.physics.state, PLAYER_PHYSICS_CONFIG);
      this.lastPose = idlePose;
      this.renderer.updateCamera(
        dt,
        this.physics.state,
        this.viewportWidth,
        this.viewportHeight,
        ARENA_CONFIG,
      );
      this.renderer.render(
        this.ctx,
        this.viewportWidth,
        this.viewportHeight,
        ARENA_CONFIG,
        this.physics.state,
        idlePose,
        this.sprites,
        this.particles,
        this.world,
        this.smoke,
        this.worldTime,
        this.activeCharacterId,
      );
    } else {
      const frozenPose =
        this.lastPose ?? this.animator.update(0, this.physics.state, PLAYER_PHYSICS_CONFIG);
      this.lastPose = frozenPose;
      this.renderer.render(
        this.ctx,
        this.viewportWidth,
        this.viewportHeight,
        ARENA_CONFIG,
        this.physics.state,
        frozenPose,
        this.sprites,
        this.particles,
        this.world,
        this.smoke,
        this.worldTime,
        this.activeCharacterId,
      );
    }
  }

  private emitTelemetry(force: boolean): void {
    if (!this.callbacks.onTelemetry) return;
    const p = this.physics.state;
    const animState = this.animator.getState();
    const activeAction = this.animator.getActiveAction();
    const xMeters = Math.round((p.x / ARENA_CONFIG.tileSize) * 10) / 10;
    const yMeters = Math.round((p.y / ARENA_CONFIG.tileSize) * 10) / 10;
    const zMeters = Math.round((p.z / 80) * 10) / 10;
    const speed = Math.round(Math.hypot(p.vx, p.vy));

    const depthPct = Math.round(p.waterDepth * 100);
    const swingState = getSwingInteractionState(this.world.swing);
    const dogState = getDogTelemetryState(this.world.dog);
    const key = `${xMeters}|${yMeters}|${zMeters}|${speed}|${p.grounded}|${p.facing}|${animState}|${activeAction ?? ''}|${depthPct}|${p.isSwimming}|${swingState}|${dogState}`;
    if (!force && key === this.lastTelemetryKey) return;
    this.lastTelemetryKey = key;

    this.callbacks.onTelemetry({
      xMeters,
      yMeters,
      zMeters,
      speed,
      grounded: p.grounded,
      facing: p.facing,
      animState,
      activeAction,
      waterDepth: p.waterDepth,
      isSwimming: p.isSwimming,
      swingState,
      dogState,
    });
  }
}
