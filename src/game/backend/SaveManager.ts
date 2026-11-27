import { DEFAULT_SETTINGS } from '../GameConfig';
import { createDefaultProfile } from '../systems/ProgressionSystem';
import { LeaderboardEntry, PlayerProfile, WorldId } from '../types';

const PROFILE_STORAGE_KEY = 'neon_wilds_riftbound_profile_v1';
const LEADERBOARD_STORAGE_KEY = 'neon_wilds_riftbound_local_scores_v1';

export class SaveManager {
  loadProfile(overridePlayerId?: string | null, overrideName?: string | null): PlayerProfile {
    const fallback = createDefaultProfile(
      overridePlayerId || 'player-1',
      overrideName || 'Player',
    );
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
      const rawName = parsed.displayName === 'Nova Runner' ? 'Player' : parsed.displayName;
      const merged: PlayerProfile = {
        ...fallback,
        ...parsed,
        playerId: overridePlayerId || parsed.playerId || fallback.playerId,
        displayName: overrideName || rawName || fallback.displayName,
        equipped: {
          ...fallback.equipped,
          ...(parsed.equipped || {}),
        },
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
          keyBindings: {
            ...DEFAULT_SETTINGS.keyBindings,
            ...(parsed.settings?.keyBindings || {}),
          },
        },
        unlockedWorlds: Array.isArray(parsed.unlockedWorlds) && parsed.unlockedWorlds.length > 0
          ? parsed.unlockedWorlds
          : ['cloudbreak'],
        unlockedCosmetics: Array.isArray(parsed.unlockedCosmetics) && parsed.unlockedCosmetics.length > 0
          ? Array.from(new Set([...fallback.unlockedCosmetics, ...parsed.unlockedCosmetics]))
          : fallback.unlockedCosmetics,
      };
      return merged;
    } catch {
      return fallback;
    }
  }

  saveProfile(profile: PlayerProfile): boolean {
    if (typeof window === 'undefined') return false;
    try {
      const existingRaw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (existingRaw) {
        const existing = JSON.parse(existingRaw) as Partial<PlayerProfile>;
        if (existing.updatedAt && existing.updatedAt > profile.updatedAt + 1000) {
          // Guard against overwriting newer save with stale snapshot
          return false;
        }
      }
      profile.updatedAt = Date.now();
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      return true;
    } catch {
      return false;
    }
  }

  resetProfile(): PlayerProfile {
    const fresh = createDefaultProfile();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(fresh));
        window.localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
      } catch {
        // ignore storage quota errors
      }
    }
    return fresh;
  }

  recordLocalLeaderboardScore(
    profile: PlayerProfile,
    category: LeaderboardEntry['category'],
    worldId: WorldId,
    score: number,
    timeSec?: number,
  ): void {
    if (typeof window === 'undefined') return;
    try {
      const current = this.getLocalPersonalEntries();
      const entry: LeaderboardEntry = {
        id: `self_${category}_${worldId}_${Date.now()}`,
        playerName: profile.displayName.trim() || 'Player',
        category,
        worldId,
        score: Math.round(score),
        timeSec,
        isSelf: true,
      };
      const updated = [entry, ...current].slice(0, 30);
      window.localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }

  getLocalPersonalEntries(): LeaderboardEntry[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(LEADERBOARD_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((e) => e && !(e as { isDemo?: boolean }).isDemo);
    } catch {
      return [];
    }
  }

  getLeaderboard(category: LeaderboardEntry['category'], worldFilter: WorldId | 'all' = 'all'): LeaderboardEntry[] {
    const list = this.getLocalPersonalEntries().filter(
      (e) => e.category === category && (worldFilter === 'all' || e.worldId === worldFilter),
    );

    return list.sort((a, b) => {
      if (category === 'race' || category === 'parkour') {
        return (a.timeSec ?? 9999) - (b.timeSec ?? 9999);
      }
      return b.score - a.score;
    });
  }
}

export const saveManager = new SaveManager();
