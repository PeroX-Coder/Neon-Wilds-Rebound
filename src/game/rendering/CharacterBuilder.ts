import * as THREE from 'three';
import { getCosmeticColors } from '../systems/ProgressionSystem';
import { AnimationState, PlayerProfile } from '../types';

export interface NovaRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  riftCoreCrystal: THREE.Mesh;
  riftCoreRing: THREE.Mesh;
  hoverboard: THREE.Group;
  hoverThrusterGlowL: THREE.Mesh;
  hoverThrusterGlowR: THREE.Mesh;
  contactShadow: THREE.Mesh;
  updateCosmetics: (profile: PlayerProfile) => void;
  updateAnimation: (
    state: AnimationState,
    dt: number,
    elapsed: number,
    speed: number,
    gravityDir: 1 | -1,
    turnLean: number,
    trickPitch: number,
    trickRoll: number,
    trickYaw: number,
  ) => void;
  triggerSquash: (sx: number, sy: number) => void;
  dispose: () => void;
}

export function createNovaRig(
  profile: PlayerProfile,
  contactShadowMap: THREE.Texture,
): NovaRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Materials (varied roughness, metalness & envMapIntensity across adjacent parts)
  const suitMat = new THREE.MeshStandardMaterial({ color: 0xe6e6f7, roughness: 0.62, metalness: 0.12, envMapIntensity: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x35e9ff, roughness: 0.25, metalness: 0.55, envMapIntensity: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2040, roughness: 0.72, metalness: 0.2, envMapIntensity: 0.4 });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x11152c,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.0,
  });
  const coreEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0x35e9ff,
    emissive: 0x35e9ff,
    emissiveIntensity: 1.5,
    roughness: 0.15,
    metalness: 0.3,
  });
  const boardDeckMat = new THREE.MeshStandardMaterial({ color: 0x35e9ff, roughness: 0.28, metalness: 0.6, envMapIntensity: 0.9 });
  const boardAccentMat = new THREE.MeshStandardMaterial({ color: 0xffaa45, roughness: 0.45, metalness: 0.35, envMapIntensity: 0.7 });
  const boardGlowMat = new THREE.MeshStandardMaterial({
    color: 0x35e9ff,
    emissive: 0x35e9ff,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });

  // 1. Torso & Hip Belt (primary silhouette)
  const torso = new THREE.Group();
  torso.position.y = 0.88;
  bodyPivot.add(torso);

  const chestGeo = new THREE.CapsuleGeometry(0.24, 0.3, 6, 14);
  const chestMesh = new THREE.Mesh(chestGeo, suitMat);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  const beltGeo = new THREE.CylinderGeometry(0.245, 0.23, 0.14, 16);
  const beltMesh = new THREE.Mesh(beltGeo, darkMat);
  beltMesh.position.y = -0.17;
  beltMesh.castShadow = true;
  torso.add(beltMesh);

  const chestBadgeGeo = new THREE.OctahedronGeometry(0.08, 0);
  const chestBadge = new THREE.Mesh(chestBadgeGeo, coreEmissiveMat);
  chestBadge.position.set(0, 0.08, 0.23);
  chestBadge.scale.set(1, 1.2, 0.5);
  torso.add(chestBadge);

  // 2. Head & Futuristic Helmet (composite 4 parts)
  const head = new THREE.Group();
  head.position.set(0, 0.46, 0);
  torso.add(head);

  const helmetGeo = new THREE.SphereGeometry(0.25, 18, 16);
  const helmetMesh = new THREE.Mesh(helmetGeo, suitMat);
  helmetMesh.scale.set(1.02, 0.98, 1.06);
  helmetMesh.castShadow = true;
  head.add(helmetMesh);

  const visorGeo = new THREE.SphereGeometry(0.22, 16, 14, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.24, Math.PI * 0.46);
  const visorMesh = new THREE.Mesh(visorGeo, visorMat);
  visorMesh.position.set(0, 0.01, 0.065);
  visorMesh.rotation.y = Math.PI * 0.5;
  head.add(visorMesh);

  // Twin helmet ear-pods + glowing crest fin
  const earGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.06, 12);
  const earL = new THREE.Mesh(earGeo, accentMat);
  earL.rotation.z = Math.PI * 0.5;
  earL.position.set(-0.24, 0.01, 0);
  head.add(earL);

  const earR = new THREE.Mesh(earGeo, accentMat);
  earR.rotation.z = Math.PI * 0.5;
  earR.position.set(0.24, 0.01, 0);
  head.add(earR);

  const finGeo = new THREE.ConeGeometry(0.05, 0.16, 6);
  const finL = new THREE.Mesh(finGeo, coreEmissiveMat);
  finL.position.set(-0.14, 0.23, -0.02);
  finL.rotation.z = 0.32;
  head.add(finL);
  const finR = new THREE.Mesh(finGeo, coreEmissiveMat);
  finR.position.set(0.14, 0.23, -0.02);
  finR.rotation.z = -0.32;
  head.add(finR);

  // 3. Signature Rift Core Backpack (housing + orbital ring + rotating crystal)
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.06, -0.24);
  torso.add(backpack);

  const packShellGeo = new THREE.BoxGeometry(0.32, 0.36, 0.15);
  const packShell = new THREE.Mesh(packShellGeo, darkMat);
  packShell.castShadow = true;
  backpack.add(packShell);

  const ringGeo = new THREE.TorusGeometry(0.19, 0.028, 10, 24);
  const riftCoreRing = new THREE.Mesh(ringGeo, accentMat);
  riftCoreRing.position.z = -0.08;
  backpack.add(riftCoreRing);

  const crystalGeo = new THREE.OctahedronGeometry(0.095, 0);
  const riftCoreCrystal = new THREE.Mesh(crystalGeo, coreEmissiveMat);
  riftCoreCrystal.position.z = -0.08;
  backpack.add(riftCoreCrystal);

  // 4. Arms & Gloves
  const buildArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.31, 0.16, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.22, 4, 10), suitMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    armGroup.add(upper);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), accentMat);
    glove.position.y = -0.32;
    glove.scale.set(1, 1.15, 1);
    armGroup.add(glove);
    torso.add(armGroup);
    return armGroup;
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 5. Legs & Futuristic Boots (bottom at y = 0 in root local space)
  const buildLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.13, 0.64, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.24, 4, 10), darkMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.26), suitMat);
    boot.position.set(0, -0.52, 0.04);
    boot.castShadow = true;
    legGroup.add(boot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.27), coreEmissiveMat);
    sole.position.set(0, -0.61, 0.04);
    legGroup.add(sole);

    bodyPivot.add(legGroup);
    return legGroup;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // 6. Composite 6-part Futuristic Hoverboard
  const hoverboard = new THREE.Group();
  hoverboard.visible = false;
  hoverboard.position.set(0, 0.22, 0);
  bodyPivot.add(hoverboard);

  const deckShape = new THREE.Shape();
  deckShape.moveTo(0, 0.88);
  deckShape.quadraticCurveTo(0.32, 0.65, 0.28, 0);
  deckShape.quadraticCurveTo(0.24, -0.7, 0, -0.85);
  deckShape.quadraticCurveTo(-0.24, -0.7, -0.28, 0);
  deckShape.quadraticCurveTo(-0.32, 0.65, 0, 0.88);

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  deckGeo.rotateX(Math.PI * 0.5);
  const deckMesh = new THREE.Mesh(deckGeo, boardDeckMat);
  deckMesh.castShadow = true;
  hoverboard.add(deckMesh);

  const spineMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.35), boardAccentMat);
  spineMesh.position.y = 0.02;
  hoverboard.add(spineMesh);

  const thrusterGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.1, 14);
  const thrusterPodF = new THREE.Mesh(thrusterGeo, darkMat);
  thrusterPodF.position.set(0, -0.06, 0.45);
  hoverboard.add(thrusterPodF);
  const thrusterPodR = new THREE.Mesh(thrusterGeo, darkMat);
  thrusterPodR.position.set(0, -0.06, -0.45);
  hoverboard.add(thrusterPodR);

  const glowRingGeo = new THREE.TorusGeometry(0.12, 0.025, 8, 16);
  const hoverThrusterGlowL = new THREE.Mesh(glowRingGeo, boardGlowMat);
  hoverThrusterGlowL.rotation.x = Math.PI * 0.5;
  hoverThrusterGlowL.position.set(0, -0.11, 0.45);
  hoverboard.add(hoverThrusterGlowL);

  const hoverThrusterGlowR = new THREE.Mesh(glowRingGeo, boardGlowMat);
  hoverThrusterGlowR.rotation.x = Math.PI * 0.5;
  hoverThrusterGlowR.position.set(0, -0.11, -0.45);
  hoverboard.add(hoverThrusterGlowR);

  // 7. Ground Contact Shadow Disc
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.75, 20),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI * 0.5;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // Squash & stretch state
  let squashX = 1;
  let squashY = 1;
  let gaitPhase = 0;

  const updateCosmetics = (p: PlayerProfile) => {
    const c = getCosmeticColors(p);
    suitMat.color.set(c.skin.primaryColor);
    accentMat.color.set(c.skin.accentColor);
    helmetMesh.material = suitMat;
    earL.material = accentMat;
    earR.material = accentMat;
    coreEmissiveMat.color.set(c.backpack.emissiveColor);
    coreEmissiveMat.emissive.set(c.backpack.emissiveColor);
    packShell.material = new THREE.MeshStandardMaterial({
      color: c.backpack.primaryColor,
      roughness: 0.65,
      metalness: 0.35,
    });
    boardDeckMat.color.set(c.hoverboard.primaryColor);
    boardAccentMat.color.set(c.hoverboard.accentColor);
    boardGlowMat.color.set(c.hoverboard.emissiveColor);
    boardGlowMat.emissive.set(c.hoverboard.emissiveColor);
  };
  updateCosmetics(profile);

  const triggerSquash = (sx: number, sy: number) => {
    squashX = sx;
    squashY = sy;
  };

  const updateAnimation = (
    state: AnimationState,
    dt: number,
    elapsed: number,
    speed: number,
    gravityDir: 1 | -1,
    turnLean: number,
    trickPitch: number,
    trickRoll: number,
    trickYaw: number,
  ) => {
    // Exponential damping of squash & stretch
    squashX = THREE.MathUtils.damp(squashX, 1, 12, dt);
    squashY = THREE.MathUtils.damp(squashY, 1, 12, dt);
    bodyPivot.scale.set(squashX, squashY, squashX);

    // Smooth gravity flip orientation
    const targetFlipZ = gravityDir === -1 ? Math.PI : 0;
    bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, targetFlipZ, 11, dt);
    bodyPivot.position.y = THREE.MathUtils.damp(
      bodyPivot.position.y,
      gravityDir === -1 ? 1.7 : 0,
      11,
      dt,
    );

    // Rift Core rotation
    riftCoreCrystal.rotation.y += dt * 2.4;
    riftCoreCrystal.rotation.x = Math.sin(elapsed * 2.0) * 0.25;
    riftCoreRing.rotation.z -= dt * 1.6;

    const isBoard = state === 'hoverboard' || state === 'hoverJump' || state === 'hoverLand';
    hoverboard.visible = isBoard;

    // Distance-synced gait phase so character never skates
    gaitPhase += dt * Math.max(2.2, speed * 1.15);

    let targetTorsoY = 0.88;
    let targetTorsoPitch = 0;
    let targetTorsoYaw = 0;
    let targetTorsoRoll = 0;
    let targetLArmX = 0;
    let targetRArmX = 0;
    let targetLArmZ = 0.14;
    let targetRArmZ = -0.14;
    let targetLLegX = 0;
    let targetRLegX = 0;
    let targetHeadPitch = 0;

    if (isBoard) {
      targetTorsoY = 1.06 + Math.sin(elapsed * 5.0) * 0.03;
      targetTorsoYaw = -Math.PI * 0.38;
      targetTorsoPitch = 0.08;
      targetTorsoRoll = -turnLean * 0.55;
      targetLArmZ = 0.72;
      targetRArmZ = -0.72;
      targetLArmX = -0.2;
      targetRArmX = 0.2;
      targetLLegX = 0.18;
      targetRLegX = -0.18;
      hoverboard.position.y = 0.22 + Math.sin(elapsed * 6.0) * 0.03;
      hoverboard.rotation.set(trickPitch, trickYaw, -turnLean * 0.45 + trickRoll);
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, targetTorsoPitch + trickPitch * 0.6, 14, dt);
      torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, targetTorsoRoll + trickRoll * 0.6, 14, dt);
      torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, targetTorsoYaw + trickYaw * 0.5, 14, dt);
      leftLeg.position.y = THREE.MathUtils.damp(leftLeg.position.y, 0.84, 14, dt);
      rightLeg.position.y = THREE.MathUtils.damp(rightLeg.position.y, 0.84, 14, dt);
    } else {
      leftLeg.position.y = THREE.MathUtils.damp(leftLeg.position.y, 0.64, 14, dt);
      rightLeg.position.y = THREE.MathUtils.damp(rightLeg.position.y, 0.64, 14, dt);

      switch (state) {
        case 'idle': {
          targetTorsoY = 0.88 + Math.sin(elapsed * 2.4) * 0.025;
          targetLArmX = Math.sin(elapsed * 2.4) * 0.06;
          targetRArmX = -Math.sin(elapsed * 2.4) * 0.06;
          break;
        }
        case 'walk':
        case 'run':
        case 'sprint': {
          const amp = state === 'sprint' ? 0.95 : state === 'run' ? 0.72 : 0.45;
          targetTorsoY = 0.88 + Math.abs(Math.sin(gaitPhase)) * 0.07;
          targetTorsoPitch = state === 'sprint' ? 0.24 : 0.12;
          targetLLegX = Math.sin(gaitPhase) * amp;
          targetRLegX = -Math.sin(gaitPhase) * amp;
          targetLArmX = -Math.sin(gaitPhase) * amp * 0.85;
          targetRArmX = Math.sin(gaitPhase) * amp * 0.85;
          break;
        }
        case 'jump':
        case 'vault':
        case 'climb': {
          targetTorsoY = 0.96;
          targetTorsoPitch = -0.1;
          targetLArmX = -2.2;
          targetRArmX = -1.6;
          targetLLegX = 0.55;
          targetRLegX = -0.35;
          break;
        }
        case 'fall':
        case 'glide': {
          targetTorsoY = 0.9;
          targetLArmZ = 1.1;
          targetRArmZ = -1.1;
          targetLLegX = 0.25;
          targetRLegX = -0.2;
          break;
        }
        case 'slide': {
          targetTorsoY = 0.56;
          targetTorsoPitch = -0.65;
          targetLArmZ = 0.55;
          targetRArmZ = -0.55;
          targetLLegX = -0.9;
          targetRLegX = -0.4;
          break;
        }
        case 'roll': {
          targetTorsoY = 0.62;
          targetTorsoPitch = elapsed * 14.0;
          break;
        }
        case 'wallrun': {
          targetTorsoY = 0.92;
          targetTorsoRoll = turnLean * 0.45;
          targetLLegX = Math.sin(gaitPhase * 1.4) * 0.75;
          targetRLegX = -Math.sin(gaitPhase * 1.4) * 0.75;
          targetLArmZ = 0.6;
          targetRArmZ = -0.6;
          break;
        }
        case 'land': {
          targetTorsoY = 0.76;
          targetTorsoPitch = 0.28;
          targetLLegX = -0.35;
          targetRLegX = -0.35;
          break;
        }
        case 'victory': {
          targetTorsoY = 0.92 + Math.abs(Math.sin(elapsed * 4.5)) * 0.14;
          targetLArmX = -2.5;
          targetRArmX = -2.5;
          targetTorsoYaw = Math.sin(elapsed * 2.5) * 0.3;
          break;
        }
        case 'defeat': {
          targetTorsoY = 0.65;
          targetTorsoPitch = 0.5;
          targetHeadPitch = 0.4;
          break;
        }
      }

      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, targetTorsoPitch, 14, dt);
      torso.rotation.y = THREE.MathUtils.damp(torso.rotation.y, targetTorsoYaw, 14, dt);
      torso.rotation.z = THREE.MathUtils.damp(torso.rotation.z, targetTorsoRoll, 14, dt);
    }

    torso.position.y = THREE.MathUtils.damp(torso.position.y, targetTorsoY, 14, dt);
    head.rotation.x = THREE.MathUtils.damp(head.rotation.x, targetHeadPitch, 12, dt);
    leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, targetLArmX, 14, dt);
    rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, targetRArmX, 14, dt);
    leftArm.rotation.z = THREE.MathUtils.damp(leftArm.rotation.z, targetLArmZ, 14, dt);
    rightArm.rotation.z = THREE.MathUtils.damp(rightArm.rotation.z, targetRArmZ, 14, dt);
    leftLeg.rotation.x = THREE.MathUtils.damp(leftLeg.rotation.x, targetLLegX, 14, dt);
    rightLeg.rotation.x = THREE.MathUtils.damp(rightLeg.rotation.x, targetRLegX, 14, dt);
  };

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    riftCoreCrystal,
    riftCoreRing,
    hoverboard,
    hoverThrusterGlowL,
    hoverThrusterGlowR,
    contactShadow,
    updateCosmetics,
    updateAnimation,
    triggerSquash,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
    },
  };
}
