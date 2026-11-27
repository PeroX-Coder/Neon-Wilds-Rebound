import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardXp,
  checkWorldUnlockNext,
  createDefaultProfile,
  evaluateMissions,
  recordAbilityUse,
  unlockAndEquipCosmetic,
} from './ProgressionSystem';

test('awardXp levels up player and carries remainder XP', () => {
  const p = createDefaultProfile();
  const res = awardXp(p, 150);
  assert.equal(res.leveledUp, true);
  assert.equal(p.level, 2);
  assert.equal(p.xp, 30);
});

test('unlockAndEquipCosmetic validates shard and prism costs before equipping', () => {
  const p = createDefaultProfile();
  const fail = unlockAndEquipCosmetic(p, 'skin_dream_pink');
  assert.equal(fail.success, false);
  assert.equal(p.equipped.skin, 'skin_nova_classic');

  p.riftShards = 15;
  const ok = unlockAndEquipCosmetic(p, 'skin_dream_pink');
  assert.equal(ok.success, true);
  assert.equal(p.riftShards, 3);
  assert.equal(p.equipped.skin, 'skin_dream_pink');
  assert.ok(p.unlockedCosmetics.includes('skin_dream_pink'));
});

test('recordAbilityUse unlocks Rift Master achievement once all 5 abilities are used', () => {
  const p = createDefaultProfile();
  assert.equal(recordAbilityUse(p, 'pulse'), null);
  assert.equal(recordAbilityUse(p, 'gravity'), null);
  assert.equal(recordAbilityUse(p, 'dash'), null);
  assert.equal(recordAbilityUse(p, 'timeBubble'), null);
  const ach = recordAbilityUse(p, 'bridge');
  assert.ok(ach !== null);
  assert.equal(ach!.id, 'ach_rift_master');
  assert.ok(p.riftShards >= 15);
});

test('evaluateMissions completes shard mission and awards shards + XP', () => {
  const p = createDefaultProfile();
  for (let i = 1; i <= 8; i++) {
    p.collectedIds.push(`cb_shard_${i}`);
  }
  const done = evaluateMissions(p);
  assert.ok(done.some((m) => m.id === 'm_cloudbreak_shards'));
  assert.ok(p.completedMissions.includes('m_cloudbreak_shards'));
  assert.ok(p.riftShards >= 10);
});

test('checkWorldUnlockNext unlocks Prism Jungle after Cloudbreak Isles', () => {
  const p = createDefaultProfile();
  const unlocked = checkWorldUnlockNext('cloudbreak', p);
  assert.equal(unlocked, 'prism');
  assert.ok(p.unlockedWorlds.includes('prism'));
});
