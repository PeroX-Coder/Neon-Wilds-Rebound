import test from 'node:test';
import assert from 'node:assert/strict';
import { SaveManager } from './SaveManager';

test('SaveManager defaults to neutral Player name with zero mock leaderboard entries', () => {
  const manager = new SaveManager();
  const profile = manager.loadProfile();
  assert.equal(profile.displayName, 'Player');
  assert.deepEqual(manager.getLeaderboard('race'), []);
  assert.deepEqual(manager.getLeaderboard('parkour'), []);
  assert.deepEqual(manager.getLeaderboard('tricks'), []);
});

test('SaveManager filters out any legacy mock/demo leaderboard records from localStorage', () => {
  const storage = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v);
      },
      removeItem: (k: string) => {
        storage.delete(k);
      },
    },
  };

  try {
    storage.set(
      'neon_wilds_riftbound_local_scores_v1',
      JSON.stringify([
        { id: 'demo_1', playerName: 'AriaDrift', category: 'race', worldId: 'cloudbreak', score: 2450, timeSec: 21.4, isDemo: true },
        { id: 'self_1', playerName: 'Player', category: 'race', worldId: 'cloudbreak', score: 2500, timeSec: 20.1, isSelf: true },
      ]),
    );
    storage.set(
      'neon_wilds_riftbound_profile_v1',
      JSON.stringify({ displayName: 'Nova Runner' }),
    );

    const manager = new SaveManager();
    const profile = manager.loadProfile();
    assert.equal(profile.displayName, 'Player');

    const entries = manager.getLeaderboard('race');
    assert.equal(entries.length, 1);
    assert.equal(entries[0].id, 'self_1');
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
