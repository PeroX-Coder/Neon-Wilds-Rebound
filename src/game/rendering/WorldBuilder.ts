import * as THREE from 'three';
import { PALETTE } from '../GameConfig';
import { PlatformRuntimeState } from '../physics/CollisionMath';
import { WorldDef } from '../types';
import { createSkyDome, ProceduralTexturePack } from './ProceduralTextures';

export interface BuiltWorldScene {
  group: THREE.Group;
  skyDome: THREE.Mesh;
  platformMeshes: Map<string, THREE.Object3D>;
  collectibleMeshes: Map<string, THREE.Object3D>;
  checkpointMeshes: Map<string, { root: THREE.Group; ring: THREE.Mesh; beacon: THREE.Mesh }>;
  switchMeshes: Map<string, { root: THREE.Group; crystal: THREE.Mesh }>;
  cubeMeshes: Map<string, THREE.Mesh>;
  raceRingMeshes: Map<string, THREE.Mesh>;
  vineMeshes: Map<string, THREE.Group>;
  portalGroup: THREE.Group;
  portalRing: THREE.Mesh;
  animatedWaterfalls: THREE.Mesh[];
  ambientInstanced: THREE.InstancedMesh;
  cloudsGroup: THREE.Group;
  wallRayTargets: THREE.Object3D[];
  dispose: () => void;
}

export function buildWorldScene(
  world: WorldDef,
  textures: ProceduralTexturePack,
  collectedIds: Set<string>,
  activatedCheckpoints: Set<string>,
  activatedSwitches: Set<string>,
  envDetail = 1.0,
): BuiltWorldScene {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Sky Dome
  const skyDome = createSkyDome(world.skyTop, world.skyBottom);
  track(skyDome.geometry);
  track(skyDome.material as THREE.Material);
  group.add(skyDome);

  // Shared materials (explicit envMapIntensity keeps reflections consistent without washing out textures)
  const grassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grassMap,
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.35,
    }),
  );
  const rockUndersideMat = track(
    new THREE.MeshStandardMaterial({
      color: world.id === 'abyss' ? '#2A2352' : world.id === 'chromatic' ? '#191C3E' : '#524572',
      bumpMap: textures.stoneBump,
      bumpScale: 0.28,
      roughness: 0.88,
      metalness: 0.06,
      envMapIntensity: 0.3,
    }),
  );
  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: '#A5A2D2',
      bumpMap: textures.stoneBump,
      bumpScale: 0.28,
      roughness: 0.72,
      metalness: 0.1,
      envMapIntensity: 0.4,
    }),
  );
  const woodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.woodMap,
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.3,
    }),
  );
  const ruinMat = track(
    new THREE.MeshStandardMaterial({
      color: '#7B74A8',
      bumpMap: textures.stoneBump,
      bumpScale: 0.3,
      roughness: 0.68,
      metalness: 0.18,
      envMapIntensity: 0.42,
    }),
  );
  const crystalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.electricCyan,
      emissive: '#14446B',
      emissiveIntensity: 0.38,
      bumpMap: textures.crystalBump,
      bumpScale: 0.14,
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 0.85,
      envMapIntensity: 0.9,
    }),
  );
  const ceilingMat = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.crystalViolet,
      emissive: PALETTE.crystalViolet,
      emissiveIntensity: 0.38,
      roughness: 0.24,
      metalness: 0.55,
      envMapIntensity: 0.85,
    }),
  );
  const railMat = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.sunshineYellow,
      emissive: PALETTE.solarOrange,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.8,
      envMapIntensity: 1.0,
    }),
  );
  const laserMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FF3B7F',
      emissive: '#FF2A6D',
      emissiveIntensity: 1.8,
      roughness: 0.15,
    }),
  );

  const platformMeshes = new Map<string, THREE.Object3D>();
  const wallRayTargets: THREE.Object3D[] = [];

  // 1. Platforms
  for (const p of world.platforms) {
    const platGroup = new THREE.Group();
    platGroup.position.set(p.x, p.y, p.z);

    let mat: THREE.Material = stoneMat;
    if (p.style === 'grass') mat = grassMat;
    else if (p.style === 'wood') mat = woodMat;
    else if (p.style === 'ruin') mat = ruinMat;
    else if (p.style === 'crystal') mat = crystalMat;
    else if (p.style === 'ceiling') mat = ceilingMat;
    else if (p.style === 'rail') mat = railMat;
    else if (p.style === 'laserHazard') mat = laserMat;
    else if (p.style === 'neon') {
      mat = track(
        new THREE.MeshStandardMaterial({
          color: p.color ? new THREE.Color(p.color) : 0xffffff,
          map: textures.neonGridMap,
          roughness: 0.3,
          metalness: 0.55,
        }),
      );
    } else if (p.style === 'mushroom') {
      mat = track(
        new THREE.MeshStandardMaterial({
          color: p.color ?? PALETTE.dreamPink,
          emissive: p.color ?? PALETTE.dreamPink,
          emissiveIntensity: 0.42,
          roughness: 0.32,
          metalness: 0.1,
        }),
      );
    }

    if (p.style === 'ramp' && p.slopeAngle) {
      const boxGeo = track(new THREE.BoxGeometry(p.w, p.h, p.d));
      const mesh = new THREE.Mesh(boxGeo, mat);
      mesh.rotation.x = p.slopeAxis === 'z' ? p.slopeAngle : 0;
      mesh.rotation.z = p.slopeAxis === 'x' ? -p.slopeAngle : 0;
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      platGroup.add(mesh);
      wallRayTargets.push(mesh);
    } else {
      const mainGeo = track(new THREE.BoxGeometry(p.w, p.h, p.d));
      const mainMesh = new THREE.Mesh(mainGeo, mat);
      mainMesh.receiveShadow = true;
      mainMesh.castShadow = p.style !== 'laserHazard';
      platGroup.add(mainMesh);
      if (p.style !== 'laserHazard') wallRayTargets.push(mainMesh);

      // Sculpted tapered rock underside for large islands (no flat rectangular void blocks!)
      if ((p.style === 'grass' || p.style === 'stone' || p.style === 'ruin') && p.w >= 10) {
        const taperRadius = Math.min(p.w, p.d) * 0.48;
        const coneH = Math.min(10, Math.max(4, taperRadius * 0.85));
        const underGeo = track(new THREE.ConeGeometry(taperRadius, coneH, 7));
        underGeo.rotateX(Math.PI);
        const underMesh = new THREE.Mesh(underGeo, rockUndersideMat);
        underMesh.position.y = -p.h * 0.5 - coneH * 0.48;
        underMesh.scale.set(p.w / (taperRadius * 2), 1, p.d / (taperRadius * 2));
        platGroup.add(underMesh);
      }

      // Bounce pad glowing rim
      if (p.bounceForce) {
        const ringGeo = track(new THREE.TorusGeometry(Math.min(p.w, p.d) * 0.42, 0.14, 8, 24));
        ringGeo.rotateX(Math.PI * 0.5);
        const ringMat = track(
          new THREE.MeshStandardMaterial({
            color: PALETTE.sunshineYellow,
            emissive: PALETTE.sunshineYellow,
            emissiveIntensity: 1.5,
          }),
        );
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = p.h * 0.5 + 0.08;
        platGroup.add(ring);
      }

      // Neon trim on city & ceiling platforms
      if (p.style === 'neon' || p.style === 'ceiling') {
        const rimGeo = track(new THREE.BoxGeometry(p.w + 0.16, 0.12, p.d + 0.16));
        const rimMat = track(
          new THREE.MeshStandardMaterial({
            color: p.accentColor ?? (p.style === 'ceiling' ? PALETTE.crystalViolet : PALETTE.electricCyan),
            emissive: p.accentColor ?? (p.style === 'ceiling' ? PALETTE.crystalViolet : PALETTE.electricCyan),
            emissiveIntensity: 1.4,
          }),
        );
        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.position.y = p.style === 'ceiling' ? -p.h * 0.5 - 0.04 : p.h * 0.5 - 0.06;
        platGroup.add(rim);
      }
    }

    if (p.hiddenUntilSwitchId && !activatedSwitches.has(p.hiddenUntilSwitchId)) {
      platGroup.visible = false;
    }

    group.add(platGroup);
    platformMeshes.set(p.id, platGroup);
  }

  // 2. Wind Tunnels
  for (const w of world.windTunnels) {
    const wt = new THREE.Group();
    wt.position.set(w.x, w.y, w.z);
    const colGeo = track(new THREE.CylinderGeometry(w.radius * 0.85, w.radius, w.height, 16, 1, true));
    const colMat = track(
      new THREE.MeshBasicMaterial({
        color: w.color,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.y = w.height * 0.5;
    wt.add(col);
    for (let r = 0; r < 3; r++) {
      const ringGeo = track(new THREE.TorusGeometry(w.radius * 0.8, 0.06, 6, 20));
      ringGeo.rotateX(Math.PI * 0.5);
      const ring = new THREE.Mesh(
        ringGeo,
        track(new THREE.MeshBasicMaterial({ color: w.color, transparent: true, opacity: 0.55 })),
      );
      ring.position.y = 1.5 + r * (w.height / 3);
      wt.add(ring);
    }
    group.add(wt);
  }

  // 3. Vines
  const vineMeshes = new Map<string, THREE.Group>();
  for (const v of world.vines) {
    const vg = new THREE.Group();
    vg.position.set(v.anchorX, v.anchorY, v.anchorZ);
    const ropeGeo = track(new THREE.CylinderGeometry(0.08, 0.06, v.length, 8));
    ropeGeo.translate(0, -v.length * 0.5, 0);
    const rope = new THREE.Mesh(
      ropeGeo,
      track(new THREE.MeshStandardMaterial({ color: v.color, emissive: v.color, emissiveIntensity: 0.4, roughness: 0.6 })),
    );
    vg.add(rope);
    const orb = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.28, 10, 10)),
      track(new THREE.MeshStandardMaterial({ color: PALETTE.sunshineYellow, emissive: PALETTE.sunshineYellow, emissiveIntensity: 1.2 })),
    );
    orb.position.y = -v.length;
    vg.add(orb);
    group.add(vg);
    vineMeshes.set(v.id, vg);
  }

  // 4. Phase Barriers
  for (const pb of world.phaseBarriers) {
    const barrierGeo = track(new THREE.BoxGeometry(pb.w, pb.h, pb.d));
    const barrierMat = track(
      new THREE.MeshPhysicalMaterial({
        color: pb.color,
        emissive: pb.color,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.42,
        roughness: 0.1,
        depthWrite: false,
      }),
    );
    const mesh = new THREE.Mesh(barrierGeo, barrierMat);
    mesh.position.set(pb.x, pb.y, pb.z);
    group.add(mesh);

    // Frame posts on both sides
    const postGeo = track(new THREE.CylinderGeometry(0.22, 0.28, pb.h + 0.4, 8));
    const postL = new THREE.Mesh(postGeo, ruinMat);
    postL.position.set(pb.x - pb.w * 0.5, pb.y, pb.z);
    const postR = new THREE.Mesh(postGeo, ruinMat);
    postR.position.set(pb.x + pb.w * 0.5, pb.y, pb.z);
    group.add(postL, postR);
  }

  // 5. Switches
  const switchMeshes = new Map<string, { root: THREE.Group; crystal: THREE.Mesh }>();
  for (const sw of world.switches) {
    const sg = new THREE.Group();
    sg.position.set(sw.x, sw.y, sw.z);
    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.6, 0.8, 0.7, 8)), ruinMat);
    ped.position.y = 0.35;
    sg.add(ped);
    const active = activatedSwitches.has(sw.id);
    const cryMat = track(
      new THREE.MeshStandardMaterial({
        color: active ? PALETTE.mintGreen : sw.color,
        emissive: active ? PALETTE.mintGreen : sw.color,
        emissiveIntensity: active ? 1.8 : 1.0,
        roughness: 0.15,
      }),
    );
    const cry = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.45, 0)), cryMat);
    cry.position.y = 1.35;
    sg.add(cry);
    group.add(sg);
    switchMeshes.set(sw.id, { root: sg, crystal: cry });
  }

  // 6. Movable Cubes
  const cubeMeshes = new Map<string, THREE.Mesh>();
  for (const c of world.movableCubes) {
    const cubeMat = track(
      new THREE.MeshStandardMaterial({
        color: c.color,
        emissive: c.color,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.45,
      }),
    );
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(c.size, c.size, c.size)), cubeMat);
    mesh.position.set(c.x, c.y, c.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    cubeMeshes.set(c.id, mesh);
  }

  // 7. Collectibles
  const collectibleMeshes = new Map<string, THREE.Object3D>();
  const shardGeo = track(new THREE.OctahedronGeometry(0.46, 0));
  const shardMat = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.electricCyan,
      emissive: PALETTE.electricCyan,
      emissiveIntensity: 1.5,
      roughness: 0.12,
      metalness: 0.4,
    }),
  );
  const prismGeo = track(new THREE.IcosahedronGeometry(0.55, 0));
  const prismMat = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.dreamPink,
      emissive: PALETTE.crystalViolet,
      emissiveIntensity: 1.7,
      roughness: 0.1,
      metalness: 0.5,
    }),
  );
  const memGeo = track(new THREE.TorusKnotGeometry(0.32, 0.1, 48, 8));
  const memMat = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.sunshineYellow,
      emissive: PALETTE.solarOrange,
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.6,
    }),
  );

  for (const col of world.collectibles) {
    if (collectedIds.has(col.id)) continue;
    const holder = new THREE.Group();
    holder.position.set(col.x, col.y, col.z);
    holder.userData.baseY = col.y;
    const mesh =
      col.type === 'shard'
        ? new THREE.Mesh(shardGeo, shardMat)
        : col.type === 'prism'
          ? new THREE.Mesh(prismGeo, prismMat)
          : new THREE.Mesh(memGeo, memMat);
    holder.add(mesh);
    // Subtle outer orbital ring
    const ringGeo = track(new THREE.TorusGeometry(0.62, 0.035, 6, 20));
    const ring = new THREE.Mesh(
      ringGeo,
      col.type === 'shard' ? shardMat : col.type === 'prism' ? prismMat : memMat,
    );
    ring.rotation.x = Math.PI * 0.35;
    holder.add(ring);
    group.add(holder);
    collectibleMeshes.set(col.id, holder);
  }

  // 8. Checkpoints (Rift Anchors)
  const checkpointMeshes = new Map<string, { root: THREE.Group; ring: THREE.Mesh; beacon: THREE.Mesh }>();
  for (const cp of world.checkpoints) {
    const cg = new THREE.Group();
    cg.position.set(cp.x, cp.y, cp.z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.35, 0.25, 12)), ruinMat);
    base.position.y = 0.12;
    cg.add(base);

    const active = activatedCheckpoints.has(cp.id);
    const ringMat = track(
      new THREE.MeshStandardMaterial({
        color: active ? PALETTE.mintGreen : PALETTE.solarOrange,
        emissive: active ? PALETTE.mintGreen : PALETTE.solarOrange,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.95, 0.08, 8, 24)), ringMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.28;
    cg.add(ring);

    const beacon = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.32, 0)), ringMat);
    beacon.position.y = 1.65;
    cg.add(beacon);

    group.add(cg);
    checkpointMeshes.set(cp.id, { root: cg, ring, beacon });
  }

  // 9. Race Rings
  const raceRingMeshes = new Map<string, THREE.Mesh>();
  const raceRingMat = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.sunshineYellow,
      emissive: PALETTE.solarOrange,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  for (const r of world.raceRings) {
    const mesh = new THREE.Mesh(track(new THREE.TorusGeometry(r.radius, 0.18, 10, 28)), raceRingMat);
    mesh.position.set(r.x, r.y, r.z);
    mesh.rotation.y = r.rotY;
    group.add(mesh);
    raceRingMeshes.set(r.id, mesh);
  }

  // 10. World Portal
  const portalGroup = new THREE.Group();
  portalGroup.position.set(world.portal.x, world.portal.y, world.portal.z);
  const portalFrameMat = track(
    new THREE.MeshStandardMaterial({ color: '#272952', roughness: 0.4, metalness: 0.65 }),
  );
  const portalPillarGeo = track(new THREE.CylinderGeometry(0.38, 0.48, 5.0, 10));
  const pL = new THREE.Mesh(portalPillarGeo, portalFrameMat);
  pL.position.set(-2.3, 2.5, 0);
  const pR = new THREE.Mesh(portalPillarGeo, portalFrameMat);
  pR.position.set(2.3, 2.5, 0);
  portalGroup.add(pL, pR);

  const portalRingMat = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.electricCyan,
      emissive: PALETTE.dreamPink,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    }),
  );
  const portalRing = new THREE.Mesh(track(new THREE.TorusGeometry(2.1, 0.22, 12, 32)), portalRingMat);
  portalRing.position.set(0, 2.8, 0);
  portalGroup.add(portalRing);

  const portalCore = new THREE.Mesh(
    track(new THREE.CircleGeometry(1.85, 24)),
    track(
      new THREE.MeshBasicMaterial({
        color: PALETTE.electricCyan,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      }),
    ),
  );
  portalCore.position.set(0, 2.8, 0);
  portalGroup.add(portalCore);
  group.add(portalGroup);

  // 11. Composite 3-12 part Environmental Props
  const animatedWaterfalls: THREE.Mesh[] = [];
  for (const prop of world.props) {
    const pGroup = new THREE.Group();
    pGroup.position.set(prop.x, prop.y, prop.z);
    if (prop.rotY) pGroup.rotation.y = prop.rotY;
    const sc = prop.scale ?? 1;
    pGroup.scale.setScalar(sc);

    if (prop.type === 'tree') {
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.55, 3.6, 8)), woodMat);
      trunk.position.y = 1.8;
      trunk.castShadow = true;
      pGroup.add(trunk);

      const leafMat = track(
        new THREE.MeshStandardMaterial({
          color: prop.color ?? PALETTE.mintGreen,
          roughness: 0.72,
          metalness: 0.04,
        }),
      );
      const c1 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.75, 1)), leafMat);
      c1.position.set(0, 4.1, 0);
      c1.castShadow = true;
      const c2 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.25, 1)), leafMat);
      c2.position.set(1.1, 3.4, 0.4);
      const c3 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(1.15, 1)), leafMat);
      c3.position.set(-1.0, 3.5, -0.4);
      pGroup.add(c1, c2, c3);
    } else if (prop.type === 'mushroom') {
      const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35, 0.55, 2.4, 10)), stoneMat);
      stem.position.y = 1.2;
      const capMat = track(
        new THREE.MeshStandardMaterial({
          color: prop.color ?? PALETTE.dreamPink,
          emissive: prop.color ?? PALETTE.dreamPink,
          emissiveIntensity: 0.5,
          roughness: 0.3,
        }),
      );
      const cap = new THREE.Mesh(track(new THREE.SphereGeometry(1.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), capMat);
      cap.position.y = 2.1;
      const rim = new THREE.Mesh(track(new THREE.TorusGeometry(1.5, 0.12, 8, 20)), shardMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = 2.15;
      pGroup.add(stem, cap, rim);
    } else if (prop.type === 'crystalCluster') {
      const base = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.1, 0)), ruinMat);
      base.scale.set(1.2, 0.5, 1.2);
      base.position.y = 0.25;
      pGroup.add(base);
      const cMat = track(
        new THREE.MeshPhysicalMaterial({
          color: prop.color ?? PALETTE.electricCyan,
          emissive: prop.color ?? PALETTE.electricCyan,
          emissiveIntensity: 0.75,
          roughness: 0.12,
          metalness: 0.3,
        }),
      );
      for (let k = 0; k < 4; k++) {
        const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 2.4 + k * 0.5, 6)), cMat);
        const angle = (k / 4) * Math.PI * 2;
        spire.position.set(Math.cos(angle) * 0.5, 1.2, Math.sin(angle) * 0.5);
        spire.rotation.set(Math.sin(angle) * 0.28, 0, -Math.cos(angle) * 0.28);
        pGroup.add(spire);
      }
    } else if (prop.type === 'waterfall') {
      const pool = new THREE.Mesh(
        track(new THREE.CylinderGeometry(1.6, 1.8, 0.35, 14)),
        track(new THREE.MeshStandardMaterial({ color: PALETTE.electricCyan, emissive: '#176E96', emissiveIntensity: 0.6, roughness: 0.15 })),
      );
      pool.position.y = 0.15;
      const streamMat = track(
        new THREE.MeshBasicMaterial({
          color: '#7CEEFF',
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        }),
      );
      const stream = new THREE.Mesh(track(new THREE.PlaneGeometry(2.2, 12, 1, 8)), streamMat);
      stream.position.set(0.6, -5.6, 0);
      stream.rotation.y = Math.PI * 0.5;
      pGroup.add(pool, stream);
      animatedWaterfalls.push(stream);
    } else if (prop.type === 'settlement') {
      const dome = new THREE.Mesh(
        track(new THREE.SphereGeometry(1.8, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        stoneMat,
      );
      const base = new THREE.Mesh(track(new THREE.CylinderGeometry(1.9, 2.0, 0.5, 16)), woodMat);
      base.position.y = 0.25;
      const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 1.1, 0.2)), railMat);
      door.position.set(0, 0.55, 1.75);
      const antenna = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 8)), shardMat);
      antenna.position.set(0.6, 2.1, 0);
      pGroup.add(base, dome, door, antenna);
    } else if (prop.type === 'arch') {
      const aMat = track(
        new THREE.MeshStandardMaterial({
          color: prop.color ?? PALETTE.crystalViolet,
          emissive: prop.color ?? PALETTE.crystalViolet,
          emissiveIntensity: 0.65,
          roughness: 0.35,
          metalness: 0.5,
        }),
      );
      const colL = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 4.4, 0.7)), ruinMat);
      colL.position.set(-2.5, 2.2, 0);
      const colR = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 4.4, 0.7)), ruinMat);
      colR.position.set(2.5, 2.2, 0);
      const lintel = new THREE.Mesh(track(new THREE.TorusGeometry(2.5, 0.35, 8, 20, Math.PI)), aMat);
      lintel.position.set(0, 4.2, 0);
      pGroup.add(colL, colR, lintel);
    } else if (prop.type === 'tower') {
      const bodyMat = track(
        new THREE.MeshStandardMaterial({
          color: '#1E214B',
          roughness: 0.35,
          metalness: 0.65,
        }),
      );
      const glowMat = track(
        new THREE.MeshStandardMaterial({
          color: prop.color ?? PALETTE.electricCyan,
          emissive: prop.color ?? PALETTE.electricCyan,
          emissiveIntensity: 1.5,
        }),
      );
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(6, 28, 6)), bodyMat);
      body.position.y = 14;
      const band1 = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.5, 6.2)), glowMat);
      band1.position.y = 10;
      const band2 = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.5, 6.2)), glowMat);
      band2.position.y = 20;
      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(1.2, 6, 6)), glowMat);
      spire.position.y = 31;
      pGroup.add(body, band1, band2, spire);
    } else if (prop.type === 'billboard') {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 4.0, 8)), ruinMat);
      post.position.y = 2.0;
      const screen = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.3, 2.2, 4.4)),
        track(
          new THREE.MeshStandardMaterial({
            color: prop.color ?? PALETTE.dreamPink,
            emissive: prop.color ?? PALETTE.dreamPink,
            emissiveIntensity: 1.3,
          }),
        ),
      );
      screen.position.y = 4.2;
      pGroup.add(post, screen);
    }

    group.add(pGroup);
  }

  // 12. Distant Clouds & Floating Sky Islands (for scenic depth & horizon continuity)
  const cloudsGroup = new THREE.Group();
  const cloudCount = Math.round(18 * envDetail);
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: '#D8D6F0',
      emissive: world.skyBottom,
      emissiveIntensity: 0.1,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.22,
    }),
  );
  const cloudSphereGeo = track(new THREE.SphereGeometry(1, 10, 8));
  for (let i = 0; i < cloudCount; i++) {
    const cg = new THREE.Group();
    const angle = (i / Math.max(1, cloudCount)) * Math.PI * 2;
    const dist = 65 + (i % 4) * 28;
    cg.position.set(
      Math.cos(angle) * dist,
      -8 + ((i * 7) % 24) - 4,
      Math.sin(angle) * dist - 50,
    );
    for (let b = 0; b < 3; b++) {
      const puff = new THREE.Mesh(cloudSphereGeo, cloudMat);
      puff.position.set((b - 1) * 3.2, (b === 1 ? 0.9 : 0), 0);
      puff.scale.set(3.8 - b * 0.4, 1.8, 2.6);
      cg.add(puff);
    }
    cloudsGroup.add(cg);
  }
  group.add(cloudsGroup);

  // 13. Instanced Ambient Floating Particles / Fireflies
  const moteCount = Math.max(24, Math.round(64 * envDetail));
  const moteGeo = track(new THREE.OctahedronGeometry(0.18, 0));
  const moteMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const ambientInstanced = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  const dummy = new THREE.Object3D();
  const cPalette = [PALETTE.electricCyan, PALETTE.dreamPink, PALETTE.mintGreen, PALETTE.sunshineYellow];
  const colorObj = new THREE.Color();
  for (let i = 0; i < moteCount; i++) {
    dummy.position.set(
      ((Math.sin(i * 41.3) * 0.5) * 75),
      2 + Math.abs(Math.cos(i * 19.7)) * 18,
      -Math.abs(Math.sin(i * 13.1)) * 130 + 10,
    );
    const sc = 0.6 + (i % 5) * 0.22;
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    ambientInstanced.setMatrixAt(i, dummy.matrix);
    colorObj.set(cPalette[i % cPalette.length]);
    ambientInstanced.setColorAt(i, colorObj);
  }
  ambientInstanced.instanceMatrix.needsUpdate = true;
  if (ambientInstanced.instanceColor) ambientInstanced.instanceColor.needsUpdate = true;
  ambientInstanced.computeBoundingSphere();
  group.add(ambientInstanced);

  return {
    group,
    skyDome,
    platformMeshes,
    collectibleMeshes,
    checkpointMeshes,
    switchMeshes,
    cubeMeshes,
    raceRingMeshes,
    vineMeshes,
    portalGroup,
    portalRing,
    animatedWaterfalls,
    ambientInstanced,
    cloudsGroup,
    wallRayTargets,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

export function syncWorldDynamicMeshes(
  built: BuiltWorldScene,
  platforms: PlatformRuntimeState[],
  elapsed: number,
): void {
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    const obj = built.platformMeshes.get(p.def.id);
    if (!obj) continue;
    obj.visible = p.active;
    obj.position.set(p.x, p.y, p.z);
  }

  built.collectibleMeshes.forEach((obj, idxKey) => {
    const phase = idxKey.length * 0.7;
    const baseY = typeof obj.userData.baseY === 'number' ? obj.userData.baseY : obj.position.y;
    obj.rotation.y = elapsed * 2.1 + phase;
    obj.position.y = baseY + Math.sin(elapsed * 2.8 + phase) * 0.14;
  });

  built.checkpointMeshes.forEach((cp, key) => {
    cp.beacon.rotation.y = elapsed * 1.8;
    cp.beacon.position.y = 1.65 + Math.sin(elapsed * 2.5 + key.length) * 0.14;
  });

  built.switchMeshes.forEach((sw) => {
    sw.crystal.rotation.y = elapsed * 2.4;
  });

  built.portalRing.rotation.z = elapsed * 0.9;
  built.cloudsGroup.rotation.y = elapsed * 0.006;

  for (let i = 0; i < built.animatedWaterfalls.length; i++) {
    const wf = built.animatedWaterfalls[i];
    wf.position.y = -5.6 - ((elapsed * 2.5) % 0.8);
  }
}
