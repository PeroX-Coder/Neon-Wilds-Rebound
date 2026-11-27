export type WorldId = 'cloudbreak' | 'prism' | 'chromatic' | 'abyss';

export type GameScreenState = 'loading' | 'title' | 'playing' | 'paused' | 'gameover';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type AbilityId = 'pulse' | 'gravity' | 'dash' | 'timeBubble' | 'bridge';

export type AnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'fall'
  | 'land'
  | 'slide'
  | 'roll'
  | 'vault'
  | 'climb'
  | 'wallrun'
  | 'glide'
  | 'hoverboard'
  | 'hoverJump'
  | 'hoverLand'
  | 'victory'
  | 'defeat';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  style:
    | 'grass'
    | 'stone'
    | 'wood'
    | 'ruin'
    | 'crystal'
    | 'neon'
    | 'mushroom'
    | 'ceiling'
    | 'rail'
    | 'ramp'
    | 'laserHazard';
  color?: string;
  accentColor?: string;
  areaName?: string;
  // Moving platform parameters
  moveAxis?: 'x' | 'y' | 'z';
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  // Bounce pad
  bounceForce?: number;
  // Ramp slope along z or x
  slopeAxis?: 'x' | 'z';
  slopeAngle?: number;
  // Hidden until revealed by Rift Pulse or Switch
  hiddenUntilSwitchId?: string;
  // Wallrunnable wall
  wallRunnable?: boolean;
}

export interface WindTunnelDef {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  force: Vec3;
  color: string;
}

export interface VineSwingDef {
  id: string;
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  length: number;
  color: string;
}

export interface RiftSwitchDef {
  id: string;
  x: number;
  y: number;
  z: number;
  targetPlatformId?: string;
  label: string;
  color: string;
}

export interface PhaseBarrierDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
}

export interface MovableCubeDef {
  id: string;
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
}

export interface CollectibleDef {
  id: string;
  type: 'shard' | 'prism' | 'memory';
  x: number;
  y: number;
  z: number;
  title?: string;
  lore?: string;
}

export interface CheckpointDef {
  id: string;
  name: string;
  areaName: string;
  x: number;
  y: number;
  z: number;
  tutorialHint?: string;
}

export interface RaceRingDef {
  id: string;
  index: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  radius: number;
}

export interface WorldPropDef {
  type: 'tree' | 'mushroom' | 'crystalCluster' | 'tower' | 'arch' | 'waterfall' | 'settlement' | 'billboard' | 'laserGate';
  x: number;
  y: number;
  z: number;
  scale?: number;
  rotY?: number;
  color?: string;
  secondaryColor?: string;
}

export interface WorldDef {
  id: WorldId;
  name: string;
  subtitle: string;
  description: string;
  unlockCostShards: number;
  requiredWorldId?: WorldId;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  hemiSky: string;
  hemiGround: string;
  spawn: Vec3;
  deathY: number;
  ceilingY: number;
  portal: {
    x: number;
    y: number;
    z: number;
    label: string;
  };
  raceStart?: {
    x: number;
    y: number;
    z: number;
    targetTimeSec: number;
  };
  raceRings: RaceRingDef[];
  platforms: PlatformDef[];
  windTunnels: WindTunnelDef[];
  vines: VineSwingDef[];
  switches: RiftSwitchDef[];
  phaseBarriers: PhaseBarrierDef[];
  movableCubes: MovableCubeDef[];
  collectibles: CollectibleDef[];
  checkpoints: CheckpointDef[];
  props: WorldPropDef[];
  areas: string[];
}

export interface CosmeticItem {
  id: string;
  name: string;
  slot: 'skin' | 'helmet' | 'backpack' | 'trail' | 'hoverboard';
  description: string;
  costShards: number;
  costPrisms: number;
  primaryColor: string;
  accentColor: string;
  emissiveColor: string;
}

export interface MissionDef {
  id: string;
  worldId: WorldId | 'any';
  category: 'Exploration' | 'Parkour' | 'Racing' | 'Physics' | 'Collection';
  name: string;
  description: string;
  target: number;
  rewardShards: number;
  rewardXp: number;
  difficulty: 'Starter' | 'Skilled' | 'Master';
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  rewardShards: number;
  icon: string;
}

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  jump: string;
  sprint: string;
  slide: string;
  interact: string;
  pulse: string;
  gravity: string;
  dash: string;
  timeBubble: string;
  bridge: string;
  hoverboard: string;
  pause: string;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  cameraSensitivity: number;
  showMobileControls: 'auto' | 'always' | 'off';
  keyBindings: KeyBindings;
}

export interface EquippedCosmetics {
  skin: string;
  helmet: string;
  backpack: string;
  trail: string;
  hoverboard: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  category: 'parkour' | 'race' | 'tricks' | 'collectibles';
  worldId: WorldId;
  score: number;
  timeSec?: number;
  isSelf?: boolean;
}

export interface PlayerProfile {
  playerId: string;
  displayName: string;
  authMode: 'guest' | 'eosen' | 'cloud';
  level: number;
  xp: number;
  riftShards: number;
  prismFragments: number;
  unlockedWorlds: WorldId[];
  completedWorlds: WorldId[];
  unlockedCosmetics: string[];
  equipped: EquippedCosmetics;
  collectedIds: string[];
  discoveredAreas: string[];
  completedMissions: string[];
  unlockedAchievements: string[];
  usedAbilities: AbilityId[];
  bestRaceTimes: Partial<Record<WorldId, number>>;
  bestParkourTimes: Partial<Record<WorldId, number>>;
  bestTrickScore: number;
  lastCheckpointByWorld: Partial<Record<WorldId, { id: string; name: string; x: number; y: number; z: number }>>;
  settings: GameSettings;
  updatedAt: number;
}

export interface AbilityCooldownSnapshot {
  id: AbilityId;
  remaining: number;
  maxCooldown: number;
  activeRemaining: number;
  activeMax: number;
}

export interface HudSnapshot {
  screen: GameScreenState;
  worldId: WorldId;
  worldName: string;
  areaName: string;
  checkpointName: string;
  animState: AnimationState;
  speed: number;
  isGrounded: boolean;
  isWallRunning: boolean;
  isGrinding: boolean;
  isHoverboarding: boolean;
  gravityDir: 1 | -1;
  hoverTrickScore: number;
  hoverComboCount: number;
  hoverLastTrickLabel: string;
  timeBubbleActive: boolean;
  abilities: AbilityCooldownSnapshot[];
  activeMission: {
    id: string;
    name: string;
    description: string;
    progress: number;
    target: number;
  } | null;
  raceState: {
    active: boolean;
    elapsedSec: number;
    targetTimeSec: number;
    ringIndex: number;
    totalRings: number;
  };
  runTimeSec: number;
  runShards: number;
  runPrisms: number;
  tutorialHint: string | null;
  toastMessage: string | null;
  interactPrompt: string | null;
  victoryStats: {
    worldName: string;
    clearTimeSec: number;
    shardsEarned: number;
    trickBest: number;
    xpEarned: number;
    nextWorldUnlocked: WorldId | null;
  } | null;
  saveStatus: 'saved' | 'saving' | 'offline';
}
