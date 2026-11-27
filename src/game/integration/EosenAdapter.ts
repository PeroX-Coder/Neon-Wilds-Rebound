import {
  PlatformAdapter,
  PlatformLaunchContext,
  PlatformSubmissionResult,
  ScoreSubmissionPayload,
} from './PlatformAdapter';
import { LeaderboardEntry, WorldId } from '../types';

/**
 * EosenAdapter: Integration-ready platform adapter for Eosen publishing.
 * Reads launch parameters if launched inside an Eosen host frame, preserves
 * player/session IDs, and falls back transparently to local standalone mode
 * when no live Eosen SDK or credentials are injected.
 */
export class EosenAdapter implements PlatformAdapter {
  readonly adapterName = 'Eosen Integration Adapter (Standalone Dev Mode)';
  readonly isConnected = false;

  private context: PlatformLaunchContext = {
    isExternalPlatform: false,
    platformName: 'Standalone Browser',
    sessionId: null,
    playerId: null,
    playerName: null,
  };

  async initialize(): Promise<PlatformLaunchContext> {
    if (typeof window === 'undefined') return this.context;

    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('eosen_session');
    const playerId = params.get('eosen_player');
    const playerName = params.get('eosen_name');
    const worldParam = params.get('world') as WorldId | null;
    const validWorlds: WorldId[] = ['cloudbreak', 'prism', 'chromatic', 'abyss'];

    const hasEosenParams = Boolean(sessionId || playerId);

    this.context = {
      isExternalPlatform: hasEosenParams,
      platformName: hasEosenParams ? 'Eosen (Dev Preview Mode)' : 'Standalone Browser',
      sessionId,
      playerId,
      playerName,
      launchWorld: worldParam && validWorlds.includes(worldParam) ? worldParam : undefined,
    };

    return this.context;
  }

  getLaunchContext(): PlatformLaunchContext {
    return this.context;
  }

  async submitScore(_payload: ScoreSubmissionPayload): Promise<PlatformSubmissionResult> {
    // Never fabricate a remote submission when Eosen SDK credentials are absent.
    return {
      submittedToRemote: false,
      localSaved: true,
      statusMessage: 'Saved locally (Eosen remote leaderboard not connected in standalone mode).',
    };
  }

  async unlockAchievement(_achievementId: string): Promise<PlatformSubmissionResult> {
    return {
      submittedToRemote: false,
      localSaved: true,
      statusMessage: 'Achievement recorded locally (standalone mode).',
    };
  }

  async fetchLeaderboard(_category: ScoreSubmissionPayload['category']): Promise<LeaderboardEntry[]> {
    return [];
  }
}

export const platformAdapter = new EosenAdapter();
