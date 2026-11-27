import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
  color: THREE.Color;
}

// Pre-allocated scratch math helpers outside loop (zero GC)
const _dummyMatrix = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();

/**
 * Pooled InstancedMesh particle system with zero per-frame object allocations.
 */
export class PooledParticleSystem {
  readonly mesh: THREE.InstancedMesh;
  private readonly slots: ParticleSlot[];
  private cursor = 0;
  private readonly capacity: number;

  constructor(capacity = 260) {
    this.capacity = capacity;
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.slots = [];
    const white = new THREE.Color(0xffffff);
    for (let i = 0; i < capacity; i++) {
      this.slots.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0,
        gravity: 0,
        color: white.clone(),
      });
      _dummyScale.set(0, 0, 0);
      _dummyPos.set(0, -999, 0);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      this.mesh.setMatrixAt(i, _dummyMatrix);
      this.mesh.setColorAt(i, white);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  emitBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    hexColor: string,
    speed = 4.5,
    size = 1.0,
    maxLife = 0.55,
    gravity = -4.0,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.slots[this.cursor];
      this.cursor = (this.cursor + 1) % this.capacity;

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.3) * Math.PI * 0.7;
      const sp = speed * (0.45 + Math.random() * 0.75);

      slot.active = true;
      slot.x = x + (Math.random() - 0.5) * 0.3;
      slot.y = y + (Math.random() - 0.5) * 0.2;
      slot.z = z + (Math.random() - 0.5) * 0.3;
      slot.vx = Math.cos(theta) * Math.cos(phi) * sp;
      slot.vy = Math.sin(phi) * sp + 1.2;
      slot.vz = Math.sin(theta) * Math.cos(phi) * sp;
      slot.life = maxLife * (0.7 + Math.random() * 0.5);
      slot.maxLife = slot.life;
      slot.size = size * (0.65 + Math.random() * 0.65);
      slot.gravity = gravity;
      slot.color.set(hexColor);
      this.mesh.setColorAt(
        (this.cursor - 1 + this.capacity) % this.capacity,
        slot.color,
      );
    }
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  update(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.capacity; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      anyChanged = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        _dummyScale.set(0, 0, 0);
        _dummyPos.set(0, -999, 0);
        _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
        this.mesh.setMatrixAt(i, _dummyMatrix);
        continue;
      }
      s.vy += s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      const ratio = Math.max(0, s.life / s.maxLife);
      const sc = s.size * ratio;
      _dummyPos.set(s.x, s.y, s.z);
      _dummyScale.set(sc, sc, sc);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      this.mesh.setMatrixAt(i, _dummyMatrix);
    }
    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
