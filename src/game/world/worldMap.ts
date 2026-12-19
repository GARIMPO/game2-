import { ARENA_CONFIG } from '../config';
import {
  createInitialChickens,
  getChickenCoopSolidRects,
  type ChickenNpc,
} from './chickenCoop';
import {
  PIGPEN_GATE_RECT,
  PIGPEN_META,
  createInitialPigpenState,
  getPigpenSolidRects,
  type PigpenState,
} from './pigpen';
import { createInitialDogState, type PetDogState } from './petDog';
import { createInitialSwingState, type TreeSwingState } from './treeSwing';
import { HOUSE_MARCOS_META, PROP_SRCS, SEAMLESS_TILE_SRCS, VEG_SRCS, tileSrc } from './worldAssets';

export interface TileOverlay {
  src: string;
  alpha?: number;
}

export interface WorldProp {
  id: string;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Props 'ground' são desenhados sob o personagem; 'solid' entram no Y-sort */
  layer: 'ground' | 'solid';
}

export interface SolidRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface WorldCrab {
  id: string;
  homeX: number;
  y: number;
  patrolSpan: number;
  x: number;
  vx: number;
  state: 'walk' | 'idle';
  stateTimer: number;
  animTime: number;
}

export interface GeneratedWorld {
  cols: number;
  rows: number;
  tileSize: number;
  /** Tile base opaco (sempre preenchido) */
  baseTiles: string[];
  /** Sobreposições opcionais (horta) */
  overlays: (TileOverlay | null)[];
  /** Posições exatas das faixas animadas de onda e brilho */
  shoreWaveRows: { col: number; row: number }[];
  oceanTiles: { col: number; row: number }[];
  /** Props estáticos harmonizados por bioma */
  props: WorldProp[];
  /** Caranguejos animados andando pela praia */
  crabs: WorldCrab[];
  /** Retângulos sólidos (casa, tronco da árvore, pedras grandes, cercado dos porquinhos) */
  solidRects: SolidRect[];
  /** Estado do cercado dos porquinhos (porteira automática + NPCs) */
  pigpen: PigpenState;
  /** Galinhas e pintinhos livres perto do galinheiro */
  chickens: ChickenNpc[];
  /** Estado do balanço animado na árvore ao lado da casa principal */
  swing: TreeSwingState;
  /** Cachorrinho companheiro (dorme na casinha até ser chamado com assovio) */
  dog: PetDogState;
  /** Ponto inicial ideal logo na entrada de pedra em frente à varanda de Marcos */
  spawnX: number;
  spawnY: number;
}

/** Limite vertical uniforme da praia e do mar no canto direito (zero quebra de água!) */
const SAND_START_COL = 46;
const SHORE_COL = 52;

/** Píer de madeira ligando a praia ao mar */
const PIER_ROW = 21;
const PIER_START_COL = 52;
const PIER_END_COL = 55;

/** Horta organizada no quadrante sudoeste (3 canteiros amplos prontos para plantar) */
function isGardenSoilTile(col: number, row: number): boolean {
  const inCols = col >= 13 && col <= 23;
  const bed1 = row >= 25 && row <= 26;
  const bed2 = row >= 28 && row <= 29;
  const bed3 = row >= 31 && row <= 32;
  return inCols && (bed1 || bed2 || bed3);
}

function tileCenterWorld(col: number, row: number, cols: number, rows: number, ts: number) {
  return {
    x: (col - cols * 0.5 + 0.5) * ts,
    y: (row - rows * 0.5 + 0.5) * ts,
  };
}

export function createWorldMap(): GeneratedWorld {
  const ts = ARENA_CONFIG.tileSize;
  const cols = Math.round(ARENA_CONFIG.width / ts); // 60
  const rows = Math.round(ARENA_CONFIG.height / ts); // 40
  const total = cols * rows;

  const baseTiles = new Array<string>(total);
  const overlays = new Array<TileOverlay | null>(total).fill(null);
  const shoreWaveRows: { col: number; row: number }[] = [];
  const oceanTiles: { col: number; row: number }[] = [];
  const props: WorldProp[] = [];
  const solidRects: SolidRect[] = [];

  // 1. Camada base uniforme e contínua (grama contínua / areia ondulada / mar uniforme — sem caminhos nem lago!)
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;

      if (c >= SHORE_COL + 1) {
        // Oceano aberto navegável a nado (lado direito)
        baseTiles[idx] = SEAMLESS_TILE_SRCS.ocean;
        oceanTiles.push({ col: c, row: r });
      } else if (c === SHORE_COL) {
        // Linha d'água rasa caminhável (o personagem vai afundando pouco a pouco)
        baseTiles[idx] = SEAMLESS_TILE_SRCS.shoreEdge;
        shoreWaveRows.push({ col: c, row: r });
      } else if (c > SAND_START_COL) {
        // Toda a praia coberta pela mesma areia ondulada contínua
        baseTiles[idx] = SEAMLESS_TILE_SRCS.sandWavy;
      } else if (c === SAND_START_COL) {
        // Transição reta e contínua grama -> areia ondulada
        baseTiles[idx] = SEAMLESS_TILE_SRCS.grassToSand;
      } else {
        // Gramado limpo e uniforme (sem caminhos de terra e sem lago)
        baseTiles[idx] = SEAMLESS_TILE_SRCS.grass;
      }
    }
  }

  // 3. Horta / Canteiros arados com bordas suaves
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!isGardenSoilTile(c, r)) continue;
      const idx = r * cols + c;
      const e = isGardenSoilTile(c + 1, r);
      const w = isGardenSoilTile(c - 1, r);
      const s = isGardenSoilTile(c, r + 1);
      const n = isGardenSoilTile(c, r - 1);

      let soilIdx = 5;
      if (!n && !w) soilIdx = 4;
      else if (!s && !w) soilIdx = 8;
      else if (!n && !e) soilIdx = 0;
      else if (!s && !e) soilIdx = 3;
      else if (n && s && e && w) soilIdx = 5;
      else soilIdx = (c + r) % 2 === 0 ? 6 : 9;

      overlays[idx] = { src: tileSrc('soil', soilIdx) };
    }
  }

  // 4. Píer de madeira da praia (seco e caminhável sobre a água)
  for (let c = PIER_START_COL; c <= PIER_END_COL; c += 1) {
    const pos = tileCenterWorld(c, PIER_ROW, cols, rows, ts);
    props.push({
      id: `pier_${c}`,
      src: c === PIER_START_COL ? PROP_SRCS.pierLeft : PROP_SRCS.pierRight,
      x: pos.x,
      y: pos.y + ts * 0.5,
      width: ts,
      height: ts,
      layer: 'ground',
    });
  }

  // 5. Casa de Marcos centralizada — caixas de colisão EXATAS em pixels do PNG (escaladas!)
  const s = HOUSE_MARCOS_META.scale;
  const houseDrawW = HOUSE_MARCOS_META.width * s;
  const houseDrawH = HOUSE_MARCOS_META.height * s;
  const houseLeft = HOUSE_MARCOS_META.worldX - houseDrawW * 0.5;
  const houseTop = HOUSE_MARCOS_META.worldBaseY - houseDrawH;
  const addHouseBox = (x1: number, y1: number, x2: number, y2: number) => {
    solidRects.push({
      left: houseLeft + x1 * s,
      right: houseLeft + x2 * s,
      top: houseTop + y1 * s,
      bottom: houseTop + y2 * s,
    });
  };

  // Paredes sólidas da casa (permite subir na varanda/degraus até a porta sem atravessar a parede!)
  addHouseBox(182, 355, 232, 520); // Pilastra esquerda junto à varanda
  addHouseBox(232, 295, 404, 502); // Corpo principal atrás da varanda (porta em y=502..512)
  addHouseBox(392, 388, 548, 552); // Parede frontal direita (janela com flores)
  addHouseBox(474, 552, 524, 602); // Barril azul d'água na frente
  // Ala direita em diagonal (atrás da casinha do cachorro e do poço)
  addHouseBox(540, 402, 628, 534);
  addHouseBox(622, 382, 710, 496);
  addHouseBox(702, 368, 756, 470);
  // Casinha do cachorro, poço de pedra e pilha de lenha
  addHouseBox(570, 538, 650, 594);
  addHouseBox(688, 478, 778, 540);
  // Cercinha de madeira à esquerda e caixa de correio (pedras de entrada 190..280 livres!)
  addHouseBox(42, 468, 120, 544);
  addHouseBox(118, 438, 180, 506);
  addHouseBox(145, 536, 174, 568);
  // Tronco grosso da árvore (gramado em volta das raízes e debaixo do balanço ficam livres!)
  addHouseBox(818, 476, 896, 574);

  // 5b. Cercado dos porquinhos (paredes, cocho de ração e tigela d'água — zero atravessar como fantasma!)
  for (const rect of getPigpenSolidRects()) {
    solidRects.push(rect);
  }

  // 5c. Galinheiro de madeira no lado esquerdo (paredes, ninho lateral e rampa sólidos)
  for (const rect of getChickenCoopSolidRects()) {
    solidRects.push(rect);
  }

  // 6. Cerca charmosa ao norte e oeste da horta
  for (let c = 13; c <= 23; c += 1) {
    if (c === 18) continue; // abertura de entrada da horta
    const pos = tileCenterWorld(c, 24, cols, rows, ts);
    props.push({
      id: `fence_garden_${c}`,
      src: PROP_SRCS.fenceH,
      x: pos.x,
      y: pos.y + 18,
      width: 78,
      height: 36,
      layer: 'solid',
    });
    solidRects.push({
      left: pos.x - 36,
      right: pos.x + 36,
      top: pos.y - 4,
      bottom: pos.y + 18,
    });
  }

  // 7. Vegetação rica e harmoniosa por todo o gramado (usando todos os 34 novos sprites!)
  interface VegTemplate {
    src: string;
    w: number;
    h: number;
    layer: 'ground' | 'solid';
    hasCollision?: boolean;
  }

  const VEG_GROUND_TUFTS: VegTemplate[] = [
    { src: VEG_SRCS.grassTuftTall, w: 50, h: 51, layer: 'ground' },
    { src: VEG_SRCS.weedWhiteTop, w: 46, h: 57, layer: 'ground' },
    { src: VEG_SRCS.grassTuftM1, w: 42, h: 44, layer: 'ground' },
    { src: VEG_SRCS.grassTuftM2, w: 42, h: 40, layer: 'ground' },
    { src: VEG_SRCS.grassTuftS1, w: 36, h: 27, layer: 'ground' },
    { src: VEG_SRCS.grassTuftB1, w: 46, h: 38, layer: 'ground' },
    { src: VEG_SRCS.grassTuftB2, w: 42, h: 36, layer: 'ground' },
    { src: VEG_SRCS.grassTuftS2, w: 32, h: 24, layer: 'ground' },
  ];

  const VEG_FLOWERS: VegTemplate[] = [
    { src: VEG_SRCS.dandelionPair, w: 50, h: 57, layer: 'ground' },
    { src: VEG_SRCS.daisyPair, w: 48, h: 58, layer: 'ground' },
    { src: VEG_SRCS.whiteGrassFlowers, w: 46, h: 46, layer: 'ground' },
    { src: VEG_SRCS.buttercup, w: 44, h: 54, layer: 'ground' },
    { src: VEG_SRCS.yellowMeadow, w: 46, h: 54, layer: 'ground' },
    { src: VEG_SRCS.whiteDaisyBush, w: 44, h: 53, layer: 'ground' },
    { src: VEG_SRCS.yellowBud, w: 46, h: 47, layer: 'ground' },
    { src: VEG_SRCS.clover, w: 46, h: 41, layer: 'ground' },
  ];

  const VEG_FOLIAGE: VegTemplate[] = [
    { src: VEG_SRCS.fern, w: 62, h: 53, layer: 'ground' },
    { src: VEG_SRCS.broadleaf, w: 64, h: 54, layer: 'ground' },
    { src: VEG_SRCS.bushTuft, w: 56, h: 44, layer: 'solid' },
    { src: VEG_SRCS.blueberryBush, w: 66, h: 61, layer: 'solid' },
    { src: VEG_SRCS.tallGrassA, w: 54, h: 96, layer: 'solid' },
    { src: VEG_SRCS.tallGrassB, w: 52, h: 88, layer: 'solid' },
  ];

  const VEG_MUSHROOMS: VegTemplate[] = [
    { src: VEG_SRCS.mushRedPair, w: 46, h: 41, layer: 'ground' },
    { src: VEG_SRCS.mushBrownOne, w: 34, h: 39, layer: 'ground' },
    { src: VEG_SRCS.mushTanPair, w: 42, h: 41, layer: 'ground' },
    { src: VEG_SRCS.mushCluster, w: 46, h: 39, layer: 'ground' },
    { src: VEG_SRCS.mushGreyPair, w: 42, h: 34, layer: 'ground' },
    { src: VEG_SRCS.mushWhitePair, w: 40, h: 35, layer: 'ground' },
  ];

  const VEG_STONES_WOOD: VegTemplate[] = [
    { src: VEG_SRCS.stonesTri, w: 54, h: 46, layer: 'ground' },
    { src: VEG_SRCS.stonesMossTri, w: 52, h: 45, layer: 'ground' },
    { src: VEG_SRCS.twigs, w: 48, h: 31, layer: 'ground' },
    { src: VEG_SRCS.rockMoss, w: 60, h: 54, layer: 'solid', hasCollision: true },
    { src: VEG_SRCS.boulderCracked, w: 78, h: 56, layer: 'solid', hasCollision: true },
    { src: VEG_SRCS.stumpBig, w: 78, h: 61, layer: 'solid', hasCollision: true },
  ];

  // Gerador determinístico (mulberry32) para manter o mapa sempre igual e equilibrado
  let seed = 20261218;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];

  const halfW = (cols * ts) * 0.5;
  const halfH = (rows * ts) * 0.5;
  const placedVeg: { x: number; y: number; r: number; solid: boolean }[] = [];

  const isReservedGrassZone = (wx: number, wy: number): boolean => {
    // Limites do gramado (mantém a praia totalmente limpa)
    const maxGrassX = (SAND_START_COL - cols * 0.5) * ts - 44;
    if (wx < -halfW + 64 || wx > maxGrassX || wy < -halfH + 64 || wy > halfH - 56) {
      return true;
    }
    // Casa de Marcos, quintal frontal, varanda, pedras de entrada, árvore e spawn (-292, 120)
    if (wx > -590 && wx < 590 && wy > -620 && wy < 175) {
      return true;
    }
    // Cercado dos porquinhos e entrada livre em frente à porteira
    if (
      wx > PIGPEN_META.left - 70 &&
      wx < PIGPEN_META.right + 70 &&
      wy > PIGPEN_META.top - 55 &&
      wy < PIGPEN_META.bottom + 115
    ) {
      return true;
    }
    // Galinheiro e terreiro das galinhas totalmente limpos (sem pedras, cogumelos, flores ou arbustos)
    if (wx > -2260 && wx < -1360 && wy > -1310 && wy < -470) {
      return true;
    }
    // Canteiros da horta e abertura da cerca
    const col = (wx + halfW) / ts;
    const row = (wy + halfH) / ts;
    if (col > 12.1 && col < 24.4 && row > 23.0 && row < 33.4) {
      return true;
    }
    return false;
  };

  let vegId = 0;
  const tryPlaceVeg = (wx: number, wy: number, tpl: VegTemplate, minGap = 42): boolean => {
    if (isReservedGrassZone(wx, wy)) return false;
    const radius = tpl.hasCollision ? 44 : tpl.layer === 'solid' ? 28 : 20;
    for (const p of placedVeg) {
      const gap = Math.max(minGap, radius + p.r * 0.65);
      if (Math.hypot(wx - p.x, wy - p.y) < gap) return false;
    }
    placedVeg.push({ x: wx, y: wy, r: radius, solid: Boolean(tpl.hasCollision) });
    props.push({
      id: `veg_${vegId++}`,
      src: tpl.src,
      x: Math.round(wx),
      y: Math.round(wy),
      width: tpl.w,
      height: tpl.h,
      layer: tpl.layer,
    });
    if (tpl.hasCollision) {
      solidRects.push({
        left: wx - tpl.w * 0.34,
        right: wx + tpl.w * 0.34,
        top: wy - tpl.h * 0.42,
        bottom: wy - 4,
      });
    }
    return true;
  };

  // 7a. Núcleos temáticos de mata / arbustos / pedras / cogumelos distribuídos por todo o gramado
  const forestCenters: { col: number; row: number; kind: 'meadow' | 'bush' | 'woodland' }[] = [
    // Quadrante noroeste (futura floresta)
    { col: 4, row: 4, kind: 'woodland' },
    { col: 10, row: 5, kind: 'bush' },
    { col: 6, row: 10, kind: 'woodland' },
    { col: 14, row: 9, kind: 'meadow' },
    { col: 4, row: 17, kind: 'bush' },
    { col: 10, row: 16, kind: 'meadow' },
    { col: 18, row: 5, kind: 'bush' },
    // Norte atrás da casa de Marcos
    { col: 25, row: 4, kind: 'meadow' },
    { col: 32, row: 5, kind: 'woodland' },
    { col: 39, row: 5, kind: 'bush' },
    { col: 42, row: 10, kind: 'meadow' },
    // Leste entre a casa e a praia
    { col: 39, row: 15, kind: 'meadow' },
    { col: 42, row: 21, kind: 'bush' },
    { col: 38, row: 24, kind: 'meadow' },
    { col: 41, row: 29, kind: 'woodland' },
    { col: 43, row: 35, kind: 'bush' },
    // Oeste ao lado da horta
    { col: 5, row: 24, kind: 'woodland' },
    { col: 8, row: 30, kind: 'bush' },
    { col: 4, row: 35, kind: 'woodland' },
    { col: 11, row: 36, kind: 'meadow' },
    // Sul abaixo da casa e da horta
    { col: 18, row: 36, kind: 'meadow' },
    { col: 25, row: 26, kind: 'meadow' },
    { col: 30, row: 29, kind: 'bush' },
    { col: 26, row: 34, kind: 'woodland' },
    { col: 34, row: 34, kind: 'meadow' },
    // Borda suave perto da área da casa (sem bloquear caminhos!)
    { col: 19, row: 16, kind: 'meadow' },
    { col: 21, row: 20, kind: 'meadow' },
    { col: 36, row: 19, kind: 'meadow' },
  ];

  // Garante que cada um dos 34 sprites apareça pelo menos em um ponto bonito do mapa
  const allTemplates: VegTemplate[] = [
    ...VEG_GROUND_TUFTS,
    ...VEG_FLOWERS,
    ...VEG_FOLIAGE,
    ...VEG_MUSHROOMS,
    ...VEG_STONES_WOOD,
  ];
  let guaranteedIdx = 0;

  for (const cluster of forestCenters) {
    const center = tileCenterWorld(cluster.col, cluster.row, cols, rows, ts);
    const count = cluster.kind === 'meadow' ? 8 : 7;
    for (let i = 0; i < count; i += 1) {
      const ang = rand() * Math.PI * 2;
      const dist = 34 + rand() * 195;
      const wx = center.x + Math.cos(ang) * dist;
      const wy = center.y + Math.sin(ang) * dist;

      let tpl: VegTemplate;
      if (guaranteedIdx < allTemplates.length && i === 0) {
        tpl = allTemplates[guaranteedIdx++];
      } else if (cluster.kind === 'meadow') {
        const roll = rand();
        tpl =
          roll < 0.56
            ? pick(VEG_FLOWERS)
            : roll < 0.85
              ? pick(VEG_GROUND_TUFTS)
              : pick(VEG_FOLIAGE);
      } else if (cluster.kind === 'bush') {
        const roll = rand();
        tpl =
          roll < 0.48
            ? pick(VEG_FOLIAGE)
            : roll < 0.78
              ? pick(VEG_GROUND_TUFTS)
              : roll < 0.92
                ? pick(VEG_FLOWERS)
                : pick(VEG_STONES_WOOD);
      } else {
        const roll = rand();
        tpl =
          roll < 0.34
            ? pick(VEG_MUSHROOMS)
            : roll < 0.62
              ? pick(VEG_STONES_WOOD)
              : roll < 0.84
                ? pick(VEG_FOLIAGE)
                : pick(VEG_GROUND_TUFTS);
      }
      tryPlaceVeg(wx, wy, tpl, tpl.hasCollision ? 68 : 42);
    }
  }

  // Completa qualquer sprite restante que não coube no primeiro passe
  while (guaranteedIdx < allTemplates.length) {
    const tpl = allTemplates[guaranteedIdx];
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const col = 2 + Math.floor(rand() * 42);
      const row = 2 + Math.floor(rand() * 36);
      const pos = tileCenterWorld(col, row, cols, rows, ts);
      if (tryPlaceVeg(pos.x, pos.y, tpl, 48)) {
        break;
      }
    }
    guaranteedIdx += 1;
  }

  // 7b. Toque leve e natural de tufos de grama e florzinhas espalhados pelos espaços abertos
  for (let i = 0; i < 110; i += 1) {
    const col = 1.5 + rand() * 42.2;
    const row = 1.5 + rand() * 36.2;
    const wx = (col - cols * 0.5) * ts;
    const wy = (row - rows * 0.5) * ts;
    const roll = rand();
    const tpl =
      roll < 0.52
        ? pick(VEG_GROUND_TUFTS)
        : roll < 0.78
          ? pick(VEG_FLOWERS)
          : roll < 0.9
            ? pick(VEG_FOLIAGE)
            : roll < 0.96
              ? pick(VEG_MUSHROOMS)
              : pick([VEG_SRCS.stonesTri, VEG_SRCS.stonesMossTri, VEG_SRCS.twigs].map((src, k) => ({
                  src,
                  w: k === 2 ? 46 : 50,
                  h: k === 2 ? 30 : 42,
                  layer: 'ground' as const,
                })));
    tryPlaceVeg(wx, wy, tpl, 62);
  }

  // 8. Decorações e rochas costeiras da praia (lado direito)
  const beachProps: { col: number; row: number; src: string; w: number; h: number; solid?: boolean }[] = [
    { col: 49, row: 5, src: PROP_SRCS.boulderBig, w: 128, h: 116, solid: true },
    { col: 50, row: 10, src: PROP_SRCS.driftwood, w: 68, h: 40, solid: true },
    { col: 48, row: 13, src: PROP_SRCS.shells, w: 62, h: 52 },
    { col: 51, row: 16, src: PROP_SRCS.starfish, w: 58, h: 30 },
    { col: 47, row: 18, src: PROP_SRCS.seaGrass1, w: 64, h: 58 },
    { col: 49, row: 25, src: PROP_SRCS.branch, w: 60, h: 36 },
    { col: 51, row: 27, src: PROP_SRCS.shells, w: 60, h: 50 },
    { col: 48, row: 31, src: PROP_SRCS.boulderMoss, w: 72, h: 64, solid: true },
    { col: 50, row: 34, src: PROP_SRCS.boulderSmall, w: 62, h: 56, solid: true },
    { col: 47, row: 29, src: PROP_SRCS.seaBush1, w: 64, h: 58 },
    { col: 51, row: 36, src: PROP_SRCS.coralGroup, w: 64, h: 58 },
    { col: 48, row: 8, src: PROP_SRCS.palmBush, w: 62, h: 56 },
  ];

  for (const bp of beachProps) {
    const pos = tileCenterWorld(bp.col, bp.row, cols, rows, ts);
    props.push({
      id: `beach_${bp.col}_${bp.row}`,
      src: bp.src,
      x: pos.x,
      y: pos.y + bp.h * 0.42,
      width: bp.w,
      height: bp.h,
      layer: bp.solid ? 'solid' : 'ground',
    });
    if (bp.solid) {
      solidRects.push({
        left: pos.x - bp.w * 0.36,
        right: pos.x + bp.w * 0.36,
        top: pos.y - bp.h * 0.14,
        bottom: pos.y + bp.h * 0.34,
      });
    }
  }

  // 9. Pequenos caranguejos vermelhos animados passeando na praia!
  const crabRows = [12, 18, 26, 32];
  const crabs: WorldCrab[] = crabRows.map((row, idx) => {
    const pos = tileCenterWorld(50, row, cols, rows, ts);
    return {
      id: `crab_${idx}`,
      homeX: pos.x,
      y: pos.y,
      patrolSpan: 95 + (idx % 2) * 35,
      x: pos.x + (idx % 2 === 0 ? -24 : 28),
      vx: idx % 2 === 0 ? 34 : -34,
      state: idx % 3 === 0 ? 'idle' : 'walk',
      stateTimer: 1.8 + idx * 0.7,
      animTime: idx * 0.4,
    };
  });

  return {
    cols,
    rows,
    tileSize: ts,
    baseTiles,
    overlays,
    shoreWaveRows,
    oceanTiles,
    props,
    crabs,
    solidRects,
    pigpen: createInitialPigpenState(),
    chickens: createInitialChickens(),
    swing: createInitialSwingState(),
    dog: createInitialDogState(),
    spawnX: -292,
    spawnY: 120,
  };
}

export function updateWorldCrabs(world: GeneratedWorld, dt: number): void {
  for (const crab of world.crabs) {
    crab.animTime += dt;
    crab.stateTimer -= dt;
    if (crab.stateTimer <= 0) {
      if (crab.state === 'walk') {
        crab.state = 'idle';
        crab.stateTimer = 1.6 + Math.random() * 2.2;
      } else {
        crab.state = 'walk';
        crab.stateTimer = 2.2 + Math.random() * 2.6;
        if (Math.abs(crab.x - crab.homeX) > crab.patrolSpan * 0.6) {
          crab.vx = crab.x > crab.homeX ? -34 : 34;
        } else {
          crab.vx = Math.random() < 0.5 ? -34 : 34;
        }
      }
    }

    if (crab.state === 'walk') {
      crab.x += crab.vx * dt;
      if (crab.x < crab.homeX - crab.patrolSpan) {
        crab.x = crab.homeX - crab.patrolSpan;
        crab.vx = Math.abs(crab.vx);
      } else if (crab.x > crab.homeX + crab.patrolSpan) {
        crab.x = crab.homeX + crab.patrolSpan;
        crab.vx = -Math.abs(crab.vx);
      }
    }
  }
}

/** Verifica se a posição do pé colide com água (mar/lago) ou obstáculos sólidos */
export function isWorldBlocked(
  world: GeneratedWorld,
  x: number,
  y: number,
  footRadiusX: number,
  footRadiusY: number,
): boolean {
  const halfW = (world.cols * world.tileSize) * 0.5;
  const halfH = (world.rows * world.tileSize) * 0.5;

  // Verifica limites do mapa usando os 4 cantos dos pés
  const colMin = Math.floor((x - footRadiusX * 0.7 + halfW) / world.tileSize);
  const colMax = Math.floor((x + footRadiusX * 0.7 + halfW) / world.tileSize);
  const rowMin = Math.floor((y - footRadiusY * 0.5 + halfH) / world.tileSize);
  const rowMax = Math.floor((y + footRadiusY * 0.7 + halfH) / world.tileSize);
  if (colMin < 0 || colMax >= world.cols || rowMin < 0 || rowMax >= world.rows) {
    return true;
  }

  // Verifica retângulos sólidos (casa, árvore, cerca, pedras grandes, cercado dos porquinhos)
  for (const rect of world.solidRects) {
    if (
      x + footRadiusX > rect.left &&
      x - footRadiusX < rect.right &&
      y + footRadiusY > rect.top &&
      y - footRadiusY < rect.bottom
    ) {
      return true;
    }
  }

  // Verifica porteira do cercado dos porquinhos enquanto estiver fechada
  if (!world.pigpen.gateOpen) {
    const gate = PIGPEN_GATE_RECT;
    if (
      x + footRadiusX > gate.left &&
      x - footRadiusX < gate.right &&
      y + footRadiusY > gate.top &&
      y - footRadiusY < gate.bottom
    ) {
      return true;
    }
  }

  return false;
}

/** Profundidade mínima para iniciar / sair do modo nado automático (com histerese anti-oscilação) */
export const SWIM_ENTER_DEPTH = 0.98;
export const SWIM_EXIT_DEPTH = 0.88;

/** Verifica se o ponto dos pés está sobre o píer de madeira (seco, sem afundar) */
export function isOnPier(world: GeneratedWorld, x: number, y: number): boolean {
  const halfW = (world.cols * world.tileSize) * 0.5;
  const halfH = (world.rows * world.tileSize) * 0.5;
  const pierLeft = (PIER_START_COL - world.cols * 0.5) * world.tileSize - 6;
  const pierRight = (PIER_END_COL + 1 - world.cols * 0.5) * world.tileSize - 6;
  const pierTop = (PIER_ROW - world.rows * 0.5) * world.tileSize + 6;
  const pierBottom = (PIER_ROW + 1 - world.rows * 0.5) * world.tileSize - 4;
  return (
    x >= pierLeft &&
    x <= pierRight &&
    y >= pierTop &&
    y <= pierBottom &&
    x >= -halfW &&
    y >= -halfH
  );
}

/**
 * Calcula a profundidade da água do mar em (x, y), retornando 0 (seco na areia/píer)
 * até 1 (mar fundo onde a animação de nadar ativa automaticamente).
 */
export function getWaterDepthAt(world: GeneratedWorld, x: number, y: number): number {
  if (isOnPier(world, x, y)) {
    return 0;
  }

  const ts = world.tileSize;
  const shoreTileLeft = (SHORE_COL - world.cols * 0.5) * ts;
  // A espuma da água começa em ~34px dentro do tile shore_edge_seamless.png
  const waterStartX = shoreTileLeft + 34;
  // Transição progressiva pelo raso (~126px) até ficar fundo o suficiente para nadar
  const swimStartX = waterStartX + 126;

  if (x <= waterStartX) return 0;
  if (x >= swimStartX) return 1;
  return (x - waterStartX) / (swimStartX - waterStartX);
}

