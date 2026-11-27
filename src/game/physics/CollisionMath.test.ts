import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advancePlatformState,
  calculateHoverboardTrickScore,
  computeJumpVelocity,
  PlatformRuntimeState,
  resolvePlayerCollisions,
} from './CollisionMath';
import { PlatformDef } from '../types';

function makeRuntimePlat(def: PlatformDef): PlatformRuntimeState {
  return {
    def,
    x: def.x,
    y: def.y,
    z: def.z,
    dx: 0,
    dy: 0,
    dz: 0,
    active: !def.hiddenUntilSwitchId,
    localTime: 0,
  };
}

test('player lands cleanly on solid platform under normal gravity', () => {
  const plat = makeRuntimePlat({
    id: 'p1',
    x: 0,
    y: 0,
    z: 0,
    w: 10,
    h: 1,
    d: 10,
    style: 'grass',
  });
  const res = resolvePlayerCollisions(
    { x: 0, y: 0.42, z: 0 },
    { x: 0, y: -4, z: 0 },
    0.42,
    1.7,
    1,
    [plat],
    false,
    [],
  );
  assert.equal(res.grounded, true);
  assert.equal(res.y, 0.5);
  assert.equal(res.vy, 0);
  assert.equal(res.groundPlatformId, 'p1');
});

test('bounce pad launches player upward instead of sticking', () => {
  const bouncePlat = makeRuntimePlat({
    id: 'b1',
    x: 0,
    y: 0,
    z: 0,
    w: 4,
    h: 1,
    d: 4,
    style: 'mushroom',
    bounceForce: 21,
  });
  const res = resolvePlayerCollisions(
    { x: 0, y: 0.45, z: 0 },
    { x: 0, y: -3, z: 0 },
    0.42,
    1.7,
    1,
    [bouncePlat],
    false,
    [],
  );
  assert.equal(res.grounded, false);
  assert.equal(res.bounceTriggered, 21);
  assert.equal(res.vy, 21);
});

test('inverted gravity lets player stand on underside of ceiling platform', () => {
  const ceiling = makeRuntimePlat({
    id: 'c1',
    x: 0,
    y: 8,
    z: 0,
    w: 10,
    h: 1,
    d: 10,
    style: 'ceiling',
  });
  // Ceiling bottom is y = 7.5; player top is y + 1.7
  const res = resolvePlayerCollisions(
    { x: 0, y: 5.9, z: 0 },
    { x: 0, y: 4, z: 0 },
    0.42,
    1.7,
    -1,
    [ceiling],
    false,
    [],
  );
  assert.equal(res.grounded, true);
  assert.ok(Math.abs(res.y - (7.5 - 1.7)) < 1e-6);
  assert.equal(res.vy, 0);
});

test('Phase Dash allows passing through phase barriers while inactive blocks player', () => {
  const barrier = { id: 'pb1', x: 0, y: 2, z: 3, w: 6, h: 4, d: 0.6, color: '#FF73C8' };
  const blocked = resolvePlayerCollisions(
    { x: 0, y: 0.5, z: 2.5 },
    { x: 0, y: 0, z: 12 },
    0.42,
    1.7,
    1,
    [],
    false,
    [barrier],
  );
  assert.ok(blocked.z <= 2.7 - 0.42 + 0.001);
  assert.equal(blocked.vz, 0);

  const phased = resolvePlayerCollisions(
    { x: 0, y: 0.5, z: 2.5 },
    { x: 0, y: 0, z: 25 },
    0.42,
    1.7,
    1,
    [],
    true,
    [barrier],
  );
  assert.equal(phased.z, 2.5);
  assert.equal(phased.vz, 25);
});

test('Time Bubble selectively slows moving platforms inside its radius', () => {
  const fastPlat = makeRuntimePlat({
    id: 'm1',
    x: 0,
    y: 2,
    z: 0,
    w: 4,
    h: 1,
    d: 4,
    style: 'ruin',
    moveAxis: 'x',
    moveAmp: 5,
    moveSpeed: 2,
  });
  const farPlat = makeRuntimePlat({
    id: 'm2',
    x: 40,
    y: 2,
    z: 0,
    w: 4,
    h: 1,
    d: 4,
    style: 'ruin',
    moveAxis: 'x',
    moveAmp: 5,
    moveSpeed: 2,
  });
  const bubble = { x: 0, y: 2, z: 0, radius: 10, timeScale: 0.2 };
  const switches = new Set<string>();

  advancePlatformState(fastPlat, 0.5, bubble, switches);
  advancePlatformState(farPlat, 0.5, bubble, switches);

  assert.ok(Math.abs(fastPlat.localTime - 0.1) < 1e-6);
  assert.ok(Math.abs(farPlat.localTime - 0.5) < 1e-6);
});

test('hoverboard trick scoring awards combo multipliers and clean landing bonus', () => {
  const single = calculateHoverboardTrickScore({
    frontFlips: 1,
    backFlips: 0,
    barrelRolls: 0,
    spins360: 0,
    speed: 17.5,
    cleanLanding: true,
  });
  const combo = calculateHoverboardTrickScore({
    frontFlips: 1,
    backFlips: 0,
    barrelRolls: 1,
    spins360: 1,
    speed: 24,
    cleanLanding: true,
  });
  assert.ok(single.points > 200);
  assert.equal(combo.comboCount, 3);
  assert.ok(combo.points > single.points * 3);
});

test('computeJumpVelocity respects sprint boost and gravity direction', () => {
  const normal = computeJumpVelocity(false, false, 1);
  const sprinting = computeJumpVelocity(false, true, 1);
  const inverted = computeJumpVelocity(false, false, -1);
  assert.ok(sprinting > normal);
  assert.equal(inverted, -normal);
});
