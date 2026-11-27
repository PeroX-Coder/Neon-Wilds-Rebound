import { DEFAULT_SETTINGS, PALETTE, xpForNextLevel } from '../GameConfig';
import {
  AbilityId,
  AchievementDef,
  CosmeticItem,
  MissionDef,
  PlayerProfile,
  WorldId,
} from '../types';

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Starter unlocked
  {
    id: 'skin_nova_classic',
    name: 'Starlight Runner',
    slot: 'skin',
    description: 'Nova’s signature Dreamcore flight suit with cyan energy piping.',
    costShards: 0,
    costPrisms: 0,
    primaryColor: PALETTE.cloudWhite,
    accentColor: PALETTE.electricCyan,
    emissiveColor: PALETTE.electricCyan,
  },
  {
    id: 'helmet_visor_standard',
    name: 'Horizon Visor',
    slot: 'helmet',
    description: 'Rounded panoramic exploration helmet with twin cyan antennae.',
    costShards: 0,
    costPrisms: 0,
    primaryColor: PALETTE.cloudWhite,
    accentColor: PALETTE.deepMidnight,
    emissiveColor: PALETTE.electricCyan,
  },
  {
    id: 'pack_rift_mk1',
    name: 'Rift Core Mk.I',
    slot: 'backpack',
    description: 'Standard dual-ring stabilizer housing a resonant Rift crystal.',
    costShards: 0,
    costPrisms: 0,
    primaryColor: '#26284A',
    accentColor: PALETTE.electricCyan,
    emissiveColor: PALETTE.electricCyan,
  },
  {
    id: 'trail_cyan_stream',
    name: 'Ion Ribbon',
    slot: 'trail',
    description: 'Crisp electric-cyan slipstream particles.',
    costShards: 0,
    costPrisms: 0,
    primaryColor: PALETTE.electricCyan,
    accentColor: PALETTE.cloudWhite,
    emissiveColor: PALETTE.electricCyan,
  },
  {
    id: 'board_sky_glider',
    name: 'Cloudbreak Skimmer',
    slot: 'hoverboard',
    description: 'Agile twin-thruster toybox hoverboard built for floating islands.',
    costShards: 0,
    costPrisms: 0,
    primaryColor: PALETTE.electricCyan,
    accentColor: PALETTE.solarOrange,
    emissiveColor: PALETTE.electricCyan,
  },

  // 10+ Unlockable Visual Customization Items
  {
    id: 'skin_dream_pink',
    name: 'Bubblegum Vanguard',
    slot: 'skin',
    description: 'Dream Pink racing suit trimmed with Sunshine Yellow plating.',
    costShards: 12,
    costPrisms: 0,
    primaryColor: PALETTE.dreamPink,
    accentColor: PALETTE.sunshineYellow,
    emissiveColor: PALETTE.dreamPink,
  },
  {
    id: 'skin_solar_flare',
    name: 'Solaris Voyager',
    slot: 'skin',
    description: 'High-contrast Solar Orange shell engineered for sky races.',
    costShards: 22,
    costPrisms: 1,
    primaryColor: PALETTE.solarOrange,
    accentColor: PALETTE.cloudWhite,
    emissiveColor: PALETTE.sunshineYellow,
  },
  {
    id: 'skin_abyss_violet',
    name: 'Astral Prism Suit',
    slot: 'skin',
    description: 'Deep Midnight weave infused with Crystal Violet luminescence.',
    costShards: 35,
    costPrisms: 2,
    primaryColor: '#26214E',
    accentColor: PALETTE.crystalViolet,
    emissiveColor: PALETTE.mintGreen,
  },
  {
    id: 'helmet_neko_crest',
    name: 'Chromatic Crest Helm',
    slot: 'helmet',
    description: 'Futuristic swept-fin helmet popular in Chromatic City.',
    costShards: 15,
    costPrisms: 1,
    primaryColor: PALETTE.dreamPink,
    accentColor: PALETTE.cloudWhite,
    emissiveColor: PALETTE.sunshineYellow,
  },
  {
    id: 'helmet_prism_dome',
    name: 'Prism Halo Dome',
    slot: 'helmet',
    description: 'Iridescent mint-tinted dome with floating orbital halo.',
    costShards: 28,
    costPrisms: 2,
    primaryColor: PALETTE.mintGreen,
    accentColor: PALETTE.crystalViolet,
    emissiveColor: PALETTE.mintGreen,
  },
  {
    id: 'pack_chrono_wing',
    name: 'Chrono-Wing Core',
    slot: 'backpack',
    description: 'Twin-fin Mint Green Rift stabilizer with glowing vortex ring.',
    costShards: 20,
    costPrisms: 1,
    primaryColor: '#1E2A4A',
    accentColor: PALETTE.mintGreen,
    emissiveColor: PALETTE.mintGreen,
  },
  {
    id: 'pack_solar_reactor',
    name: 'Helios Reactor Pack',
    slot: 'backpack',
    description: 'Superheated Solar Orange & Pink dual-turbine Rift Core.',
    costShards: 32,
    costPrisms: 2,
    primaryColor: '#3A1F3D',
    accentColor: PALETTE.solarOrange,
    emissiveColor: PALETTE.dreamPink,
  },
  {
    id: 'trail_starburst_pink',
    name: 'Starburst Dream Trail',
    slot: 'trail',
    description: 'Radiant Dream Pink & Sunshine Yellow spark cascade.',
    costShards: 10,
    costPrisms: 1,
    primaryColor: PALETTE.dreamPink,
    accentColor: PALETTE.sunshineYellow,
    emissiveColor: PALETTE.dreamPink,
  },
  {
    id: 'trail_mint_aurora',
    name: 'Mint Aurora Wake',
    slot: 'trail',
    description: 'Silky Mint Green bioluminescent spore wake.',
    costShards: 18,
    costPrisms: 1,
    primaryColor: PALETTE.mintGreen,
    accentColor: PALETTE.electricCyan,
    emissiveColor: PALETTE.mintGreen,
  },
  {
    id: 'board_neon_viper',
    name: 'Chromatic Hyperdeck',
    slot: 'hoverboard',
    description: 'Sleek pink-and-violet street deck tuned for rooftop rails.',
    costShards: 18,
    costPrisms: 1,
    primaryColor: PALETTE.dreamPink,
    accentColor: PALETTE.crystalViolet,
    emissiveColor: PALETTE.dreamPink,
  },
  {
    id: 'board_prism_comet',
    name: 'Prism Comet Board',
    slot: 'hoverboard',
    description: 'Crystalline mint & gold deck forged in the Crystal Abyss.',
    costShards: 30,
    costPrisms: 2,
    primaryColor: PALETTE.mintGreen,
    accentColor: PALETTE.sunshineYellow,
    emissiveColor: PALETTE.mintGreen,
  },
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_cloudbreak_shards',
    worldId: 'cloudbreak',
    category: 'Collection',
    name: 'Sky Shard Sweep',
    description: 'Collect 8 Rift Shards across Cloudbreak Isles.',
    target: 8,
    rewardShards: 10,
    rewardXp: 120,
    difficulty: 'Starter',
  },
  {
    id: 'm_cloudbreak_areas',
    worldId: 'cloudbreak',
    category: 'Exploration',
    name: 'Isle Cartographer',
    description: 'Discover all 5 regions of Cloudbreak Isles.',
    target: 5,
    rewardShards: 15,
    rewardXp: 160,
    difficulty: 'Starter',
  },
  {
    id: 'm_cloudbreak_race',
    worldId: 'cloudbreak',
    category: 'Racing',
    name: 'Wind Valley Time Trial',
    description: 'Clear the Cloudbreak Hoverboard Ring Course.',
    target: 1,
    rewardShards: 18,
    rewardXp: 180,
    difficulty: 'Skilled',
  },
  {
    id: 'm_cloudbreak_gravity',
    worldId: 'cloudbreak',
    category: 'Physics',
    name: 'Inverted Sanctum',
    description: 'Activate the Ancient Rift Temple switch and reach Skyfall Summit.',
    target: 1,
    rewardShards: 20,
    rewardXp: 220,
    difficulty: 'Skilled',
  },
  {
    id: 'm_prism_shards',
    worldId: 'prism',
    category: 'Collection',
    name: 'Sporelight Harvest',
    description: 'Collect 8 Rift Shards in Prism Jungle.',
    target: 8,
    rewardShards: 14,
    rewardXp: 160,
    difficulty: 'Starter',
  },
  {
    id: 'm_prism_complete',
    worldId: 'prism',
    category: 'Parkour',
    name: 'Canopy Ascent',
    description: 'Bounce and swing to the Prism Jungle Rift Portal.',
    target: 1,
    rewardShards: 22,
    rewardXp: 240,
    difficulty: 'Skilled',
  },
  {
    id: 'm_chromatic_tricks',
    worldId: 'chromatic',
    category: 'Racing',
    name: 'Skyline Stunt Ace',
    description: 'Score 1,200+ points in a hoverboard trick combo.',
    target: 1,
    rewardShards: 22,
    rewardXp: 240,
    difficulty: 'Skilled',
  },
  {
    id: 'm_chromatic_complete',
    worldId: 'chromatic',
    category: 'Parkour',
    name: 'Neon Spire Dash',
    description: 'Wall-run and rail-grind to the Chromatic City Portal.',
    target: 1,
    rewardShards: 25,
    rewardXp: 280,
    difficulty: 'Master',
  },
  {
    id: 'm_abyss_complete',
    worldId: 'abyss',
    category: 'Physics',
    name: 'Heart of the Rift',
    description: 'Master Time Bubbles and Gravity Shifts to reach the Abyssal Portal.',
    target: 1,
    rewardShards: 35,
    rewardXp: 400,
    difficulty: 'Master',
  },
  {
    id: 'm_any_prisms',
    worldId: 'any',
    category: 'Collection',
    name: 'Prism Seeker',
    description: 'Find 4 rare Prism Fragments across any worlds.',
    target: 4,
    rewardShards: 25,
    rewardXp: 260,
    difficulty: 'Skilled',
  },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_steps',
    name: 'First Steps',
    description: 'Reach your first Rift Anchor checkpoint in Cloudbreak Isles.',
    rewardShards: 5,
    icon: 'Compass',
  },
  {
    id: 'ach_sky_explorer',
    name: 'Sky Explorer',
    description: 'Discover all 5 interconnected areas in Cloudbreak Isles.',
    rewardShards: 12,
    icon: 'Map',
  },
  {
    id: 'ach_rift_master',
    name: 'Rift Master',
    description: 'Activate all 5 Rift Core abilities at least once.',
    rewardShards: 15,
    icon: 'Sparkles',
  },
  {
    id: 'ach_speed_demon',
    name: 'Speed Demon',
    description: 'Finish a Hoverboard Ring Trial under the target time.',
    rewardShards: 15,
    icon: 'Zap',
  },
  {
    id: 'ach_crystal_hunter',
    name: 'Crystal Hunter',
    description: 'Discover 3 rare Prism Fragments.',
    rewardShards: 15,
    icon: 'Gem',
  },
  {
    id: 'ach_gravity_defier',
    name: 'Gravity Defier',
    description: 'Invert gravity and land safely on a ceiling platform.',
    rewardShards: 10,
    icon: 'ArrowUpDown',
  },
  {
    id: 'ach_perfect_landing',
    name: 'Perfect Landing',
    description: 'Land a clean multi-trick hoverboard combination.',
    rewardShards: 12,
    icon: 'Award',
  },
  {
    id: 'ach_secret_seeker',
    name: 'Secret Seeker',
    description: 'Uncover a Lost Memory lore relic hidden in the wilds.',
    rewardShards: 10,
    icon: 'BookOpen',
  },
];

export function createDefaultProfile(playerId = 'player-1', displayName = 'Player'): PlayerProfile {
  return {
    playerId,
    displayName,
    authMode: 'guest',
    level: 1,
    xp: 0,
    riftShards: 0,
    prismFragments: 0,
    unlockedWorlds: ['cloudbreak'],
    completedWorlds: [],
    unlockedCosmetics: [
      'skin_nova_classic',
      'helmet_visor_standard',
      'pack_rift_mk1',
      'trail_cyan_stream',
      'board_sky_glider',
    ],
    equipped: {
      skin: 'skin_nova_classic',
      helmet: 'helmet_visor_standard',
      backpack: 'pack_rift_mk1',
      trail: 'trail_cyan_stream',
      hoverboard: 'board_sky_glider',
    },
    collectedIds: [],
    discoveredAreas: ['Arrival Island'],
    completedMissions: [],
    unlockedAchievements: [],
    usedAbilities: [],
    bestRaceTimes: {},
    bestParkourTimes: {},
    bestTrickScore: 0,
    lastCheckpointByWorld: {},
    settings: {
      ...DEFAULT_SETTINGS,
      keyBindings: { ...DEFAULT_SETTINGS.keyBindings },
    },
    updatedAt: Date.now(),
  };
}

export function awardXp(profile: PlayerProfile, amount: number): { leveledUp: boolean; newLevel: number } {
  let xp = profile.xp + Math.max(0, Math.round(amount));
  let level = profile.level;
  let leveledUp = false;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
  }
  profile.xp = xp;
  profile.level = level;
  return { leveledUp, newLevel: level };
}

export function canUnlockCosmetic(profile: PlayerProfile, itemId: string): { ok: boolean; reason?: string } {
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item) return { ok: false, reason: 'Item not found' };
  if (profile.unlockedCosmetics.includes(itemId)) return { ok: true };
  if (profile.riftShards < item.costShards) return { ok: false, reason: `Need ${item.costShards} Rift Shards` };
  if (profile.prismFragments < item.costPrisms) return { ok: false, reason: `Need ${item.costPrisms} Prism Fragments` };
  return { ok: true };
}

export function unlockAndEquipCosmetic(profile: PlayerProfile, itemId: string): { success: boolean; message: string } {
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item) return { success: false, message: 'Cosmetic item does not exist.' };
  if (!profile.unlockedCosmetics.includes(itemId)) {
    const check = canUnlockCosmetic(profile, itemId);
    if (!check.ok) return { success: false, message: check.reason ?? 'Cannot unlock' };
    profile.riftShards -= item.costShards;
    profile.prismFragments -= item.costPrisms;
    profile.unlockedCosmetics.push(itemId);
  }
  profile.equipped[item.slot] = itemId;
  profile.updatedAt = Date.now();
  return { success: true, message: `Equipped ${item.name}` };
}

export function getCosmeticColors(profile: PlayerProfile) {
  const find = (id: string) => COSMETIC_CATALOG.find((c) => c.id === id) ?? COSMETIC_CATALOG[0];
  return {
    skin: find(profile.equipped.skin),
    helmet: find(profile.equipped.helmet),
    backpack: find(profile.equipped.backpack),
    trail: find(profile.equipped.trail),
    hoverboard: find(profile.equipped.hoverboard),
  };
}

export function unlockAchievement(profile: PlayerProfile, achievementId: string): AchievementDef | null {
  if (profile.unlockedAchievements.includes(achievementId)) return null;
  const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!ach) return null;
  profile.unlockedAchievements.push(achievementId);
  profile.riftShards += ach.rewardShards;
  awardXp(profile, 80);
  profile.updatedAt = Date.now();
  return ach;
}

export function recordAbilityUse(profile: PlayerProfile, ability: AbilityId): AchievementDef | null {
  if (!profile.usedAbilities.includes(ability)) {
    profile.usedAbilities.push(ability);
  }
  if (profile.usedAbilities.length >= 5) {
    return unlockAchievement(profile, 'ach_rift_master');
  }
  return null;
}

export function checkWorldUnlockNext(completedWorld: WorldId, profile: PlayerProfile): WorldId | null {
  if (!profile.completedWorlds.includes(completedWorld)) {
    profile.completedWorlds.push(completedWorld);
  }
  const order: WorldId[] = ['cloudbreak', 'prism', 'chromatic', 'abyss'];
  const idx = order.indexOf(completedWorld);
  if (idx >= 0 && idx + 1 < order.length) {
    const nextWorld = order[idx + 1];
    if (!profile.unlockedWorlds.includes(nextWorld)) {
      profile.unlockedWorlds.push(nextWorld);
      return nextWorld;
    }
  }
  return null;
}

export function getMissionProgress(profile: PlayerProfile, mission: MissionDef): number {
  if (profile.completedMissions.includes(mission.id)) return mission.target;
  switch (mission.id) {
    case 'm_cloudbreak_shards':
      return profile.collectedIds.filter((id) => id.startsWith('cb_shard_')).length;
    case 'm_cloudbreak_areas':
      return profile.discoveredAreas.filter((a) =>
        ['Arrival Island', 'Floating Garden', 'Wind Tunnel Valley', 'Ancient Rift Temple', 'Skyfall Summit'].includes(a),
      ).length;
    case 'm_cloudbreak_race':
      return profile.bestRaceTimes.cloudbreak !== undefined ? 1 : 0;
    case 'm_cloudbreak_gravity':
      return profile.completedWorlds.includes('cloudbreak') ? 1 : 0;
    case 'm_prism_shards':
      return profile.collectedIds.filter((id) => id.startsWith('pj_shard_')).length;
    case 'm_prism_complete':
      return profile.completedWorlds.includes('prism') ? 1 : 0;
    case 'm_chromatic_tricks':
      return profile.bestTrickScore >= 1200 ? 1 : 0;
    case 'm_chromatic_complete':
      return profile.completedWorlds.includes('chromatic') ? 1 : 0;
    case 'm_abyss_complete':
      return profile.completedWorlds.includes('abyss') ? 1 : 0;
    case 'm_any_prisms':
      return profile.prismFragments;
    default:
      return 0;
  }
}

export function evaluateMissions(profile: PlayerProfile): MissionDef[] {
  const newlyCompleted: MissionDef[] = [];
  for (const m of MISSIONS) {
    if (profile.completedMissions.includes(m.id)) continue;
    const progress = getMissionProgress(profile, m);
    if (progress >= m.target) {
      profile.completedMissions.push(m.id);
      profile.riftShards += m.rewardShards;
      awardXp(profile, m.rewardXp);
      newlyCompleted.push(m);
    }
  }
  return newlyCompleted;
}
