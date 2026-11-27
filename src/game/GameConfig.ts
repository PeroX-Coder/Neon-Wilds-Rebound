import { GameSettings, GraphicsQuality, KeyBindings, WorldId } from './types';

export const PALETTE = {
  electricCyan: '#35E9FF',
  dreamPink: '#FF73C8',
  solarOrange: '#FFAA45',
  crystalViolet: '#9D78FF',
  mintGreen: '#74F5C1',
  sunshineYellow: '#FFE36B',
  cloudWhite: '#F5F4FF',
  deepMidnight: '#17172D',
} as const;

export const PHYSICS_CONFIG = {
  gravity: 28,
  walkSpeed: 7.5,
  runSpeed: 10.5,
  sprintSpeed: 14.8,
  slideSpeed: 17.2,
  slideDuration: 0.65,
  rollDuration: 0.45,
  jumpVelocity: 12.2,
  doubleJumpVelocity: 11.2,
  coyoteTime: 0.12,
  jumpBufferTime: 0.13,
  airAcceleration: 24,
  groundAcceleration: 58,
  groundFriction: 14,
  wallRunGravityScale: 0.25,
  wallRunMinSpeed: 6.5,
  wallJumpUp: 11.5,
  wallJumpAway: 11.0,
  hoverBaseSpeed: 17.5,
  hoverBoostSpeed: 24.5,
  hoverTurnRate: 2.8,
  hoverJumpVelocity: 13.0,
  playerRadius: 0.42,
  playerHeight: 1.7,
} as const;

export const ABILITY_CONFIG = {
  pulse: {
    name: 'Rift Pulse',
    keyLabel: 'Q',
    cooldown: 2.5,
    duration: 0.6,
    radius: 12.5,
    color: PALETTE.electricCyan,
    description: 'Shockwave pushes cubes, flips switches & reveals hidden paths',
  },
  gravity: {
    name: 'Gravity Shift',
    keyLabel: 'R',
    cooldown: 6.5,
    duration: 5.5,
    color: PALETTE.crystalViolet,
    description: 'Invert gravity to walk on Rift ceilings & reach sky platforms',
  },
  dash: {
    name: 'Phase Dash',
    keyLabel: 'F',
    cooldown: 2.8,
    duration: 0.26,
    speed: 29,
    color: PALETTE.dreamPink,
    description: 'Burst forward and phase cleanly through pink Rift Barriers',
  },
  timeBubble: {
    name: 'Time Bubble',
    keyLabel: 'T',
    cooldown: 7.5,
    duration: 5.0,
    radius: 13,
    timeScale: 0.22,
    color: PALETTE.mintGreen,
    description: 'Slow moving platforms and hazards inside a temporal dome',
  },
  bridge: {
    name: 'Rift Bridge',
    keyLabel: 'G',
    cooldown: 5.0,
    duration: 7.5,
    length: 7.2,
    width: 3.0,
    color: PALETTE.solarOrange,
    description: 'Materialize a solid glowing sky-bridge ahead of Nova',
  },
} as const;

export const DEFAULT_KEYBINDINGS: KeyBindings = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  slide: 'ControlLeft',
  interact: 'KeyE',
  pulse: 'KeyQ',
  gravity: 'KeyR',
  dash: 'KeyF',
  timeBubble: 'KeyT',
  bridge: 'KeyG',
  hoverboard: 'KeyB',
  pause: 'Escape',
};

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  masterVolume: 0.8,
  musicVolume: 0.55,
  sfxVolume: 0.85,
  muted: false,
  cameraSensitivity: 1.0,
  showMobileControls: 'auto',
  keyBindings: { ...DEFAULT_KEYBINDINGS },
};

export const GRAPHICS_PRESETS: Record<
  GraphicsQuality,
  {
    pixelRatioCap: number;
    shadows: boolean;
    bloom: boolean;
    particleMultiplier: number;
    envDetail: number;
  }
> = {
  low: { pixelRatioCap: 1.0, shadows: false, bloom: false, particleMultiplier: 0.35, envDetail: 0.5 },
  medium: { pixelRatioCap: 1.25, shadows: true, bloom: false, particleMultiplier: 0.65, envDetail: 0.75 },
  high: { pixelRatioCap: 1.75, shadows: true, bloom: true, particleMultiplier: 1.0, envDetail: 1.0 },
  ultra: { pixelRatioCap: 2.0, shadows: true, bloom: true, particleMultiplier: 1.4, envDetail: 1.0 },
};

export const LOADING_TIPS = [
  'Momentum is your best friend — sprint before jumping to clear wide sky gaps.',
  'Look beyond the obvious path: secret caves hide beneath floating islands.',
  'The Rift Core can invert gravity [R] to walk across glowing Violet ceilings.',
  'Press [Q] for Rift Pulse to trigger ancient switches and reveal hidden bridges.',
  'Spawn a Time Bubble [T] to slow down fast-moving platforms and laser gates.',
  'Hold [B] or tap Hoverboard to ride rails, hit ramps, and chain air flips!',
  'Phase Dash [F] lets Nova slip safely through shimmering Pink Rift Barriers.',
];

export const WORLD_ORDER: WorldId[] = ['cloudbreak', 'prism', 'chromatic', 'abyss'];

export function xpForNextLevel(level: number): number {
  return Math.round(120 + (level - 1) * 85 + Math.pow(level - 1, 1.35) * 30);
}
