import { LeaderboardEntry, WorldId } from '../types';

export interface PlatformLaunchContext {
  isExternalPlatform: boolean;
  platformName: string;
  sessionId: string | null;
  playerId: string | null;
  playerName: string | null;
  launchWorld?: WorldId;
}

export interface ScoreSubmissionPayload {
  category: 'parkour' | 'race' | 'tricks' | 'collectibles';
  worldId: WorldId;
  score: number;
  timeSec?: number;
}

export interface PlatformSubmissionResult {
  submittedToRemote: boolean;
  localSaved: boolean;
  statusMessage: string;
}

export interface PlatformAdapter {
  readonly adapterName: string;
  readonly isConnected: boolean;
  initialize(): Promise<PlatformLaunchContext>;
  submitScore(payload: ScoreSubmissionPayload): Promise<PlatformSubmissionResult>;
  unlockAchievement(achievementId: string): Promise<PlatformSubmissionResult>;
  fetchLeaderboard(category: ScoreSubmissionPayload['category']): Promise<LeaderboardEntry[]>;
}
