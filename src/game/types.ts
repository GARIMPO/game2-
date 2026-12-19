export type GameMode = 'TITLE_MENU' | 'PLAYING' | 'PAUSED';

export type FacingDirection =
  | 'down'
  | 'up'
  | 'left'
  | 'right'
  | 'down_right'
  | 'down_left'
  | 'up_right'
  | 'up_left';

export type MarcosAnimState = 'idle' | 'walk' | 'run' | 'jump' | 'land';

export type CharacterActionId =
  | 'cheer'
  | 'squat'
  | 'fishing'
  | 'swimming'
  | 'carrying'
  | 'gift_giving'
  | 'knocking_on_door'
  | 'eating'
  | 'changing_clothes'
  | 'waking_up'
  | 'rest_sleeping'
  | 'fainting'
  | 'idle_pose';

export interface CharacterActionMeta {
  id: CharacterActionId;
  label: string;
  keyLabel: string;
  keyCode: string;
  description: string;
  fps: number;
  loop: boolean;
  /** Se verdadeiro, mantém o último frame (ex.: dormindo, desmaiado, agachado) */
  holdLast?: boolean;
  /** Se verdadeiro, permite andar/correr enquanto executa a ação (ex.: carregar caixa, nadar) */
  allowMove?: boolean;
  /** Se verdadeiro, cada toque alterna a pose seguinte */
  cycleManual?: boolean;
  /** Direção nativa padrão da animação caso não especificada por frame */
  defaultFacing?: 'right' | 'left';
}

export interface InputSnapshot {
  /** Vetor normalizado de movimento no plano superior (-1..+1 em cada eixo, magnitude <= 1) */
  moveX: number;
  moveY: number;
  /** Verdadeiro se estiver segurando corrida (Shift ou botão Correr) */
  sprintHeld: boolean;
  jumpHeld: boolean;
  /** Verdadeiro apenas no primeiro tick após tocar/pressionar pulo */
  jumpJustPressed: boolean;
  /** Verdadeiro apenas no primeiro tick após soltar pulo */
  jumpJustReleased: boolean;
}

export interface PlayerPhysicsConfig {
  /** Raio horizontal da base dos pés (px de mundo) */
  footRadiusX: number;
  /** Raio vertical da base dos pés no plano top-down (px de mundo) */
  footRadiusY: number;
  /** Velocidade de caminhada (px/s) */
  walkSpeed: number;
  /** Velocidade de corrida (px/s) */
  runSpeed: number;
  /** Aceleração suave no piso (px/s²) */
  accel: number;
  /** Desaceleração / atrito suave ao soltar o controle (px/s²) */
  decel: number;
  /** Impulso vertical do pulinho estilo Zelda/Harvest Moon (positivo = sobe no eixo Z, px/s) */
  jumpVelocityZ: number;
  /** Gravidade durante a subida no eixo Z (px/s²) */
  gravityZUp: number;
  /** Gravidade durante a descida no eixo Z (px/s²) */
  gravityZDown: number;
  /** Multiplicador quando o botão de pulo é solto cedo */
  jumpCutMultiplier: number;
  /** Janela de memória de toque antes de tocar o chão (s) */
  jumpBufferDuration: number;
  /** Limiar de magnitude analógica para entrar em corrida automaticamente no joystick */
  autoRunStickThreshold: number;
  /** Limiar de velocidade para alternar sprite de walk para run */
  runAnimSpeedThreshold: number;
  /** Velocidade mínima de pouso para animação curta de compressão */
  landImpactThreshold: number;
}

export interface ArenaConfig {
  /** Dimensões da plataforma limpa de teste (px de mundo) */
  width: number;
  height: number;
  /** Tamanho de cada tile da grade sutil de referência (px) */
  tileSize: number;
  /** Margem interna onde Marcos para nas bordas da plataforma */
  edgePadding: number;
  /** Altura visual da face frontal (efeito 3/4 elevado estilo Harvest Moon / Zelda) */
  frontBevelHeight: number;
}

export interface PlayerState {
  /** Posição no plano horizontal (0 = centro da arena) */
  x: number;
  /** Posição no eixo profundidade (0 = centro da arena, +Y = baixo/frente) */
  y: number;
  /** Altura acima da superfície do chão (>= 0, 0 = apoiado no chão) */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: FacingDirection;
  grounded: boolean;
  wasGrounded: boolean;
  jumpBufferTimer: number;
  landTimer: number;
  justJumped: boolean;
  justLanded: boolean;
  landImpactSpeed: number;
  stepEvent: boolean;
  stepDistanceAccum: number;
  isSprinting: boolean;
  /** Profundidade normalizada na água do mar (0 = seco/areia/píer, 1 = fundo para nadar) */
  waterDepth: number;
  /** Verdadeiro quando o personagem entrou no mar fundo e está nadando automaticamente */
  isSwimming: boolean;
}

export interface TelemetrySnapshot {
  xMeters: number;
  yMeters: number;
  zMeters: number;
  speed: number;
  grounded: boolean;
  facing: FacingDirection;
  animState: MarcosAnimState;
  activeAction: CharacterActionId | null;
  waterDepth: number;
  isSwimming: boolean;
  swingState: 'idle' | 'near' | 'swinging';
  dogState: 'sleeping' | 'coming' | 'following' | 'returning';
}

export type CharacterId = 'marcos' | 'clara';

export interface SpriteFrameMeta {
  id: string;
  src: string;
  width: number;
  height: number;
  /** Direção nativa da imagem lateral para espelhamento simétrico */
  nativeFacing?: 'right' | 'left';
  /** Multiplicador de escala opcional para manter o tamanho visual fiel ao sprite original */
  scale?: number;
}

export type DirectionalFrames = Record<FacingDirection, SpriteFrameMeta[]>;

export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  spriteScale: number;
  frames: Record<MarcosAnimState, DirectionalFrames>;
  actions: Record<CharacterActionId, SpriteFrameMeta[]>;
  fallbackBodyColor: string;
}

export interface PhysicsCallbacks {
  onJump?: () => void;
  onLand?: (impactSpeed: number) => void;
  onStep?: (speedRatio: number) => void;
  onTurn?: (facing: FacingDirection) => void;
}
