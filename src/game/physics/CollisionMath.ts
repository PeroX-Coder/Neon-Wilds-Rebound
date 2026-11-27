import { ABILITY_CONFIG, PHYSICS_CONFIG } from '../GameConfig';
import { PlatformDef, Vec3 } from '../types';

export interface PlatformRuntimeState {
  def: PlatformDef;
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  active: boolean;
  localTime: number;
}

export interface BubbleZone {
  x: number;
  y: number;
  z: number;
  radius: number;
  timeScale: number;
}

export function isPointInBubble(x: number, y: number, z: number, bubble: BubbleZone | null): boolean {
  if (!bubble) return false;
  const dx = x - bubble.x;
  const dy = y - bubble.y;
  const dz = z - bubble.z;
  return dx * dx + dy * dy + dz * dz <= bubble.radius * bubble.radius;
}

export function computePlatformTransform(
  def: PlatformDef,
  localTime: number,
): { x: number; y: number; z: number } {
  if (!def.moveAxis || !def.moveAmp || !def.moveSpeed) {
    return { x: def.x, y: def.y, z: def.z };
  }
  const offset = Math.sin(localTime * def.moveSpeed + (def.movePhase ?? 0)) * def.moveAmp;
  return {
    x: def.x + (def.moveAxis === 'x' ? offset : 0),
    y: def.y + (def.moveAxis === 'y' ? offset : 0),
    z: def.z + (def.moveAxis === 'z' ? offset : 0),
  };
}

export function advancePlatformState(
  state: PlatformRuntimeState,
  dt: number,
  bubble: BubbleZone | null,
  activatedSwitches: Set<string>,
): void {
  const def = state.def;
  state.active = !def.hiddenUntilSwitchId || activatedSwitches.has(def.hiddenUntilSwitchId);
  const scale = isPointInBubble(state.x, state.y, state.z, bubble) ? bubble!.timeScale : 1;
  state.localTime += dt * scale;
  const next = computePlatformTransform(def, state.localTime);
  state.dx = next.x - state.x;
  state.dy = next.y - state.y;
  state.dz = next.z - state.z;
  state.x = next.x;
  state.y = next.y;
  state.z = next.z;
}

export function getRampSurfaceY(def: PlatformDef, platPos: Vec3, px: number, pz: number): number {
  const halfH = def.h * 0.5;
  if (def.style !== 'ramp' || !def.slopeAxis || !def.slopeAngle) {
    return platPos.y + halfH;
  }
  const rel = def.slopeAxis === 'z' ? pz - platPos.z : px - platPos.x;
  const span = def.slopeAxis === 'z' ? def.d * 0.5 : def.w * 0.5;
  const clamped = Math.max(-span, Math.min(span, rel));
  const rise = Math.tan(def.slopeAngle) * (clamped + span);
  return platPos.y - halfH + Math.max(0.1, rise);
}

export interface AabbCollisionResult {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  groundPlatformId: string | null;
  bounceTriggered: number;
  wallNormalX: number;
  wallNormalZ: number;
  ledgeGrabCandidate: boolean;
  hazardHit: boolean;
}

/**
 * Resolves player cylinder/capsule-like AABB against active platforms and barriers.
 * Supports normal gravity (gravityDir = 1, feet at y) and inverted gravity (gravityDir = -1, feet at ceiling).
 */
export function resolvePlayerCollisions(
  pos: Vec3,
  vel: Vec3,
  radius: number,
  height: number,
  gravityDir: 1 | -1,
  platforms: PlatformRuntimeState[],
  phaseDashActive: boolean,
  barriers: Array<{ id: string; x: number; y: number; z: number; w: number; h: number; d: number }>,
): AabbCollisionResult {
  let x = pos.x;
  let y = pos.y;
  let z = pos.z;
  let vx = vel.x;
  let vy = vel.y;
  let vz = vel.z;
  let grounded = false;
  let groundPlatformId: string | null = null;
  let bounceTriggered = 0;
  let wallNormalX = 0;
  let wallNormalZ = 0;
  let ledgeGrabCandidate = false;
  let hazardHit = false;

  const pBottom = y;
  const pTop = y + height;

  for (let i = 0; i < platforms.length; i++) {
    const plat = platforms[i];
    if (!plat.active) continue;
    const def = plat.def;

    const minX = plat.x - def.w * 0.5;
    const maxX = plat.x + def.w * 0.5;
    const minZ = plat.z - def.d * 0.5;
    const maxZ = plat.z + def.d * 0.5;
    const minY = plat.y - def.h * 0.5;
    const maxY =
      def.style === 'ramp' ? getRampSurfaceY(def, plat, x, z) : plat.y + def.h * 0.5;

    // Quick XZ overlap check with player radius
    const closestX = Math.max(minX, Math.min(x, maxX));
    const closestZ = Math.max(minZ, Math.min(z, maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSqXZ = dx * dx + dz * dz;

    if (distSqXZ > radius * radius) continue;

    // Check vertical overlap
    const overlapBottom = maxY - pBottom;
    const overlapTop = pTop - minY;
    if (overlapBottom < -0.05 || overlapTop < -0.05) continue;

    if (def.style === 'laserHazard') {
      if (overlapBottom > 0.08 && overlapTop > 0.08) {
        hazardHit = true;
      }
      continue;
    }

    // Landing on top (normal gravity) or landing on underside (inverted gravity)
    const distXZ = Math.sqrt(distSqXZ);
    const radialPush = radius - distXZ;

    if (gravityDir === 1) {
      // Landing on top surface if falling onto it or standing near top
      const stepTolerance = def.style === 'ramp' ? 0.68 : 0.48;
      if (overlapBottom >= -0.04 && overlapBottom <= stepTolerance && vy <= 1.5 && pBottom >= maxY - stepTolerance) {
        y = maxY;
        if (def.bounceForce && def.bounceForce > 0) {
          vy = def.bounceForce;
          bounceTriggered = def.bounceForce;
          grounded = false;
        } else {
          if (vy < 0) vy = 0;
          grounded = true;
          groundPlatformId = def.id;
        }
        continue;
      }
      // Head bonk on underside
      if (overlapTop > 0 && overlapTop < 0.4 && vy > 0 && pTop <= minY + 0.45) {
        y = minY - height;
        vy = 0;
        continue;
      }
    } else {
      // Inverted gravity: player's feet stand on minY (ceiling) or head hits maxY
      if (overlapTop >= -0.04 && overlapTop <= 0.48 && vy >= -1.5 && pTop <= minY + 0.48) {
        y = minY - height;
        if (def.bounceForce && def.bounceForce > 0) {
          vy = -def.bounceForce;
          bounceTriggered = def.bounceForce;
          grounded = false;
        } else {
          if (vy > 0) vy = 0;
          grounded = true;
          groundPlatformId = def.id;
        }
        continue;
      }
      if (overlapBottom > 0 && overlapBottom < 0.4 && vy < 0 && pBottom >= maxY - 0.45) {
        y = maxY;
        vy = 0;
        continue;
      }
    }

    // Side wall collision when vertically overlapping body
    if (pTop > minY + 0.14 && pBottom < maxY - 0.14) {
      let nx = 0;
      let nz = 0;
      if (distXZ > 0.0001) {
        nx = dx / distXZ;
        nz = dz / distXZ;
        x += nx * radialPush;
        z += nz * radialPush;
      } else {
        // Player center inside box: push out along shallowest axis
        const penLeft = Math.abs(x - minX);
        const penRight = Math.abs(maxX - x);
        const penFront = Math.abs(z - minZ);
        const penBack = Math.abs(maxZ - z);
        const minPen = Math.min(penLeft, penRight, penFront, penBack);
        if (minPen === penLeft) {
          nx = -1;
          x = minX - radius;
        } else if (minPen === penRight) {
          nx = 1;
          x = maxX + radius;
        } else if (minPen === penFront) {
          nz = -1;
          z = minZ - radius;
        } else {
          nz = 1;
          z = maxZ + radius;
        }
      }

      // Remove inward velocity component
      const vn = vx * nx + vz * nz;
      if (vn < 0) {
        vx -= vn * nx;
        vz -= vn * nz;
      }

      if (def.wallRunnable && Math.abs(nyCheck(nx, nz)) > 0.5) {
        wallNormalX = nx;
        wallNormalZ = nz;
      }

      // Ledge grab check: top of platform is near upper chest/head
      const topDelta = maxY - pBottom;
      if (gravityDir === 1 && topDelta > height * 0.55 && topDelta <= height + 0.35 && vy < 3.0) {
        ledgeGrabCandidate = true;
      }
    }
  }

  // Phase barriers block unless Phase Dash is active
  if (!phaseDashActive) {
    for (let i = 0; i < barriers.length; i++) {
      const b = barriers[i];
      const minX = b.x - b.w * 0.5;
      const maxX = b.x + b.w * 0.5;
      const minY = b.y - b.h * 0.5;
      const maxY = b.y + b.h * 0.5;
      const minZ = b.z - b.d * 0.5;
      const maxZ = b.z + b.d * 0.5;
      if (pTop <= minY || pBottom >= maxY) continue;
      const cx = Math.max(minX, Math.min(x, maxX));
      const cz = Math.max(minZ, Math.min(z, maxZ));
      const dx = x - cx;
      const dz = z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq);
        let nx = 0;
        let nz = 0;
        if (d > 0.0001) {
          nx = dx / d;
          nz = dz / d;
          x += nx * (radius - d);
          z += nz * (radius - d);
        } else {
          const toMinZ = Math.abs(z - minZ);
          const toMaxZ = Math.abs(maxZ - z);
          if (toMinZ < toMaxZ) {
            nz = -1;
            z = minZ - radius;
          } else {
            nz = 1;
            z = maxZ + radius;
          }
        }
        const vn = vx * nx + vz * nz;
        if (vn < 0) {
          vx -= vn * nx;
          vz -= vn * nz;
        }
      }
    }
  }

  return {
    x,
    y,
    z,
    vx,
    vy,
    vz,
    grounded,
    groundPlatformId,
    bounceTriggered,
    wallNormalX,
    wallNormalZ,
    ledgeGrabCandidate,
    hazardHit,
  };
}

function nyCheck(nx: number, nz: number): number {
  return Math.hypot(nx, nz);
}

export interface TrickScoreInput {
  frontFlips: number;
  backFlips: number;
  barrelRolls: number;
  spins360: number;
  speed: number;
  cleanLanding: boolean;
}

export function calculateHoverboardTrickScore(input: TrickScoreInput): {
  points: number;
  comboCount: number;
  label: string;
} {
  const comboCount = input.frontFlips + input.backFlips + input.barrelRolls + input.spins360;
  if (comboCount <= 0) {
    return { points: 0, comboCount: 0, label: '' };
  }
  const base =
    input.frontFlips * 220 +
    input.backFlips * 240 +
    input.barrelRolls * 200 +
    input.spins360 * 180;
  const multiplier = 1 + (comboCount - 1) * 0.45;
  const speedBonus = Math.min(1.5, Math.max(1.0, input.speed / PHYSICS_CONFIG.hoverBaseSpeed));
  const landingMult = input.cleanLanding ? 1.2 : 0.5;
  const points = Math.round(base * multiplier * speedBonus * landingMult);

  const labels: string[] = [];
  if (input.frontFlips > 0) labels.push(`${input.frontFlips > 1 ? input.frontFlips + 'x ' : ''}Front Flip`);
  if (input.backFlips > 0) labels.push(`${input.backFlips > 1 ? input.backFlips + 'x ' : ''}Back Flip`);
  if (input.barrelRolls > 0) labels.push(`${input.barrelRolls > 1 ? input.barrelRolls + 'x ' : ''}Barrel Roll`);
  if (input.spins360 > 0) labels.push(`${input.spins360 * 360} Spin`);

  return {
    points,
    comboCount,
    label: labels.join(' + ') + (input.cleanLanding ? ' · CLEAN!' : ' · SKETCHY'),
  };
}

export function computeJumpVelocity(isHoverboarding: boolean, isSprinting: boolean, gravityDir: 1 | -1): number {
  const base = isHoverboarding
    ? PHYSICS_CONFIG.hoverJumpVelocity
    : isSprinting
      ? PHYSICS_CONFIG.jumpVelocity * 1.08
      : PHYSICS_CONFIG.jumpVelocity;
  return base * gravityDir;
}

export function isAbilityReady(cooldownRemaining: number): boolean {
  return cooldownRemaining <= 0.001;
}

export function getAbilityMaxCooldown(id: keyof typeof ABILITY_CONFIG): number {
  return ABILITY_CONFIG[id].cooldown;
}
