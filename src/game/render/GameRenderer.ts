import type { RenderPose } from '../animation/MarcosAnimator';
import type { SpriteLoader } from '../animation/SpriteLoader';
import { ARENA_PALETTE } from '../config';
import type { ArenaConfig, CharacterId, PlayerState } from '../types';
import type { ChimneySmoke } from '../world/ChimneySmoke';
import {
  CHICKEN_COOP_META,
  getChickenFrame,
  type ChickenNpc,
} from '../world/chickenCoop';
import { DOG_META, getDogFrame, type PetDogState } from '../world/petDog';
import {
  PIGPEN_META,
  getCowFrame,
  getPigFrame,
  type CowNpc,
  type PigNpc,
} from '../world/pigpen';
import {
  SWING_REST_Y,
  TREE_SWING_META,
  computeSwingGeometry,
  type TreeSwingState,
} from '../world/treeSwing';
import { HOUSE_MARCOS_META, WORLD_TILE_COUNT, tileSrc } from '../world/worldAssets';
import type { GeneratedWorld, WorldCrab, WorldProp } from '../world/worldMap';
import type { ParticlePool } from './ParticlePool';

const SWING_SEATED_SPRITE: Record<
  CharacterId,
  {
    src: string;
    width: number;
    height: number;
    scale: number;
    seatOffsetY: number;
    seatScaleX: number;
    /** Deslocamento horizontal/vertical dos punhos fechados em px do sprite original */
    fistHalfSpan: number;
    fistYFromTop: number;
  }
> = {
  marcos: {
    src: '/assets/aistudio/marcos_swing_sit.png',
    width: 73,
    height: 120,
    scale: 0.93,
    seatOffsetY: 30,
    seatScaleX: 1.18,
    fistHalfSpan: 30,
    fistYFromTop: 50,
  },
  clara: {
    src: '/assets/aistudio/clara/swing_sit.png',
    width: 77,
    height: 114,
    scale: 0.97,
    seatOffsetY: 28,
    seatScaleX: 1.24,
    fistHalfSpan: 32,
    fistYFromTop: 46,
  },
};

interface DrawableItem {
  sortY: number;
  draw: () => void;
}

/**
 * Renderizador 2.5D top-down (visão 3/4 estilo Harvest Moon / Zelda).
 * Renderiza o mundo completo com culling de viewport (60fps no celular):
 * - Chão com grama contínua, horta arável, praia leste e oceano.
 * - Ondas animadas no oceano, arrebentação animada na praia e brilhos na água.
 * - Píer de madeira sobre as ondas, conchas, flores, tocos e rochas costeiras.
 * - Y-sorting real entre personagem (Marcos/Clara), Casa de Marcos, cercado, galinheiro, animais e caranguejos.
 * - Fumaça animada subindo da chaminé da casa de Marcos.
 */
export class GameRenderer {
  private cameraX = 0;
  private cameraY = 0;
  private initializedCamera = false;

  public resetCamera(
    playerX: number,
    playerY: number,
    viewportWidth: number,
    viewportHeight: number,
    arena: ArenaConfig,
  ): void {
    const clamped = this.clampCamera(playerX, playerY, viewportWidth, viewportHeight, arena);
    this.cameraX = clamped.x;
    this.cameraY = clamped.y;
    this.initializedCamera = true;
  }

  public updateCamera(
    dt: number,
    player: PlayerState,
    viewportWidth: number,
    viewportHeight: number,
    arena: ArenaConfig,
  ): void {
    const facingRight =
      player.facing === 'right' ||
      player.facing === 'down_right' ||
      player.facing === 'up_right';
    const facingLeft =
      player.facing === 'left' ||
      player.facing === 'down_left' ||
      player.facing === 'up_left';
    const facingDown =
      player.facing === 'down' ||
      player.facing === 'down_right' ||
      player.facing === 'down_left';
    const facingUp =
      player.facing === 'up' ||
      player.facing === 'up_right' ||
      player.facing === 'up_left';
    const lookX = facingRight ? 26 : facingLeft ? -26 : 0;
    const lookY = facingDown ? 18 : facingUp ? -18 : 0;

    const target = this.clampCamera(
      player.x + lookX,
      player.y + lookY,
      viewportWidth,
      viewportHeight,
      arena,
    );

    if (!this.initializedCamera) {
      this.cameraX = target.x;
      this.cameraY = target.y;
      this.initializedCamera = true;
    } else {
      const followRate = 1 - Math.exp(-7.5 * dt);
      this.cameraX += (target.x - this.cameraX) * followRate;
      this.cameraY += (target.y - this.cameraY) * followRate;
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    viewportWidth: number,
    viewportHeight: number,
    arena: ArenaConfig,
    player: PlayerState,
    pose: RenderPose,
    sprites: SpriteLoader,
    particles: ParticlePool,
    world: GeneratedWorld,
    smoke: ChimneySmoke,
    worldTime: number,
    activeCharacterId: CharacterId,
  ): void {
    const screenCenterX = viewportWidth * 0.5;
    const screenCenterY = viewportHeight * 0.48;
    const camX = Math.round(this.cameraX);
    const camY = Math.round(this.cameraY);

    // 1. Fundo oceânico/costeiro natural fora dos limites do mapa
    const bgGrad = ctx.createLinearGradient(0, 0, viewportWidth, 0);
    bgGrad.addColorStop(0, '#275E7A');
    bgGrad.addColorStop(0.55, '#2E7293');
    bgGrad.addColorStop(1, '#347EA0');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);

    const originLeft = Math.round(screenCenterX - arena.width * 0.5 - camX);
    const originTop = Math.round(screenCenterY - arena.height * 0.5 - camY);
    const ts = world.tileSize;
    const cols = world.cols;
    const rows = world.rows;

    // 2. Borda natural elevada (falésia/bevel) nos lados oeste, norte e sul
    this.drawIslandBorder(ctx, originLeft, originTop, arena, viewportWidth, viewportHeight);

    ctx.imageSmoothingEnabled = false;

    // Faixa visível de tiles (culling estrito por viewport)
    const cStart = Math.max(0, Math.floor((0 - originLeft) / ts) - 1);
    const cEnd = Math.min(cols, Math.ceil((viewportWidth - originLeft) / ts) + 1);
    const rStart = Math.max(0, Math.floor((0 - originTop) / ts) - 1);
    const rEnd = Math.min(rows, Math.ceil((viewportHeight - originTop) / ts) + 1);

    // 3. Camada base opaca + transições (caminhos, horta, transição grama->areia)
    for (let r = rStart; r < rEnd; r += 1) {
      const ty = originTop + r * ts;
      const rowOffset = r * cols;
      for (let c = cStart; c < cEnd; c += 1) {
        const idx = rowOffset + c;
        const tx = originLeft + c * ts;

        const baseImg = sprites.getImage(world.baseTiles[idx]);
        if (baseImg) {
          ctx.drawImage(baseImg, tx, ty, ts, ts);
        } else {
          ctx.fillStyle = c >= 46 ? '#D9BA7C' : '#6F9F4A';
          ctx.fillRect(tx, ty, ts, ts);
        }

        const ov = world.overlays[idx];
        if (ov) {
          const ovImg = sprites.getImage(ov.src);
          if (ovImg) {
            if (ov.alpha !== undefined && ov.alpha < 1) {
              ctx.save();
              ctx.globalAlpha = ov.alpha;
              ctx.drawImage(ovImg, tx, ty, ts, ts);
              ctx.restore();
            } else {
              ctx.drawImage(ovImg, tx, ty, ts, ts);
            }
          }
        }
      }
    }

    // 4. Ondas animadas no oceano aberto (leste)
    this.drawAnimatedOceanWaves(
      ctx,
      world,
      sprites,
      originLeft,
      originTop,
      cStart,
      cEnd,
      rStart,
      rEnd,
      ts,
      worldTime,
    );

    // 5. Arrebentação animada na praia (leste) + brilho sutil da maré
    this.drawAnimatedShoreWaves(
      ctx,
      world,
      sprites,
      originLeft,
      originTop,
      cStart,
      cEnd,
      rStart,
      rEnd,
      ts,
      worldTime,
    );

    // 7. Props de chão (incluindo o píer de madeira sobre as ondas, flores, conchas e pedras)
    for (let i = 0; i < world.props.length; i += 1) {
      const prop = world.props[i];
      if (prop.layer !== 'ground') continue;
      this.drawPropIfVisible(ctx, prop, sprites, screenCenterX, screenCenterY, camX, camY, viewportWidth, viewportHeight);
    }

    // 7b. Chão e laterais do cercado dos porquinhos (sob personagens e porquinhos)
    const penSx = Math.round(screenCenterX + PIGPEN_META.left - camX);
    const penTopSy = Math.round(screenCenterY + PIGPEN_META.top - camY);
    const penFloorVisible =
      penSx + PIGPEN_META.width >= -40 &&
      penSx <= viewportWidth + 40 &&
      penTopSy + PIGPEN_META.height >= -40 &&
      penTopSy <= viewportHeight + 40;
    if (penFloorVisible) {
      const floorSrc = world.pigpen.gateOpen
        ? PIGPEN_META.srcs.floorOpen
        : PIGPEN_META.srcs.floorClosed;
      const floorImg = sprites.getImage(floorSrc);
      if (floorImg) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          floorImg,
          penSx,
          penTopSy + PIGPEN_META.northFenceBottomOffset,
          PIGPEN_META.width,
          PIGPEN_META.height - PIGPEN_META.northFenceBottomOffset,
        );
      }
    }

    // 8. Poeira de passos / pulo / pouso e sombra de contato (ou ondas na água)
    particles.render(ctx, screenCenterX, screenCenterY, camX, camY);
    if (!world.swing.occupied) {
      this.drawContactShadow(ctx, screenCenterX, screenCenterY, camX, camY, player, worldTime);
    }

    // 9. Camada intermediária com Y-sorting real (Casa de Marcos, balanço, personagem, cercas, rochas, caranguejos)
    const drawList: DrawableItem[] = [];

    // Personagem ativo (Marcos ou Clara) — ocultado enquanto estiver sentado no balanço
    if (!world.swing.occupied) {
      drawList.push({
        sortY: player.y,
        draw: () =>
          this.drawCharacter(ctx, screenCenterX, screenCenterY, camX, camY, player, pose, sprites, worldTime),
      });
    }

    // Casa de Marcos centralizada
    const houseDrawW = Math.round(HOUSE_MARCOS_META.width * HOUSE_MARCOS_META.scale);
    const houseDrawH = Math.round(HOUSE_MARCOS_META.height * HOUSE_MARCOS_META.scale);
    const houseSx = Math.round(screenCenterX + HOUSE_MARCOS_META.worldX - camX - houseDrawW * 0.5);
    const houseSy = Math.round(screenCenterY + HOUSE_MARCOS_META.worldBaseY - camY - houseDrawH);
    if (
      houseSx + houseDrawW >= -40 &&
      houseSx <= viewportWidth + 40 &&
      houseSy + houseDrawH >= -40 &&
      houseSy <= viewportHeight + 40
    ) {
      drawList.push({
        sortY: HOUSE_MARCOS_META.sortY,
        draw: () => {
          const houseImg = sprites.getImage(HOUSE_MARCOS_META.src);
          if (houseImg) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(houseImg, houseSx, houseSy, houseDrawW, houseDrawH);
          }
        },
      });

      // Balanço animado da árvore ao lado direito da casa (somente o balanço se move; casa intacta!)
      drawList.push({
        sortY: TREE_SWING_META.sortY,
        draw: () =>
          this.drawTreeSwing(
            ctx,
            screenCenterX,
            screenCenterY,
            camX,
            camY,
            world.swing,
            activeCharacterId,
            sprites,
            worldTime,
          ),
      });
    }

    // Galinheiro de madeira no lado esquerdo (Y-sort estilo casa principal: dá para passar por trás do telhado!)
    const coopDrawW = CHICKEN_COOP_META.drawWidth;
    const coopDrawH = CHICKEN_COOP_META.drawHeight;
    const coopSx = Math.round(screenCenterX + CHICKEN_COOP_META.worldX - camX - coopDrawW * 0.5);
    const coopSy = Math.round(screenCenterY + CHICKEN_COOP_META.worldBaseY - camY - coopDrawH);
    if (
      coopSx + coopDrawW >= -40 &&
      coopSx <= viewportWidth + 40 &&
      coopSy + coopDrawH >= -40 &&
      coopSy <= viewportHeight + 40
    ) {
      drawList.push({
        sortY: CHICKEN_COOP_META.sortY,
        draw: () => {
          const coopImg = sprites.getImage(CHICKEN_COOP_META.src);
          if (coopImg) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(coopImg, coopSx, coopSy, coopDrawW, coopDrawH);
          }
        },
      });
    }

    // Props sólidos (cercas, tocos, rochas, troncos)
    for (let i = 0; i < world.props.length; i += 1) {
      const prop = world.props[i];
      if (prop.layer !== 'solid') continue;
      const sx = Math.round(screenCenterX + prop.x - camX - prop.width * 0.5);
      const sy = Math.round(screenCenterY + prop.y - camY - prop.height);
      if (
        sx + prop.width < -24 ||
        sx > viewportWidth + 24 ||
        sy + prop.height < -24 ||
        sy > viewportHeight + 24
      ) {
        continue;
      }
      drawList.push({
        sortY: prop.y,
        draw: () => {
          const img = sprites.getImage(prop.src);
          if (img) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, sx, sy, prop.width, prop.height);
          }
        },
      });
    }

    // Caranguejos animados passeando na praia
    for (let i = 0; i < world.crabs.length; i += 1) {
      const crab = world.crabs[i];
      const cx = Math.round(screenCenterX + crab.x - camX);
      const cy = Math.round(screenCenterY + crab.y - camY);
      if (cx < -48 || cx > viewportWidth + 48 || cy < -48 || cy > viewportHeight + 48) {
        continue;
      }
      drawList.push({
        sortY: crab.y,
        draw: () => this.drawCrab(ctx, crab, cx, cy, sprites),
      });
    }

    // Cerca norte e cerca frontal (com porteira aberta/fechada) no Y-sort real
    if (penFloorVisible) {
      drawList.push({
        sortY: PIGPEN_META.top + PIGPEN_META.northFenceBottomOffset - 2,
        draw: () => {
          const northImg = sprites.getImage(PIGPEN_META.srcs.north);
          if (northImg) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              northImg,
              penSx,
              penTopSy,
              PIGPEN_META.width,
              PIGPEN_META.northFenceBottomOffset,
            );
          }
        },
      });
      drawList.push({
        sortY: PIGPEN_META.bottom - 6,
        draw: () => {
          const frontSrc = world.pigpen.gateOpen
            ? PIGPEN_META.srcs.frontOpen
            : PIGPEN_META.srcs.frontClosed;
          const frontImg = sprites.getImage(frontSrc);
          if (frontImg) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              frontImg,
              penSx,
              penTopSy + PIGPEN_META.frontFenceTopOffset,
              PIGPEN_META.width,
              PIGPEN_META.frontFenceHeight,
            );
          }
        },
      });

      // Porquinhos NPC dentro do cercado
      for (let i = 0; i < world.pigpen.pigs.length; i += 1) {
        const pig = world.pigpen.pigs[i];
        const px = Math.round(screenCenterX + pig.x - camX);
        const py = Math.round(screenCenterY + pig.y - camY);
        drawList.push({
          sortY: pig.y,
          draw: () => this.drawPig(ctx, pig, px, py, sprites),
        });
      }

      // Vaquinha calma dentro do cercado junto com os porquinhos
      const cow = world.pigpen.cow;
      const cowSx = Math.round(screenCenterX + cow.x - camX);
      const cowSy = Math.round(screenCenterY + cow.y - camY);
      drawList.push({
        sortY: cow.y,
        draw: () => this.drawCow(ctx, cow, cowSx, cowSy, sprites),
      });
    }

    // Galinhas e pintinhos perto do galinheiro
    for (let i = 0; i < world.chickens.length; i += 1) {
      const chicken = world.chickens[i];
      const cx = Math.round(screenCenterX + chicken.x - camX);
      const cy = Math.round(screenCenterY + chicken.y - camY);
      if (cx < -72 || cx > viewportWidth + 72 || cy < -72 || cy > viewportHeight + 72) {
        continue;
      }
      drawList.push({
        sortY: chicken.y,
        draw: () => this.drawChicken(ctx, chicken, cx, cy, sprites),
      });
    }

    // Cachorrinho companheiro (começa dormindo na casinha ao lado da casa principal)
    const dog = world.dog;
    const dogSx = Math.round(screenCenterX + dog.x - camX);
    const dogSy = Math.round(screenCenterY + dog.y - camY);
    if (dogSx >= -80 && dogSx <= viewportWidth + 80 && dogSy >= -80 && dogSy <= viewportHeight + 80) {
      drawList.push({
        sortY: dog.behavior === 'sleeping_home' ? HOUSE_MARCOS_META.sortY + 26 : dog.y,
        draw: () => this.drawDog(ctx, dog, dogSx, dogSy, sprites, worldTime),
      });
    }

    drawList.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < drawList.length; i += 1) {
      drawList[i].draw();
    }

    // Notinha musical flutuando sobre Marcos/Clara ao assoviar para o cachorrinho
    if (dog.whistleNoteTimer > 0) {
      const progress = 1 - dog.whistleNoteTimer / 1.35;
      const nx = Math.round(screenCenterX + player.x - camX + 18);
      const ny = Math.round(screenCenterY + player.y - camY - 106 - progress * 24);
      const alpha = dog.whistleNoteTimer < 0.35 ? dog.whistleNoteTimer / 0.35 : 1;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♪', nx + 1, ny + 1);
      ctx.fillStyle = '#FDE047';
      ctx.fillText('♪', nx, ny);
      ctx.restore();
    }

    // 10. Fumaça animada subindo da chaminé da casa de Marcos
    smoke.render(ctx, screenCenterX, screenCenterY, camX, camY);
  }

  private drawDog(
    ctx: CanvasRenderingContext2D,
    dog: PetDogState,
    screenX: number,
    screenY: number,
    sprites: SpriteLoader,
    worldTime: number,
  ): void {
    const isSleeping = dog.behavior === 'sleeping_home';
    const isMoving = dog.behavior === 'follow' || dog.behavior === 'returning_home';
    const isVerticalWalk = isMoving && (dog.facing === 'up' || dog.facing === 'down');

    // Sombra discreta sob o cachorrinho
    ctx.fillStyle = isSleeping ? 'rgba(20, 14, 8, 0.35)' : 'rgba(42, 32, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(
      screenX,
      screenY + 2,
      isSleeping ? 21 : isVerticalWalk ? 16 : isMoving ? 22 : 18,
      isSleeping ? 5 : 6,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    const frame = getDogFrame(dog);
    const img = sprites.getImage(frame.src);
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    // Escala ÚNICA em todas as animações para manter a proporção exata do cachorrinho
    const s = DOG_META.scale;
    const drawW = Math.round(img.naturalWidth * s);
    const drawH = Math.round(img.naturalHeight * s);

    const breathe = isSleeping ? 1 + Math.sin(worldTime * 2.2) * 0.035 : 1;
    // Sem bob artificial durante o movimento: os próprios frames já trazem o balanço natural
    const bob = dog.behavior === 'waking_bark' ? Math.abs(Math.sin(dog.animTime * 10)) * -3.5 : 0;

    ctx.save();
    ctx.translate(screenX, Math.round(screenY + bob));
    if (isSleeping) {
      ctx.scale(1, breathe);
    } else if (frame.flipX) {
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(-drawW * 0.5), Math.round(-drawH + 4), drawW, drawH);
    ctx.restore();

    // "Zzz" claro e legível subindo da portinha escura da casinha enquanto dorme
    if (isSleeping) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 3; i += 1) {
        const phase = (worldTime * 0.55 + i * 0.33) % 1;
        const zx = Math.round(screenX + 4 + Math.sin(phase * Math.PI * 2) * 3 + phase * 10);
        const zy = Math.round(screenY - 22 - phase * 24);
        const alpha = phase < 0.2 ? phase / 0.2 : phase > 0.78 ? (1 - phase) / 0.22 : 1;
        ctx.globalAlpha = Math.max(0, alpha * 0.92);
        ctx.font = `bold ${9 + Math.round(phase * 4)}px monospace`;
        ctx.fillStyle = '#1E1610';
        ctx.fillText('z', zx + 1, zy + 1);
        ctx.fillStyle = '#FFF7D6';
        ctx.fillText('z', zx, zy);
      }
      ctx.restore();
    }
  }

  private drawRope(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): void {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;

    const angle = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    // Contorno escuro fiel ao pixel art original
    ctx.fillStyle = '#2E2216';
    ctx.fillRect(0, -3, len, 6);

    // Corpo marrom médio da corda
    ctx.fillStyle = '#6E5239';
    ctx.fillRect(0, -2, len, 4);

    // Lado iluminado sutil
    ctx.fillStyle = '#94724B';
    ctx.fillRect(0, -2, len, 2);

    // Trançado em segmentos diagonais fiéis ao sprite original
    ctx.fillStyle = '#B0935F';
    for (let t = 2; t < len - 3; t += 6) {
      ctx.fillRect(t, -1, 3, 2);
    }
    ctx.fillStyle = '#4A3523';
    for (let t = 5; t < len - 2; t += 6) {
      ctx.fillRect(t, 0, 2, 2);
    }

    ctx.restore();
  }

  private drawTreeSwing(
    ctx: CanvasRenderingContext2D,
    screenCenterX: number,
    screenCenterY: number,
    camX: number,
    camY: number,
    swing: TreeSwingState,
    activeCharacterId: CharacterId,
    sprites: SpriteLoader,
    worldTime: number,
  ): void {
    const geom = computeSwingGeometry(swing);

    const backPivotSx = screenCenterX + TREE_SWING_META.backPivotX - camX;
    const backPivotSy = screenCenterY + TREE_SWING_META.backPivotY - camY;
    const frontPivotSx = screenCenterX + TREE_SWING_META.frontPivotX - camX;
    const frontPivotSy = screenCenterY + TREE_SWING_META.frontPivotY - camY;

    const backStubSx = screenCenterX + geom.backStubWorld.x - camX;
    const backStubSy = screenCenterY + geom.backStubWorld.y - camY;
    const frontStubSx = screenCenterX + geom.frontStubWorld.x - camX;
    const frontStubSy = screenCenterY + geom.frontStubWorld.y - camY;

    const seatTopSx = screenCenterX + geom.seatTopCenterX - camX;
    const seatTopSy = screenCenterY + geom.seatTopCenterY - camY;

    // 1. Sombra suave na grama acompanhando o movimento lateral e altura do balanço
    const liftNorm = Math.min(1, geom.heightLift / 16);
    const shadowSx = screenCenterX + geom.sitWorld.x - camX;
    const shadowSy = screenCenterY + SWING_REST_Y + 28 - camY;
    const shadowAlpha = (swing.occupied ? 0.3 : 0.16) * (1 - liftNorm * 0.45);
    ctx.fillStyle = `rgba(38, 48, 22, ${shadowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(
      shadowSx,
      shadowSy,
      (swing.occupied ? 35 : 24) * (1 - liftNorm * 0.18),
      (swing.occupied ? 9.5 : 6.5) * (1 - liftNorm * 0.18),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    const seated = SWING_SEATED_SPRITE[activeCharacterId];
    const seatScaleX = swing.occupied ? seated.seatScaleX : 1;
    const seatDrawW = Math.round(TREE_SWING_META.seatWidth * seatScaleX);
    const seatDrawH = TREE_SWING_META.seatHeight;

    // Converte pontos locais (em relação ao topo central do assento já inclinado) para tela
    const cosT = Math.cos(geom.seatTilt);
    const sinT = Math.sin(geom.seatTilt);
    const toScreenFromSeat = (lx: number, ly: number) => ({
      x: seatTopSx + lx * cosT - ly * sinT,
      y: seatTopSy + lx * sinT + ly * cosT,
    });

    const scaledBackStubLocalX = (TREE_SWING_META.seatBackStubX - geom.localTopMidX) * seatScaleX;
    const scaledFrontStubLocalX = (TREE_SWING_META.seatFrontStubX - geom.localTopMidX) * seatScaleX;
    const scaledBackStubSx = toScreenFromSeat(scaledBackStubLocalX, 0);
    const scaledFrontStubSx = toScreenFromSeat(scaledFrontStubLocalX, 0);

    // Posição local do personagem e exato centro das duas mãos segurando as cordas
    const drawW = Math.round(seated.width * seated.scale);
    const drawH = Math.round(seated.height * seated.scale);
    const localCharX = Math.round(TREE_SWING_META.seatSitLocalX - geom.localTopMidX - drawW * 0.5);
    const localCharY = Math.round(
      TREE_SWING_META.seatSitLocalY + seated.seatOffsetY - geom.localTopMidY - drawH + 2,
    );

    if (swing.occupied) {
      // 2. Cordas ligando os nós do galho -> exato centro dos punhos -> pontas da tábua
      const localCharCenterX = localCharX + drawW * 0.5;
      const localFistY = localCharY + seated.fistYFromTop * seated.scale;
      const localLeftFistX = localCharCenterX - seated.fistHalfSpan * seated.scale;
      const localRightFistX = localCharCenterX + seated.fistHalfSpan * seated.scale;

      const leftFist = toScreenFromSeat(localLeftFistX, localFistY);
      const rightFist = toScreenFromSeat(localRightFistX, localFistY);

      this.drawRope(ctx, backPivotSx, backPivotSy, leftFist.x, leftFist.y);
      this.drawRope(ctx, leftFist.x, leftFist.y, scaledBackStubSx.x, scaledBackStubSx.y);
      this.drawRope(ctx, frontPivotSx, frontPivotSy, rightFist.x, rightFist.y);
      this.drawRope(ctx, rightFist.x, rightFist.y, scaledFrontStubSx.x, scaledFrontStubSx.y);
    } else {
      // Corda traseira (atrás da tábua quando vazio)
      this.drawRope(ctx, backPivotSx, backPivotSy, backStubSx, backStubSy);
    }

    // 3. Tábua original do balanço com cordas em V extraídas de house_marcos.png
    const seatImg = sprites.getImage(TREE_SWING_META.seatSrc);
    if (seatImg) {
      ctx.save();
      ctx.translate(seatTopSx, seatTopSy);
      ctx.rotate(geom.seatTilt);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        seatImg,
        Math.round(-geom.localTopMidX * seatScaleX),
        Math.round(-geom.localTopMidY),
        seatDrawW,
        seatDrawH,
      );
      ctx.restore();
    }

    // 4. Marcos ou Clara sentado(a) em proporção real, sorrindo e segurando firmemente as cordas
    if (swing.occupied) {
      const charImg = sprites.getImage(seated.src);
      if (charImg) {
        ctx.save();
        ctx.translate(seatTopSx, seatTopSy);
        ctx.rotate(geom.seatTilt);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(charImg, localCharX, localCharY, drawW, drawH);
        ctx.restore();
      }
    } else {
      // 5. Quando vazio, corda frontal fica sobre a borda próxima para profundidade 3D
      this.drawRope(ctx, frontPivotSx, frontPivotSy, frontStubSx, frontStubSy);
    }

    // 6. Indicador discreto [B] quando o jogador se aproxima do balanço vazio
    if (swing.playerNear && !swing.occupied) {
      const bob = Math.sin(worldTime * 4.5) * 3;
      const bx = Math.round(seatTopSx);
      const by = Math.round(seatTopSy - 26 + bob);

      ctx.save();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx - 13, by - 13, 26, 24, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('B', bx, by - 1);
      ctx.restore();
    }
  }

  private drawIslandBorder(
    ctx: CanvasRenderingContext2D,
    originLeft: number,
    originTop: number,
    arena: ArenaConfig,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    const w = arena.width;
    const h = arena.height;
    const bevel = arena.frontBevelHeight;

    // Sombra suave da ilha na borda sul/oeste
    ctx.fillStyle = 'rgba(12, 34, 48, 0.34)';
    ctx.fillRect(originLeft - 14, originTop + h + bevel - 6, w + 14, 18);

    // Penhasco frontal ao sul (exceto trecho extremo leste do mar)
    const cliffW = Math.max(0, w - 640);
    const sideGrad = ctx.createLinearGradient(0, originTop + h - 4, 0, originTop + h + bevel);
    sideGrad.addColorStop(0, '#78573B');
    sideGrad.addColorStop(0.55, '#5E422C');
    sideGrad.addColorStop(1, '#3E2A1D');
    ctx.fillStyle = sideGrad;
    ctx.fillRect(originLeft - 8, originTop + h - 2, cliffW + 8, bevel + 2);

    // Borda de terra/grama contornando oeste e norte quando visível
    if (originLeft > -24 && originLeft < viewportWidth + 24) {
      ctx.fillStyle = '#4B6E34';
      ctx.fillRect(originLeft - 8, originTop - 8, 10, h + 10);
      ctx.fillStyle = '#5E422C';
      ctx.fillRect(originLeft - 14, originTop - 2, 6, h + bevel);
    }
    if (originTop > -24 && originTop < viewportHeight + 24) {
      ctx.fillStyle = '#4B6E34';
      ctx.fillRect(originLeft - 8, originTop - 8, cliffW + 8, 10);
    }

    // Extensão suave da água no leste para além do limite direito do mapa
    const eastEdge = originLeft + w;
    if (eastEdge < viewportWidth) {
      ctx.fillStyle = '#337C9C';
      ctx.fillRect(eastEdge, originTop, viewportWidth - eastEdge, h);
    }
  }

  private drawAnimatedOceanWaves(
    ctx: CanvasRenderingContext2D,
    world: GeneratedWorld,
    sprites: SpriteLoader,
    originLeft: number,
    originTop: number,
    cStart: number,
    cEnd: number,
    rStart: number,
    rEnd: number,
    ts: number,
    worldTime: number,
  ): void {
    const waveFrames = WORLD_TILE_COUNT.seaWave;
    for (let i = 0; i < world.oceanTiles.length; i += 1) {
      const tile = world.oceanTiles[i];
      if (tile.col < cStart || tile.col >= cEnd || tile.row < rStart || tile.row >= rEnd) {
        continue;
      }
      const tx = originLeft + tile.col * ts;
      const ty = originTop + tile.row * ts;

      // Ondas suaves contínuas (sem linhas duras entre tiles)
      const phase = worldTime * 3.2;
      const frameIdx = Math.floor(phase) % waveFrames;
      const waveImg = sprites.getImage(tileSrc('sea_wave', frameIdx));
      if (waveImg) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.drawImage(waveImg, 0, 0, 80, 80, tx, ty, ts, ts);
        ctx.restore();
      }

      // Pequenos reflexos pixel-art cintilando no oceano
      const sparkle = Math.sin(worldTime * 2.6 + tile.col * 2.13 + tile.row * 3.71);
      if (sparkle > 0.84) {
        const a = (sparkle - 0.84) / 0.16;
        ctx.fillStyle = `rgba(235, 252, 255, ${(a * 0.68).toFixed(2)})`;
        const sx = tx + 16 + ((tile.col * 29 + tile.row * 17) % 44);
        const sy = ty + 14 + ((tile.col * 13 + tile.row * 31) % 46);
        ctx.fillRect(sx, sy, 6, 3);
        ctx.fillRect(sx + 2, sy - 2, 2, 7);
      }
    }
  }

  private drawAnimatedShoreWaves(
    ctx: CanvasRenderingContext2D,
    world: GeneratedWorld,
    sprites: SpriteLoader,
    originLeft: number,
    originTop: number,
    cStart: number,
    cEnd: number,
    rStart: number,
    rEnd: number,
    ts: number,
    worldTime: number,
  ): void {
    const shoreFrames = WORLD_TILE_COUNT.shoreWave;
    const shimmerFrames = WORLD_TILE_COUNT.shimmer;
    // Fase sincronizada para que todos os trechos da água se movam como uma linha contínua sem quebras
    const shoreIdx = Math.floor(worldTime * 3.6) % shoreFrames;
    const shimIdx = Math.floor(worldTime * 3.2) % shimmerFrames;
    const shoreImg = sprites.getImage(tileSrc('shore_wave', shoreIdx));
    const shimImg = sprites.getImage(tileSrc('shimmer', shimIdx));

    for (let i = 0; i < world.shoreWaveRows.length; i += 1) {
      const tile = world.shoreWaveRows[i];
      if (tile.col < cStart || tile.col >= cEnd || tile.row < rStart || tile.row >= rEnd) {
        continue;
      }
      const cx = originLeft + tile.col * ts + ts * 0.5;
      const cy = originTop + tile.row * ts + ts * 0.5;

      // Rotacionado +90°: areia à esquerda e água/espuma contínua à direita
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI * 0.5);

      if (shoreImg) {
        ctx.globalAlpha = 0.38;
        ctx.drawImage(shoreImg, -ts * 0.5, -ts * 0.5, ts, ts);
      }

      if (shimImg) {
        ctx.globalAlpha = 0.24;
        ctx.drawImage(shimImg, -ts * 0.5, -ts * 0.5, ts, ts);
      }

      ctx.restore();
    }
  }

  private drawPropIfVisible(
    ctx: CanvasRenderingContext2D,
    prop: WorldProp,
    sprites: SpriteLoader,
    screenCenterX: number,
    screenCenterY: number,
    camX: number,
    camY: number,
    viewportWidth: number,
    viewportHeight: number,
  ): void {
    const sx = Math.round(screenCenterX + prop.x - camX - prop.width * 0.5);
    const sy = Math.round(screenCenterY + prop.y - camY - prop.height);
    if (
      sx + prop.width < -16 ||
      sx > viewportWidth + 16 ||
      sy + prop.height < -16 ||
      sy > viewportHeight + 16
    ) {
      return;
    }
    const img = sprites.getImage(prop.src);
    if (img) {
      ctx.drawImage(img, sx, sy, prop.width, prop.height);
    }
  }

  private drawCrab(
    ctx: CanvasRenderingContext2D,
    crab: WorldCrab,
    screenX: number,
    screenY: number,
    sprites: SpriteLoader,
  ): void {
    // Sombra mínima sob o caranguejo
    ctx.fillStyle = 'rgba(72, 48, 22, 0.25)';
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 2, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const frameSrc =
      crab.state === 'walk'
        ? tileSrc('crab_walk', Math.floor(crab.animTime * 9) % WORLD_TILE_COUNT.crabWalk)
        : tileSrc('crab_idle', Math.floor(crab.animTime * 3.8) % WORLD_TILE_COUNT.crabIdle);
    const img = sprites.getImage(frameSrc);
    if (!img) return;

    const drawW = 36;
    const drawH = 30;
    ctx.save();
    ctx.translate(screenX, screenY);
    if (crab.vx < 0) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, -drawW * 0.5, -drawH + 4, drawW, drawH);
    ctx.restore();
  }

  private drawPig(
    ctx: CanvasRenderingContext2D,
    pig: PigNpc,
    screenX: number,
    screenY: number,
    sprites: SpriteLoader,
  ): void {
    // Sombra suave sob o porquinho
    const isSleeping = pig.state === 'sleep';
    ctx.fillStyle = 'rgba(42, 32, 18, 0.24)';
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 2, isSleeping ? 38 : 30, isSleeping ? 9 : 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = sprites.getImage(getPigFrame(pig));
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const drawW = Math.round(img.naturalWidth * pig.scale);
    const drawH = Math.round(img.naturalHeight * pig.scale);
    const bob =
      pig.state === 'walk_right' || pig.state === 'walk_left'
        ? Math.abs(Math.sin(pig.animTime * 10.5)) * -2.2
        : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(screenX - drawW * 0.5), Math.round(screenY - drawH + 4 + bob), drawW, drawH);
  }

  private drawCow(
    ctx: CanvasRenderingContext2D,
    cow: CowNpc,
    screenX: number,
    screenY: number,
    sprites: SpriteLoader,
  ): void {
    const isSleeping = cow.state === 'sleep';
    ctx.fillStyle = 'rgba(42, 32, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(screenX, screenY + 2, isSleeping ? 46 : 40, isSleeping ? 11 : 9, 0, 0, Math.PI * 2);
    ctx.fill();

    const img = sprites.getImage(getCowFrame(cow));
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const drawW = Math.round(img.naturalWidth * cow.scale);
    const drawH = Math.round(img.naturalHeight * cow.scale);
    const bob =
      cow.state === 'walk_right' || cow.state === 'walk_left'
        ? Math.abs(Math.sin(cow.animTime * 6.5)) * -1.2
        : 0;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      img,
      Math.round(screenX - drawW * 0.5),
      Math.round(screenY - drawH + 4 + bob),
      drawW,
      drawH,
    );
  }

  private drawChicken(
    ctx: CanvasRenderingContext2D,
    chicken: ChickenNpc,
    screenX: number,
    screenY: number,
    sprites: SpriteLoader,
  ): void {
    const isChick = chicken.kind === 'chick';
    const isHopping = chicken.state === 'hop';
    // Sombra suave (discreta quando o pintinho pula pois o sprite hop já traz sua sombrinha)
    ctx.fillStyle = isHopping ? 'rgba(42, 32, 18, 0.10)' : 'rgba(42, 32, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(
      screenX,
      screenY + 2,
      isChick ? 11 : 18,
      isChick ? 3.8 : 5.5,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    const img = sprites.getImage(getChickenFrame(chicken));
    if (!img || !img.naturalWidth || !img.naturalHeight) return;

    const drawW = Math.round(img.naturalWidth * chicken.scale);
    const drawH = Math.round(img.naturalHeight * chicken.scale);
    const isWalking = chicken.state === 'walk_right' || chicken.state === 'walk_left';
    const bob = isWalking ? Math.abs(Math.sin(chicken.animTime * (isChick ? 13 : 11))) * -2.2 : 0;

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      img,
      Math.round(screenX - drawW * 0.5),
      Math.round(screenY - drawH + 4 + bob),
      drawW,
      drawH,
    );
  }

  private drawContactShadow(
    ctx: CanvasRenderingContext2D,
    screenCenterX: number,
    screenCenterY: number,
    camX: number,
    camY: number,
    player: PlayerState,
    worldTime: number,
  ): void {
    const sx = screenCenterX + player.x - camX;
    const sy = screenCenterY + player.y - camY + 2;

    if (player.waterDepth > 0.03 || player.isSwimming) {
      const depth = player.isSwimming ? 1 : player.waterDepth;
      const moving = Math.hypot(player.vx, player.vy) > 15;
      const ringCenterY = player.isSwimming ? sy - 8 : sy;
      // Sombra subaquática suave
      ctx.fillStyle = `rgba(14, 58, 78, ${(0.22 + depth * 0.1).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(sx, ringCenterY, 20 + depth * 5, 7 + depth * 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Anéis de água animados expandindo ao redor dos pés/corpo
      const speed = moving ? 2.4 : 1.15;
      const ringCount = player.isSwimming ? 2 : 1;
      for (let i = 0; i < ringCount; i += 1) {
        const phase = (worldTime * speed * 0.55 + i * 0.5) % 1;
        const rx = 14 + depth * 10 + phase * (moving ? 20 : 12);
        const ry = 5 + depth * 3 + phase * (moving ? 8 : 4);
        const alpha = (1 - phase) * (0.45 + depth * 0.25);
        ctx.strokeStyle = `rgba(232, 251, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = player.isSwimming ? 2 : 1.6;
        ctx.beginPath();
        ctx.ellipse(sx, ringCenterY, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }

    const normalized = Math.min(1, player.z / 110);

    const rx = 20 - normalized * 7;
    const ry = 7 - normalized * 2.5;
    const alpha = 0.28 * (1 - normalized * 0.65);

    ctx.fillStyle = `rgba(${ARENA_PALETTE.shadowColor}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawCharacter(
    ctx: CanvasRenderingContext2D,
    screenCenterX: number,
    screenCenterY: number,
    camX: number,
    camY: number,
    player: PlayerState,
    pose: RenderPose,
    sprites: SpriteLoader,
    worldTime: number,
  ): void {
    const drawX = Math.round(screenCenterX + player.x - camX);
    const drawY = Math.round(screenCenterY + player.y - camY - player.z + pose.bobOffsetY);

    const img = sprites.getImage(pose.frame.src);
    const isWading = player.waterDepth > 0.02 && !player.isSwimming && player.z < 2;

    if (img) {
      const drawW = Math.round(pose.frame.width * pose.spriteScale);
      const drawH = Math.round(pose.frame.height * pose.spriteScale);

      if (isWading) {
        // Afunda progressivamente (tornozelos -> joelhos -> cintura -> peito) até ativar o nado
        const depth = Math.min(1, Math.max(0, player.waterDepth));
        const sinkPx = Math.round(drawH * 0.44 * depth);
        const waterlineY = 2;
        const spriteX = Math.round(-drawW * 0.5);
        const spriteY = -drawH + 2 + sinkPx;

        // 1. Parte submersa translúcida (efeito de pernas sob a água)
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.beginPath();
        ctx.rect(-drawW * 0.85, waterlineY, drawW * 1.7, sinkPx + 24);
        ctx.clip();
        ctx.scale(pose.flipX ? -pose.scaleX : pose.scaleX, pose.scaleY);
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 0.24;
        ctx.drawImage(img, spriteX, spriteY, drawW, drawH);
        ctx.restore();

        // 2. Corpo acima da linha d'água (recortado exatamente na superfície)
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.beginPath();
        ctx.rect(-drawW * 0.9, -drawH - 24, drawW * 1.8, drawH + 24 + waterlineY);
        ctx.clip();
        ctx.scale(pose.flipX ? -pose.scaleX : pose.scaleX, pose.scaleY);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, spriteX, spriteY, drawW, drawH);
        ctx.restore();

        // 3. Linha de espuma e marola suave bem na altura onde o corpo toca a água
        const shimmer = Math.sin(worldTime * 5.2) * 1.8;
        const rx = 14 + depth * 11 + shimmer;
        const ry = 4.2 + depth * 2.2;
        ctx.save();
        ctx.strokeStyle = `rgba(232, 251, 255, ${(0.58 + depth * 0.28).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(drawX, drawY + waterlineY, rx, ry, 0, 0.08 * Math.PI, 0.92 * Math.PI);
        ctx.stroke();
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(pose.flipX ? -pose.scaleX : pose.scaleX, pose.scaleY);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, Math.round(-drawW * 0.5), -drawH + 2, drawW, drawH);
      ctx.restore();

      // Marola frontal discreta enquanto nada no mar fundo
      if (player.isSwimming) {
        const wave = Math.sin(worldTime * 6.0) * 1.5;
        ctx.save();
        ctx.strokeStyle = 'rgba(232, 251, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(drawX, drawY - 2, 26 + wave, 6.5, 0, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.scale(pose.flipX ? -pose.scaleX : pose.scaleX, pose.scaleY);
    ctx.fillStyle = pose.fallbackBodyColor;
    ctx.fillRect(-16, -86, 32, 86);
    ctx.fillStyle = '#E5B28A';
    ctx.fillRect(-14, -86, 28, 28);
    ctx.restore();
  }

  private clampCamera(
    desiredX: number,
    desiredY: number,
    viewportWidth: number,
    viewportHeight: number,
    arena: ArenaConfig,
  ): { x: number; y: number } {
    const marginX = 48;
    const marginTop = 48;
    const marginBottom = arena.frontBevelHeight + 48;

    const maxOffsetX = Math.max(0, arena.width * 0.5 + marginX - viewportWidth * 0.5);
    const maxOffsetYTop = Math.max(0, arena.height * 0.5 + marginTop - viewportHeight * 0.48);
    const maxOffsetYBottom = Math.max(0, arena.height * 0.5 + marginBottom - viewportHeight * 0.52);

    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, desiredX)),
      y: Math.max(-maxOffsetYTop, Math.min(maxOffsetYBottom, desiredY)),
    };
  }
}
