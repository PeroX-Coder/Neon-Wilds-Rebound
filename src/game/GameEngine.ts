import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  ABILITY_CONFIG,
  GRAPHICS_PRESETS,
  PALETTE,
  PHYSICS_CONFIG,
  WORLD_ORDER,
} from './GameConfig';
import {
  advancePlatformState,
  BubbleZone,
  calculateHoverboardTrickScore,
  computeJumpVelocity,
  isAbilityReady,
  PlatformRuntimeState,
  resolvePlayerCollisions,
} from './physics/CollisionMath';
import { createNovaRig, NovaRig } from './rendering/CharacterBuilder';
import { PooledParticleSystem } from './rendering/ParticleSystem';
import { createProceduralTexturePack, ProceduralTexturePack } from './rendering/ProceduralTextures';
import { buildWorldScene, BuiltWorldScene, syncWorldDynamicMeshes } from './rendering/WorldBuilder';
import { AudioManager } from './systems/AudioManager';
import {
  awardXp,
  checkWorldUnlockNext,
  evaluateMissions,
  getCosmeticColors,
  getMissionProgress,
  MISSIONS,
  recordAbilityUse,
  unlockAchievement,
} from './systems/ProgressionSystem';
import { saveManager } from './backend/SaveManager';
import { platformAdapter } from './integration/EosenAdapter';
import {
  AbilityCooldownSnapshot,
  AbilityId,
  AnimationState,
  GameScreenState,
  HudSnapshot,
  PlayerProfile,
  WorldDef,
  WorldId,
} from './types';
import { WORLDS } from './worlds/WorldDefinitions';

// Scratch vectors outside animation loop (Zero GC)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export interface MobileInputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (forward negative or positive handled cleanly)
  sprint: boolean;
}

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onToast: (msg: string) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private isSoftwareGl = false;
  private envMap!: THREE.Texture;
  private resizeObserver: ResizeObserver | null = null;

  private dirLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private textures!: ProceduralTexturePack;
  private particles!: PooledParticleSystem;
  private nova!: NovaRig;
  private builtWorld: BuiltWorldScene | null = null;

  // Dynamic VFX meshes
  private pulseWaveMesh!: THREE.Mesh;
  private pulseWaveTimer = 0;
  private timeBubbleMesh!: THREE.Mesh;
  private timeBubbleZone: (BubbleZone & { remaining: number }) | null = null;
  private riftBridgeMesh!: THREE.Mesh;
  private riftBridgePlat: PlatformRuntimeState | null = null;
  private riftBridgeRemaining = 0;

  // Game & World State
  private profile: PlayerProfile;
  private audio: AudioManager;
  private screen: GameScreenState = 'loading';
  private worldId: WorldId = 'cloudbreak';
  private world!: WorldDef;
  private platforms: PlatformRuntimeState[] = [];
  private activatedCheckpoints = new Set<string>();
  private activatedSwitches = new Set<string>();
  private cubeStates: Array<{ id: string; x: number; y: number; z: number; vx: number; vz: number; size: number }> = [];

  // Player Physics State
  private pos = new THREE.Vector3(0, 1.5, 5);
  private vel = new THREE.Vector3(0, 0, 0);
  private yaw = 0;
  private camYaw = 0;
  private camPitch = 0.28;
  private camDistance = 7.4;
  private camTrauma = 0;
  private grounded = false;
  private groundPlatId: string | null = null;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private doubleJumpUsed = false;
  private isSprinting = false;
  private slideTimer = 0;
  private rollTimer = 0;
  private wallRunTimer = 0;
  private wallNormalX = 0;
  private wallNormalZ = 0;
  private isGrinding = false;
  private isHoverboarding = false;
  private gravityDir: 1 | -1 = 1;
  private gravityTimer = 0;
  private phaseDashTimer = 0;
  private hitstopTimer = 0;
  private simTimeScale = 1;
  private animState: AnimationState = 'idle';
  private currentAreaName = 'Arrival Island';
  private currentCheckpoint = { id: 'cp_start', name: 'Arrival Plaza', x: 0, y: 1.5, z: 5 };

  // Hoverboard Tricks & Race State
  private trickPitch = 0;
  private trickRoll = 0;
  private trickYaw = 0;
  private airFrontFlips = 0;
  private airBackFlips = 0;
  private airBarrelRolls = 0;
  private airSpins = 0;
  private hoverTrickScore = 0;
  private hoverComboCount = 0;
  private hoverLastTrickLabel = '';
  private raceActive = false;
  private raceElapsed = 0;
  private raceRingIndex = 0;

  // Vine Swing State
  private attachedVineId: string | null = null;
  private vineAngle = 0;
  private vineAngVel = 0;

  // Cooldowns
  private cooldowns: Record<AbilityId, number> = {
    pulse: 0,
    gravity: 0,
    dash: 0,
    timeBubble: 0,
    bridge: 0,
  };

  // Run Metrics
  private runTimeSec = 0;
  private runShards = 0;
  private runPrisms = 0;
  private tutorialHint: string | null = null;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private interactPrompt: string | null = null;
  private victoryStats: HudSnapshot['victoryStats'] = null;
  private saveStatus: HudSnapshot['saveStatus'] = 'saved';

  // Input State
  private keysHeld = new Set<string>();
  private jumpHeld = false;
  private mobileInput: MobileInputState = { moveX: 0, moveY: 0, sprint: false };
  private isDraggingMouse = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Loop & Timing
  private frameId = 0;
  private lastTimeMs = 0;
  private elapsed = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    profile: PlayerProfile,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onToast: (msg: string) => void,
  ) {
    this.container = container;
    this.profile = profile;
    this.onHudUpdate = onHudUpdate;
    this.onToast = onToast;
    this.audio = new AudioManager(profile.settings);

    this.initRendererAndScene();
    this.loadWorld(this.worldId, false);
    this.attachEvents();
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setSize(w, h);
    this.applyGraphicsQuality();

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.15, 600);

    // Mandatory studio environment map on every device (calibrated intensity prevents white washout)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // Balanced warm/cool lighting rig + subtle opposite fill light for consistent visibility in all areas
    this.hemiLight = new THREE.HemisphereLight(0xa8ecff, 0x593a6e, 0.62);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xffbd73, 1.15);
    this.dirLight.position.set(28, 48, 24);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 140;
    const d = 48;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.fillLight = new THREE.DirectionalLight(0xa8ecff, 0.34);
    this.fillLight.position.set(-22, -10, -24);
    this.scene.add(this.fillLight);
    this.scene.add(this.fillLight.target);

    this.textures = createProceduralTexturePack(this.renderer.capabilities.getMaxAnisotropy());
    // Ensure GPU textures are initialized immediately before first draw
    this.renderer.initTexture(this.textures.grassMap);
    this.renderer.initTexture(this.textures.stoneBump);
    this.renderer.initTexture(this.textures.neonGridMap);
    this.renderer.initTexture(this.textures.woodMap);
    this.renderer.initTexture(this.textures.crystalBump);
    this.renderer.initTexture(this.textures.contactShadowMap);

    this.particles = new PooledParticleSystem(this.isSoftwareGl ? 120 : 260);
    this.scene.add(this.particles.mesh);

    this.nova = createNovaRig(this.profile, this.textures.contactShadowMap);
    this.scene.add(this.nova.root);

    // Ability VFX meshes
    this.pulseWaveMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.08, 8, 32),
      new THREE.MeshBasicMaterial({ color: PALETTE.electricCyan, transparent: true, opacity: 0.8 }),
    );
    this.pulseWaveMesh.rotation.x = Math.PI * 0.5;
    this.pulseWaveMesh.visible = false;
    this.scene.add(this.pulseWaveMesh);

    this.timeBubbleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(ABILITY_CONFIG.timeBubble.radius, 24, 18),
      new THREE.MeshBasicMaterial({
        color: PALETTE.mintGreen,
        transparent: true,
        opacity: 0.16,
        wireframe: true,
      }),
    );
    this.timeBubbleMesh.visible = false;
    this.scene.add(this.timeBubbleMesh);

    this.riftBridgeMesh = new THREE.Mesh(
      new THREE.BoxGeometry(ABILITY_CONFIG.bridge.width, 0.45, ABILITY_CONFIG.bridge.length),
      new THREE.MeshStandardMaterial({
        color: PALETTE.solarOrange,
        emissive: PALETTE.solarOrange,
        emissiveIntensity: 1.3,
        transparent: true,
        opacity: 0.86,
      }),
    );
    this.riftBridgeMesh.visible = false;
    this.scene.add(this.riftBridgeMesh);

    // Optional GPU post-processing bloom with HalfFloat RT + OutputPass so tone mapping & sRGB match 1:1
    if (!this.isSoftwareGl) {
      const renderTarget = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
      });
      this.composer = new EffectComposer(this.renderer, renderTarget);
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.24, 0.32, 1.08);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }
  }

  applyGraphicsQuality(): void {
    const preset = GRAPHICS_PRESETS[this.profile.settings.graphicsQuality];
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap);
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && preset.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.composer) {
      const w = Math.max(1, this.container.clientWidth || window.innerWidth);
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.enabled = !this.isSoftwareGl && preset.bloom;
    }
  }

  updateProfile(profile: PlayerProfile): void {
    this.profile = profile;
    this.audio.updateSettings(profile.settings);
    this.applyGraphicsQuality();
    this.nova.updateCosmetics(profile);
    this.emitHudSnapshot();
  }

  getProfile(): PlayerProfile {
    return this.profile;
  }

  loadWorld(worldId: WorldId, startImmediately: boolean): void {
    this.worldId = worldId;
    this.world = WORLDS[worldId];
    this.audio.setWorld(worldId);

    if (this.builtWorld) {
      this.scene.remove(this.builtWorld.group);
      this.builtWorld.dispose();
      this.builtWorld = null;
    }

    // Fog & Lighting match world palette
    this.scene.background = new THREE.Color(this.world.fogColor);
    this.scene.fog = new THREE.FogExp2(this.world.fogColor, this.world.fogDensity);
    this.dirLight.color.set(this.world.sunColor);
    this.fillLight.color.set(this.world.hemiSky);
    this.hemiLight.color.set(this.world.hemiSky);
    this.hemiLight.groundColor.set(this.world.hemiGround);

    this.activatedSwitches.clear();
    this.activatedCheckpoints.clear();
    const collectedSet = new Set(this.profile.collectedIds);

    const preset = GRAPHICS_PRESETS[this.profile.settings.graphicsQuality];
    this.builtWorld = buildWorldScene(
      this.world,
      this.textures,
      collectedSet,
      this.activatedCheckpoints,
      this.activatedSwitches,
      preset.envDetail,
    );
    this.scene.add(this.builtWorld.group);

    this.platforms = this.world.platforms.map((def) => ({
      def,
      x: def.x,
      y: def.y,
      z: def.z,
      dx: 0,
      dy: 0,
      dz: 0,
      active: !def.hiddenUntilSwitchId,
      localTime: 0,
    }));

    this.cubeStates = this.world.movableCubes.map((c) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      z: c.z,
      vx: 0,
      vz: 0,
      size: c.size,
    }));

    // Reset spawn or saved checkpoint
    this.currentAreaName = this.world.areas[0] ?? this.world.name;
    this.currentCheckpoint = {
      id: 'spawn',
      name: this.currentAreaName,
      x: this.world.spawn.x,
      y: this.world.spawn.y,
      z: this.world.spawn.z,
    };

    this.respawnAtCheckpoint();
    this.runTimeSec = 0;
    this.runShards = 0;
    this.runPrisms = 0;
    this.victoryStats = null;
    this.raceActive = false;
    this.raceElapsed = 0;
    this.raceRingIndex = 0;
    this.timeBubbleZone = null;
    this.timeBubbleMesh.visible = false;
    this.riftBridgePlat = null;
    this.riftBridgeMesh.visible = false;
    this.cooldowns = { pulse: 0, gravity: 0, dash: 0, timeBubble: 0, bridge: 0 };

    this.dirLight.position.set(this.pos.x + 24, this.pos.y + 42, this.pos.z + 20);
    this.dirLight.target.position.copy(this.pos);
    this.dirLight.target.updateMatrixWorld();
    this.fillLight.position.set(this.pos.x - 20, this.pos.y - 10, this.pos.z - 22);
    this.fillLight.target.position.copy(this.pos);
    this.fillLight.target.updateMatrixWorld();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    if (startImmediately) {
      this.setScreen('playing');
    } else {
      this.update(0.016);
      this.render();
      this.emitHudSnapshot();
    }
  }

  setScreen(next: GameScreenState): void {
    this.screen = next;
    document.body.dataset.state = next;
    if (next === 'playing') {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      this.keysHeld.clear();
      this.audio.unlockAndStartMusic(this.worldId);
      this.audio.pauseMusic(false);
    } else {
      this.keysHeld.clear();
      this.isDraggingMouse = false;
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      this.audio.pauseMusic(next === 'paused');
    }
    this.update(0.016);
    this.render();
    this.emitHudSnapshot();
  }

  startGame(worldId?: WorldId): void {
    if (worldId && worldId !== this.worldId) {
      this.loadWorld(worldId, true);
    } else {
      this.setScreen('playing');
    }
  }

  restartRun(): void {
    this.loadWorld(this.worldId, true);
  }

  respawnAtCheckpoint(): void {
    this.pos.set(this.currentCheckpoint.x, this.currentCheckpoint.y + 0.3, this.currentCheckpoint.z);
    this.vel.set(0, 0, 0);
    this.yaw = 0;
    this.camYaw = 0;
    this.gravityDir = 1;
    this.gravityTimer = 0;
    this.phaseDashTimer = 0;
    this.attachedVineId = null;
    this.isGrinding = false;
    this.doubleJumpUsed = false;
    this.nova.root.position.copy(this.pos);
    this.nova.root.rotation.y = Math.PI;
  }

  startLoop(): void {
    this.lastTimeMs = performance.now();
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTimeMs) / 1000;
      this.lastTimeMs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt);
      this.render();

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    this.elapsed += dt;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
        this.emitHudSnapshot();
      }
    }

    if (this.screen === 'title' || this.screen === 'loading') {
      // Live animated title backdrop: gently sway behind Nova while keeping left menu negative space clear
      const orbitAngle = 0.36 + Math.sin(this.elapsed * 0.25) * 0.28;
      const targetX = this.world.spawn.x + Math.sin(orbitAngle) * 7.6;
      const targetZ = this.world.spawn.z + Math.cos(orbitAngle) * 7.6;
      this.camera.position.set(targetX, this.world.spawn.y + 3.1, targetZ);
      this.camera.lookAt(this.world.spawn.x - 1.6, this.world.spawn.y + 1.5, this.world.spawn.z - 8);
      this.nova.root.position.set(this.world.spawn.x, this.world.spawn.y - 0.5, this.world.spawn.z);
      this.nova.root.rotation.y = Math.PI;
      this.nova.updateAnimation('idle', dt, this.elapsed, 0, 1, 0, 0, 0, 0);
      this.dirLight.position.set(this.world.spawn.x + 24, this.world.spawn.y + 42, this.world.spawn.z + 20);
      this.dirLight.target.position.set(this.world.spawn.x, this.world.spawn.y, this.world.spawn.z);
      this.dirLight.target.updateMatrixWorld();
      this.fillLight.position.set(this.world.spawn.x - 20, this.world.spawn.y - 10, this.world.spawn.z - 22);
      this.fillLight.target.position.set(this.world.spawn.x, this.world.spawn.y, this.world.spawn.z);
      this.fillLight.target.updateMatrixWorld();
      if (this.builtWorld) {
        for (let i = 0; i < this.platforms.length; i++) {
          advancePlatformState(this.platforms[i], dt, null, this.activatedSwitches);
        }
        syncWorldDynamicMeshes(this.builtWorld, this.platforms, this.elapsed);
      }
      this.particles.update(dt);
      return;
    }

    if (this.screen === 'paused' || this.screen === 'gameover') {
      return;
    }

    // Playing state simulation
    this.runTimeSec += dt;
    if (this.raceActive) {
      this.raceElapsed += dt;
    }

    // Cooldowns & active timers
    for (const k of Object.keys(this.cooldowns) as AbilityId[]) {
      if (this.cooldowns[k] > 0) {
        this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
      }
    }

    if (this.pulseWaveTimer > 0) {
      this.pulseWaveTimer -= dt;
      const progress = 1 - this.pulseWaveTimer / ABILITY_CONFIG.pulse.duration;
      const scale = 0.5 + progress * ABILITY_CONFIG.pulse.radius;
      this.pulseWaveMesh.scale.setScalar(scale);
      (this.pulseWaveMesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - progress);
      if (this.pulseWaveTimer <= 0) this.pulseWaveMesh.visible = false;
    }

    if (this.timeBubbleZone) {
      this.timeBubbleZone.remaining -= dt;
      this.timeBubbleMesh.rotation.y += dt * 0.6;
      if (this.timeBubbleZone.remaining <= 0) {
        this.timeBubbleZone = null;
        this.timeBubbleMesh.visible = false;
      }
    }

    if (this.riftBridgePlat) {
      this.riftBridgeRemaining -= dt;
      const mat = this.riftBridgeMesh.material as THREE.MeshStandardMaterial;
      mat.opacity = this.riftBridgeRemaining < 1.5 ? 0.35 + Math.abs(Math.sin(this.elapsed * 12)) * 0.45 : 0.86;
      if (this.riftBridgeRemaining <= 0) {
        this.riftBridgePlat = null;
        this.riftBridgeMesh.visible = false;
      }
    }

    if (this.gravityDir === -1) {
      this.gravityTimer -= dt;
      if (this.gravityTimer <= 0) {
        this.gravityDir = 1;
        this.showToast('Gravity Restored');
      }
    }

    // Hitstop freeze for heavy impacts while keeping camera/particles ticking
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.particles.update(dt);
      this.updateCamera(dt);
      return;
    }

    const simDt = dt * this.simTimeScale;

    // Advance world platforms (applying Time Bubble selective scaling)
    for (let i = 0; i < this.platforms.length; i++) {
      advancePlatformState(this.platforms[i], simDt, this.timeBubbleZone, this.activatedSwitches);
    }
    if (this.builtWorld) {
      syncWorldDynamicMeshes(this.builtWorld, this.platforms, this.elapsed);
    }

    // Update Nova movement & physics
    this.updatePlayerPhysics(simDt);
    this.updateInteractionsAndCollectibles(simDt);
    this.particles.update(dt);
    this.updateCamera(dt);

    // Move directional & fill light targets near player for crisp shadow frustum & consistent lighting in every area
    this.dirLight.position.set(this.pos.x + 24, this.pos.y + 42, this.pos.z + 20);
    this.dirLight.target.position.copy(this.pos);
    this.dirLight.target.updateMatrixWorld();
    this.fillLight.position.set(this.pos.x - 20, this.pos.y - 10, this.pos.z - 22);
    this.fillLight.target.position.copy(this.pos);
    this.fillLight.target.updateMatrixWorld();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.085) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private updatePlayerPhysics(dt: number): void {
    const kb = this.profile.settings.keyBindings;
    let inX = 0;
    let inZ = 0;
    if (this.keysHeld.has(kb.forward) || this.keysHeld.has('ArrowUp')) inZ -= 1;
    if (this.keysHeld.has(kb.backward) || this.keysHeld.has('ArrowDown')) inZ += 1;
    if (this.keysHeld.has(kb.left) || this.keysHeld.has('ArrowLeft')) inX -= 1;
    if (this.keysHeld.has(kb.right) || this.keysHeld.has('ArrowRight')) inX += 1;

    // Merge mobile analog joystick
    if (Math.abs(this.mobileInput.moveX) > 0.08 || Math.abs(this.mobileInput.moveY) > 0.08) {
      inX = this.mobileInput.moveX;
      inZ = this.mobileInput.moveY;
    }

    const inputLen = Math.hypot(inX, inZ);
    if (inputLen > 1) {
      inX /= inputLen;
      inZ /= inputLen;
    }

    this.isSprinting =
      this.keysHeld.has(kb.sprint) || this.keysHeld.has('ShiftRight') || this.mobileInput.sprint;

    // Vine swinging state
    if (this.attachedVineId) {
      const vine = this.world.vines.find((v) => v.id === this.attachedVineId);
      if (!vine) {
        this.attachedVineId = null;
      } else {
        this.vineAngVel += (-Math.sin(this.vineAngle) * 9.5 + inZ * -12) * dt;
        this.vineAngVel *= 0.992;
        this.vineAngle += this.vineAngVel * dt;
        const vyPos = vine.anchorY - Math.cos(this.vineAngle) * vine.length;
        const vzPos = vine.anchorZ + Math.sin(this.vineAngle) * vine.length;
        this.pos.set(vine.anchorX, vyPos - 1.2, vzPos);
        this.vel.set(0, Math.sin(this.vineAngle) * 5, Math.cos(this.vineAngle) * this.vineAngVel * vine.length);
        const vineMesh = this.builtWorld?.vineMeshes.get(vine.id);
        if (vineMesh) vineMesh.rotation.x = -this.vineAngle;
        if (this.jumpBufferTimer > 0) {
          this.jumpBufferTimer = 0;
          this.attachedVineId = null;
          this.vel.y = PHYSICS_CONFIG.jumpVelocity * 1.1;
          this.vel.z = -12.5;
          this.audio.playJump(false);
        }
        this.nova.root.position.copy(this.pos);
        this.nova.updateAnimation('climb', dt, this.elapsed, 8, 1, 0, 0, 0, 0);
        return;
      }
    }

    // Carry player with moving ground platform
    if (this.grounded && this.groundPlatId) {
      const gp = this.platforms.find((p) => p.def.id === this.groundPlatId);
      if (gp) {
        this.pos.x += gp.dx;
        this.pos.y += gp.dy;
        this.pos.z += gp.dz;
      }
    }

    // Camera-relative world movement direction
    _fwd.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _moveDir.set(0, 0, 0).addScaledVector(_fwd, -inZ).addScaledVector(_right, inX);
    if (_moveDir.lengthSq() > 0.001) _moveDir.normalize();

    let turnLean = 0;

    if (this.phaseDashTimer > 0) {
      this.phaseDashTimer -= dt;
      const dashDirX = -Math.sin(this.yaw);
      const dashDirZ = -Math.cos(this.yaw);
      this.vel.x = dashDirX * ABILITY_CONFIG.dash.speed;
      this.vel.z = dashDirZ * ABILITY_CONFIG.dash.speed;
      this.vel.y = 0;
      this.particles.emitBurst(this.pos.x, this.pos.y + 0.9, this.pos.z, 2, PALETTE.dreamPink, 2.5, 0.9, 0.3, 0);
    } else if (this.isHoverboarding) {
      // Hoverboard steering & air trick controls
      if (this.grounded) {
        const targetSpeed = this.isSprinting
          ? PHYSICS_CONFIG.hoverBoostSpeed
          : PHYSICS_CONFIG.hoverBaseSpeed;
        if (inputLen > 0.05) {
          const targetYaw = Math.atan2(-_moveDir.x, -_moveDir.z);
          let diff = targetYaw - this.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          turnLean = THREE.MathUtils.clamp(diff * 1.4, -1, 1);
          this.yaw += diff * Math.min(1, dt * 6.5);
          const fwdX = -Math.sin(this.yaw);
          const fwdZ = -Math.cos(this.yaw);
          const curSpeed = Math.hypot(this.vel.x, this.vel.z);
          const newSpeed = THREE.MathUtils.damp(curSpeed, targetSpeed * inputLen, 5.5, dt);
          this.vel.x = fwdX * newSpeed;
          this.vel.z = fwdZ * newSpeed;
        } else {
          this.vel.x = THREE.MathUtils.damp(this.vel.x, 0, 2.2, dt);
          this.vel.z = THREE.MathUtils.damp(this.vel.z, 0, 2.2, dt);
        }
        // Hover trail particles
        if (Math.hypot(this.vel.x, this.vel.z) > 4) {
          const colors = getCosmeticColors(this.profile);
          this.particles.emitBurst(
            this.pos.x,
            this.pos.y + 0.2,
            this.pos.z,
            1,
            colors.trail.primaryColor,
            1.4,
            0.85,
            0.35,
            0,
          );
        }
      } else {
        // Mid-air hoverboard tricks! W/S flips, A/D barrel roll / spin
        if (inZ < -0.2) {
          this.trickPitch -= dt * 7.2;
          if (Math.abs(this.trickPitch) >= Math.PI * 1.8) {
            this.trickPitch = 0;
            this.airFrontFlips += 1;
          }
        } else if (inZ > 0.2) {
          this.trickPitch += dt * 7.2;
          if (Math.abs(this.trickPitch) >= Math.PI * 1.8) {
            this.trickPitch = 0;
            this.airBackFlips += 1;
          }
        }
        if (Math.abs(inX) > 0.2) {
          if (this.isSprinting) {
            this.trickYaw += Math.sign(inX) * dt * 8.2;
            if (Math.abs(this.trickYaw) >= Math.PI * 1.8) {
              this.trickYaw = 0;
              this.airSpins += 1;
            }
          } else {
            this.trickRoll += Math.sign(inX) * dt * 7.8;
            if (Math.abs(this.trickRoll) >= Math.PI * 1.8) {
              this.trickRoll = 0;
              this.airBarrelRolls += 1;
            }
          }
        }
      }
    } else {
      // On-foot movement
      const targetTopSpeed =
        this.slideTimer > 0
          ? PHYSICS_CONFIG.slideSpeed
          : this.isSprinting
            ? PHYSICS_CONFIG.sprintSpeed
            : PHYSICS_CONFIG.runSpeed;

      const accel = this.grounded ? PHYSICS_CONFIG.groundAcceleration : PHYSICS_CONFIG.airAcceleration;

      if (this.slideTimer > 0) {
        this.slideTimer -= dt;
      } else if (inputLen > 0.05) {
        const targetVx = _moveDir.x * targetTopSpeed * inputLen;
        const targetVz = _moveDir.z * targetTopSpeed * inputLen;
        this.vel.x = THREE.MathUtils.damp(this.vel.x, targetVx, accel * 0.22, dt);
        this.vel.z = THREE.MathUtils.damp(this.vel.z, targetVz, accel * 0.22, dt);

        const targetYaw = Math.atan2(-_moveDir.x, -_moveDir.z);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        turnLean = THREE.MathUtils.clamp(diff, -1, 1);
        this.yaw += diff * Math.min(1, dt * 14);
      } else if (this.grounded) {
        this.vel.x = THREE.MathUtils.damp(this.vel.x, 0, PHYSICS_CONFIG.groundFriction, dt);
        this.vel.z = THREE.MathUtils.damp(this.vel.z, 0, PHYSICS_CONFIG.groundFriction, dt);
      }
    }

    if (this.rollTimer > 0) this.rollTimer -= dt;

    // Gravity (reduced during wall-run)
    const gravScale = this.wallRunTimer > 0 ? PHYSICS_CONFIG.wallRunGravityScale : 1.0;
    this.vel.y -= PHYSICS_CONFIG.gravity * this.gravityDir * gravScale * dt;
    this.vel.y = THREE.MathUtils.clamp(this.vel.y, -42, 42);

    // Wind tunnels
    for (const wt of this.world.windTunnels) {
      const dx = this.pos.x - wt.x;
      const dz = this.pos.z - wt.z;
      if (dx * dx + dz * dz <= wt.radius * wt.radius && this.pos.y >= wt.y - 1 && this.pos.y <= wt.y + wt.height) {
        this.vel.x += wt.force.x * dt;
        this.vel.y += wt.force.y * dt;
        this.vel.z += wt.force.z * dt;
        this.doubleJumpUsed = false;
      }
    }

    // Coyote time & Jump buffer
    if (this.grounded) {
      this.coyoteTimer = PHYSICS_CONFIG.coyoteTime;
      this.doubleJumpUsed = false;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      if (this.wallRunTimer > 0) {
        // Wall jump!
        this.jumpBufferTimer = 0;
        this.wallRunTimer = 0;
        this.vel.y = PHYSICS_CONFIG.wallJumpUp * this.gravityDir;
        this.vel.x += this.wallNormalX * PHYSICS_CONFIG.wallJumpAway;
        this.vel.z += this.wallNormalZ * PHYSICS_CONFIG.wallJumpAway;
        this.audio.playJump(true);
        this.nova.triggerSquash(0.84, 1.2);
      } else if (this.coyoteTimer > 0) {
        // Primary jump
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.grounded = false;
        this.vel.y = computeJumpVelocity(this.isHoverboarding, this.isSprinting, this.gravityDir);
        this.audio.playJump(false);
        this.nova.triggerSquash(0.84, 1.2);
        this.particles.emitBurst(this.pos.x, this.pos.y + 0.1, this.pos.z, 6, PALETTE.cloudWhite, 3.2, 0.8, 0.4, -3);
      } else if (!this.doubleJumpUsed && !this.isHoverboarding) {
        // Double jump
        this.jumpBufferTimer = 0;
        this.doubleJumpUsed = true;
        this.vel.y = PHYSICS_CONFIG.doubleJumpVelocity * this.gravityDir;
        this.audio.playJump(true);
        this.nova.triggerSquash(0.86, 1.18);
        this.particles.emitBurst(this.pos.x, this.pos.y + 0.1, this.pos.z, 8, PALETTE.electricCyan, 3.8, 0.9, 0.45, -2);
      }
    }

    // Variable jump height cut
    if (!this.jumpHeld && !this.grounded && this.vel.y * this.gravityDir > 3.5) {
      this.vel.y *= 0.88;
    }

    // Integrate position
    const nextPos = {
      x: this.pos.x + this.vel.x * dt,
      y: this.pos.y + this.vel.y * dt,
      z: this.pos.z + this.vel.z * dt,
    };

    // Combine static/moving world platforms + temporary Rift Bridge
    const activePlats = this.riftBridgePlat ? [...this.platforms, this.riftBridgePlat] : this.platforms;

    const wasGrounded = this.grounded;
    const prevVy = this.vel.y;

    const col = resolvePlayerCollisions(
      nextPos,
      this.vel,
      PHYSICS_CONFIG.playerRadius,
      PHYSICS_CONFIG.playerHeight,
      this.gravityDir,
      activePlats,
      this.phaseDashTimer > 0,
      this.world.phaseBarriers,
    );

    this.pos.set(col.x, col.y, col.z);
    this.vel.set(col.vx, col.vy, col.vz);
    this.grounded = col.grounded;
    this.groundPlatId = col.groundPlatformId;

    if (col.hazardHit) {
      this.camTrauma = 0.7;
      this.hitstopTimer = 0.06;
      this.showToast('Hit Laser Hazard! Respawning at Rift Anchor...');
      this.respawnAtCheckpoint();
      return;
    }

    if (col.bounceTriggered > 0) {
      this.audio.playBounce();
      this.nova.triggerSquash(0.78, 1.28);
      this.doubleJumpUsed = false;
      this.particles.emitBurst(this.pos.x, this.pos.y, this.pos.z, 12, PALETTE.dreamPink, 5.2, 1.1, 0.55, -2);
    }

    // Wall-run detection
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (!this.grounded && (col.wallNormalX !== 0 || col.wallNormalZ !== 0) && horizSpeed > PHYSICS_CONFIG.wallRunMinSpeed) {
      this.wallRunTimer = 0.2;
      this.wallNormalX = col.wallNormalX;
      this.wallNormalZ = col.wallNormalZ;
      this.doubleJumpUsed = false;
    } else {
      this.wallRunTimer = Math.max(0, this.wallRunTimer - dt);
    }

    // Ledge climb assist
    if (!this.grounded && col.ledgeGrabCandidate && this.vel.y < 1.5) {
      this.vel.y = 7.8;
      this.animState = 'vault';
    }

    // Rail grinding check
    const groundObj = this.groundPlatId ? activePlats.find((p) => p.def.id === this.groundPlatId) : null;
    this.isGrinding = Boolean(this.grounded && groundObj?.def.style === 'rail');
    if (this.isGrinding) {
      const railSpeed = Math.max(16, horizSpeed);
      this.vel.z = -railSpeed;
      this.particles.emitBurst(this.pos.x, this.pos.y + 0.1, this.pos.z, 2, PALETTE.sunshineYellow, 3.0, 0.7, 0.25, -5);
    }

    // Landing feedback & Hoverboard trick resolution
    if (!wasGrounded && this.grounded) {
      const impact = Math.abs(prevVy);
      const heavy = impact > 18;
      this.audio.playLand(heavy);
      this.nova.triggerSquash(heavy ? 1.25 : 1.14, heavy ? 0.75 : 0.86);
      this.particles.emitBurst(this.pos.x, this.pos.y + 0.05, this.pos.z, heavy ? 12 : 5, PALETTE.cloudWhite, 3.6, 0.8, 0.4, -3);
      if (heavy) {
        this.camTrauma = Math.min(1, this.camTrauma + 0.35);
      }

      if (this.gravityDir === -1) {
        const ach = unlockAchievement(this.profile, 'ach_gravity_defier');
        if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);
      }

      if (this.isHoverboarding) {
        const cleanLanding =
          Math.abs(this.trickPitch) < 0.75 &&
          Math.abs(this.trickRoll) < 0.75 &&
          Math.abs(this.trickYaw) < 0.85;
        const result = calculateHoverboardTrickScore({
          frontFlips: this.airFrontFlips,
          backFlips: this.airBackFlips,
          barrelRolls: this.airBarrelRolls,
          spins360: this.airSpins,
          speed: horizSpeed,
          cleanLanding,
        });
        if (result.points > 0) {
          this.hoverTrickScore += result.points;
          this.hoverComboCount = result.comboCount;
          this.hoverLastTrickLabel = `${result.label} (+${result.points})`;
          this.audio.playTrickLand();
          this.showToast(`Trick Combo: ${result.label} +${result.points}`);
          if (this.hoverTrickScore > this.profile.bestTrickScore) {
            this.profile.bestTrickScore = this.hoverTrickScore;
            saveManager.recordLocalLeaderboardScore(this.profile, 'tricks', this.worldId, this.hoverTrickScore);
          }
          if (result.comboCount >= 2 && cleanLanding) {
            const ach = unlockAchievement(this.profile, 'ach_perfect_landing');
            if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);
          }
          this.checkMissionsAndSave();
        }
        this.trickPitch = 0;
        this.trickRoll = 0;
        this.trickYaw = 0;
        this.airFrontFlips = 0;
        this.airBackFlips = 0;
        this.airBarrelRolls = 0;
        this.airSpins = 0;
      }
    }

    // Track discovered area
    if (groundObj?.def.areaName && groundObj.def.areaName !== this.currentAreaName) {
      this.currentAreaName = groundObj.def.areaName;
      if (!this.profile.discoveredAreas.includes(this.currentAreaName)) {
        this.profile.discoveredAreas.push(this.currentAreaName);
        this.showToast(`Discovered: ${this.currentAreaName}`);
        awardXp(this.profile, 40);
        const cbAreas = ['Arrival Island', 'Floating Garden', 'Wind Tunnel Valley', 'Ancient Rift Temple', 'Skyfall Summit'];
        if (cbAreas.every((a) => this.profile.discoveredAreas.includes(a))) {
          const ach = unlockAchievement(this.profile, 'ach_sky_explorer');
          if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);
        }
        this.checkMissionsAndSave();
      }
    }

    // Death zone respawn
    if (this.pos.y < this.world.deathY || this.pos.y > this.world.ceilingY) {
      this.showToast('Fell into the Rift — Respawning at Rift Anchor');
      this.respawnAtCheckpoint();
    }

    // Animation state resolution
    if (this.isHoverboarding) {
      this.animState = this.grounded ? 'hoverboard' : 'hoverJump';
    } else if (this.wallRunTimer > 0) {
      this.animState = 'wallrun';
    } else if (this.rollTimer > 0) {
      this.animState = 'roll';
    } else if (this.slideTimer > 0) {
      this.animState = 'slide';
    } else if (!this.grounded) {
      this.animState = this.vel.y * this.gravityDir > 0 ? 'jump' : 'fall';
    } else if (horizSpeed > 11.5) {
      this.animState = 'sprint';
    } else if (horizSpeed > 5.0) {
      this.animState = 'run';
    } else if (horizSpeed > 0.6) {
      this.animState = 'walk';
    } else {
      this.animState = 'idle';
    }

    // Update Nova transform & contact shadow
    this.nova.root.position.copy(this.pos);
    this.nova.root.rotation.y = this.yaw + Math.PI;
    this.nova.contactShadow.visible = this.grounded && this.gravityDir === 1;
    this.nova.updateAnimation(
      this.animState,
      dt,
      this.elapsed,
      horizSpeed,
      this.gravityDir,
      turnLean,
      this.trickPitch,
      this.trickRoll,
      this.trickYaw,
    );
  }

  private updateInteractionsAndCollectibles(dt: number): void {
    // 1. Collectibles
    for (const col of this.world.collectibles) {
      if (this.profile.collectedIds.includes(col.id)) continue;
      const dx = this.pos.x - col.x;
      const dy = this.pos.y + 0.85 - col.y;
      const dz = this.pos.z - col.z;
      if (dx * dx + dy * dy + dz * dz < 2.25) {
        this.profile.collectedIds.push(col.id);
        const mesh = this.builtWorld?.collectibleMeshes.get(col.id);
        if (mesh) {
          mesh.visible = false;
        }
        if (col.type === 'shard') {
          this.profile.riftShards += 1;
          this.runShards += 1;
          awardXp(this.profile, 20);
          this.audio.playCollectShard();
          this.particles.emitBurst(col.x, col.y, col.z, 12, PALETTE.electricCyan, 4.5, 0.9, 0.5, -2);
        } else if (col.type === 'prism') {
          this.profile.prismFragments += 1;
          this.runPrisms += 1;
          awardXp(this.profile, 75);
          this.audio.playCollectPrism();
          this.showToast('Prism Fragment Acquired! (+75 XP)');
          this.particles.emitBurst(col.x, col.y, col.z, 18, PALETTE.dreamPink, 5.5, 1.1, 0.65, -1);
          if (this.profile.prismFragments >= 3) {
            const ach = unlockAchievement(this.profile, 'ach_crystal_hunter');
            if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);
          }
        } else {
          this.profile.riftShards += 5;
          awardXp(this.profile, 90);
          this.audio.playCollectPrism();
          this.showToast(`Lost Memory: "${col.title}" (+5 Shards)`);
          this.particles.emitBurst(col.x, col.y, col.z, 20, PALETTE.sunshineYellow, 5.0, 1.1, 0.7, -1);
          const ach = unlockAchievement(this.profile, 'ach_secret_seeker');
          if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);
        }
        this.checkMissionsAndSave();
      }
    }

    // 2. Checkpoints (Rift Anchors)
    for (const cp of this.world.checkpoints) {
      const dx = this.pos.x - cp.x;
      const dy = this.pos.y - cp.y;
      const dz = this.pos.z - cp.z;
      if (dx * dx + dy * dy + dz * dz < 6.25) {
        if (!this.activatedCheckpoints.has(cp.id)) {
          this.activatedCheckpoints.add(cp.id);
          this.currentCheckpoint = { id: cp.id, name: cp.name, x: cp.x, y: cp.y + 0.5, z: cp.z };
          this.profile.lastCheckpointByWorld[this.worldId] = this.currentCheckpoint;
          this.audio.playCheckpoint();
          this.showToast(`Rift Anchor Activated: ${cp.name}`);
          this.particles.emitBurst(cp.x, cp.y + 1.2, cp.z, 14, PALETTE.mintGreen, 4.5, 0.9, 0.6, -1);

          const cpObj = this.builtWorld?.checkpointMeshes.get(cp.id);
          if (cpObj) {
            const mat = cpObj.ring.material as THREE.MeshStandardMaterial;
            mat.color.set(PALETTE.mintGreen);
            mat.emissive.set(PALETTE.mintGreen);
          }
          if (cp.tutorialHint) {
            this.tutorialHint = cp.tutorialHint;
          }
          const ach = unlockAchievement(this.profile, 'ach_first_steps');
          if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);
          this.checkMissionsAndSave();
        }
      }
    }

    // 3. Movable Cubes (pushable by player body + Rift Pulse)
    for (let i = 0; i < this.cubeStates.length; i++) {
      const cube = this.cubeStates[i];
      const dx = cube.x - this.pos.x;
      const dz = cube.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < cube.size * 0.75 + PHYSICS_CONFIG.playerRadius && Math.abs(cube.y - (this.pos.y + 0.8)) < 1.3) {
        const nx = dx / Math.max(0.01, dist);
        const nz = dz / Math.max(0.01, dist);
        cube.vx += nx * 12 * dt;
        cube.vz += nz * 12 * dt;
      }
      cube.x += cube.vx * dt;
      cube.z += cube.vz * dt;
      cube.vx *= 0.9;
      cube.vz *= 0.9;
      const mesh = this.builtWorld?.cubeMeshes.get(cube.id);
      if (mesh) mesh.position.set(cube.x, cube.y, cube.z);
    }

    // 4. Race Rings
    if (this.world.raceStart && this.world.raceRings.length > 0) {
      if (!this.raceActive) {
        const rs = this.world.raceStart;
        const dSq = (this.pos.x - rs.x) ** 2 + (this.pos.y - rs.y) ** 2 + (this.pos.z - rs.z) ** 2;
        if (dSq < 12) {
          this.raceActive = true;
          this.raceElapsed = 0;
          this.raceRingIndex = 0;
          this.showToast(`Hoverboard Time Trial Started! Target: ${rs.targetTimeSec}s`);
        }
      } else {
        const ring = this.world.raceRings[this.raceRingIndex];
        if (ring) {
          const dSq = (this.pos.x - ring.x) ** 2 + (this.pos.y + 0.8 - ring.y) ** 2 + (this.pos.z - ring.z) ** 2;
          if (dSq < (ring.radius + 1.1) ** 2) {
            this.audio.playCollectShard();
            this.particles.emitBurst(ring.x, ring.y, ring.z, 12, PALETTE.sunshineYellow, 5, 1, 0.5, 0);
            this.raceRingIndex += 1;
            if (this.raceRingIndex >= this.world.raceRings.length) {
              this.raceActive = false;
              const clearTime = Number(this.raceElapsed.toFixed(1));
              const prevBest = this.profile.bestRaceTimes[this.worldId];
              if (prevBest === undefined || clearTime < prevBest) {
                this.profile.bestRaceTimes[this.worldId] = clearTime;
              }
              this.profile.riftShards += 8;
              awardXp(this.profile, 120);
              this.audio.playMissionComplete();
              this.showToast(`Time Trial Complete in ${clearTime}s! (+8 Shards)`);
              saveManager.recordLocalLeaderboardScore(
                this.profile,
                'race',
                this.worldId,
                Math.round(3000 - clearTime * 30),
                clearTime,
              );
              if (clearTime <= (this.world.raceStart?.targetTimeSec ?? 30)) {
                const ach = unlockAchievement(this.profile, 'ach_speed_demon');
                if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);
              }
              this.checkMissionsAndSave();
            }
          }
        }
      }
    }

    // 5. Contextual Interact Prompt (Vine or Rift Switch)
    let prompt: string | null = null;
    for (const v of this.world.vines) {
      const dist = Math.hypot(this.pos.x - v.anchorX, this.pos.z - v.anchorZ);
      if (dist < 4.5 && !this.attachedVineId) {
        prompt = '[E] Grab Hanging Vine';
        break;
      }
    }
    if (!prompt) {
      for (const sw of this.world.switches) {
        if (this.activatedSwitches.has(sw.id)) continue;
        const dist = Math.hypot(this.pos.x - sw.x, this.pos.z - sw.z);
        if (dist < 5.5) {
          prompt = `[Q] Rift Pulse or [E] Activate ${sw.label}`;
          break;
        }
      }
    }
    this.interactPrompt = prompt;

    // 6. World Completion Portal
    const p = this.world.portal;
    const portalDistSq = (this.pos.x - p.x) ** 2 + (this.pos.y + 0.8 - (p.y + 2.5)) ** 2 + (this.pos.z - p.z) ** 2;
    if (portalDistSq < 7.5) {
      this.completeWorld();
    }
  }

  private completeWorld(): void {
    const clearTime = Number(this.runTimeSec.toFixed(1));
    const prevBest = this.profile.bestParkourTimes[this.worldId];
    if (prevBest === undefined || clearTime < prevBest) {
      this.profile.bestParkourTimes[this.worldId] = clearTime;
    }

    const bonusShards = 12;
    const bonusXp = 200;
    this.profile.riftShards += bonusShards;
    awardXp(this.profile, bonusXp);
    const nextWorld = checkWorldUnlockNext(this.worldId, this.profile);
    this.checkMissionsAndSave();

    saveManager.recordLocalLeaderboardScore(
      this.profile,
      'parkour',
      this.worldId,
      Math.round(5000 - clearTime * 20),
      clearTime,
    );
    platformAdapter.submitScore({
      category: 'parkour',
      worldId: this.worldId,
      score: Math.round(5000 - clearTime * 20),
      timeSec: clearTime,
    });

    this.audio.playMissionComplete();
    this.victoryStats = {
      worldName: this.world.name,
      clearTimeSec: clearTime,
      shardsEarned: this.runShards + bonusShards,
      trickBest: this.hoverTrickScore,
      xpEarned: bonusXp,
      nextWorldUnlocked: nextWorld,
    };
    this.setScreen('gameover');
  }

  // Triggered Abilities & Actions
  triggerAbility(id: AbilityId): void {
    if (this.screen !== 'playing') return;
    if (!isAbilityReady(this.cooldowns[id])) return;

    this.cooldowns[id] = ABILITY_CONFIG[id].cooldown;
    this.audio.playAbility(id);
    const ach = recordAbilityUse(this.profile, id);
    if (ach) this.handleAchievementUnlock(ach.name, ach.rewardShards);

    switch (id) {
      case 'pulse': {
        this.pulseWaveTimer = ABILITY_CONFIG.pulse.duration;
        this.pulseWaveMesh.position.set(this.pos.x, this.pos.y + 0.8, this.pos.z);
        this.pulseWaveMesh.scale.setScalar(0.5);
        this.pulseWaveMesh.visible = true;
        this.camTrauma = Math.min(1, this.camTrauma + 0.25);
        this.particles.emitBurst(this.pos.x, this.pos.y + 0.8, this.pos.z, 18, PALETTE.electricCyan, 7, 1.0, 0.5, 0);

        // Activate switches in range
        for (const sw of this.world.switches) {
          const dist = Math.hypot(this.pos.x - sw.x, this.pos.y - sw.y, this.pos.z - sw.z);
          if (dist <= ABILITY_CONFIG.pulse.radius) {
            this.activateSwitch(sw.id);
          }
        }
        // Push cubes in range
        for (const cube of this.cubeStates) {
          const dx = cube.x - this.pos.x;
          const dz = cube.z - this.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= ABILITY_CONFIG.pulse.radius && dist > 0.1) {
            cube.vx += (dx / dist) * 18;
            cube.vz += (dz / dist) * 18;
          }
        }
        break;
      }

      case 'gravity': {
        if (this.gravityDir === 1) {
          this.gravityDir = -1;
          this.gravityTimer = ABILITY_CONFIG.gravity.duration;
          this.grounded = false;
          this.vel.y = 4.5;
          this.showToast('Gravity Inverted! Walk on Rift Ceilings');
        } else {
          this.gravityDir = 1;
          this.gravityTimer = 0;
          this.grounded = false;
          this.showToast('Gravity Restored');
        }
        this.particles.emitBurst(this.pos.x, this.pos.y + 0.9, this.pos.z, 16, PALETTE.crystalViolet, 5, 1.1, 0.6, 0);
        break;
      }

      case 'dash': {
        this.phaseDashTimer = ABILITY_CONFIG.dash.duration;
        this.camTrauma = Math.min(1, this.camTrauma + 0.2);
        this.particles.emitBurst(this.pos.x, this.pos.y + 0.9, this.pos.z, 14, PALETTE.dreamPink, 6, 1.0, 0.45, 0);
        break;
      }

      case 'timeBubble': {
        this.timeBubbleZone = {
          x: this.pos.x,
          y: this.pos.y + 1.0,
          z: this.pos.z,
          radius: ABILITY_CONFIG.timeBubble.radius,
          timeScale: ABILITY_CONFIG.timeBubble.timeScale,
          remaining: ABILITY_CONFIG.timeBubble.duration,
        };
        this.timeBubbleMesh.position.set(this.pos.x, this.pos.y + 1.0, this.pos.z);
        this.timeBubbleMesh.visible = true;
        this.showToast('Time Bubble Active — Moving Objects Slowed');
        this.particles.emitBurst(this.pos.x, this.pos.y + 1, this.pos.z, 16, PALETTE.mintGreen, 5, 1.0, 0.6, 0);
        break;
      }

      case 'bridge': {
        const fwdX = -Math.sin(this.yaw);
        const fwdZ = -Math.cos(this.yaw);
        const bx = this.pos.x + fwdX * (ABILITY_CONFIG.bridge.length * 0.55);
        const by = this.pos.y - 0.28;
        const bz = this.pos.z + fwdZ * (ABILITY_CONFIG.bridge.length * 0.55);
        this.riftBridgeRemaining = ABILITY_CONFIG.bridge.duration;
        this.riftBridgeMesh.position.set(bx, by, bz);
        this.riftBridgeMesh.rotation.y = this.yaw;
        this.riftBridgeMesh.visible = true;

        // Physics bounding volume axis-aligned approximation aligned with yaw cardinal or full span
        const absCos = Math.abs(Math.cos(this.yaw));
        const absSin = Math.abs(Math.sin(this.yaw));
        const w = ABILITY_CONFIG.bridge.width * absCos + ABILITY_CONFIG.bridge.length * absSin;
        const d = ABILITY_CONFIG.bridge.length * absCos + ABILITY_CONFIG.bridge.width * absSin;

        this.riftBridgePlat = {
          def: {
            id: 'rift_bridge_temp',
            x: bx,
            y: by,
            z: bz,
            w,
            h: 0.45,
            d,
            style: 'crystal',
          },
          x: bx,
          y: by,
          z: bz,
          dx: 0,
          dy: 0,
          dz: 0,
          active: true,
          localTime: 0,
        };
        this.showToast('Rift Bridge Materialized!');
        this.particles.emitBurst(bx, by + 0.3, bz, 14, PALETTE.solarOrange, 4.5, 0.9, 0.5, 0);
        break;
      }
    }
    this.emitHudSnapshot();
  }

  private activateSwitch(switchId: string): void {
    if (this.activatedSwitches.has(switchId)) return;
    this.activatedSwitches.add(switchId);
    const swDef = this.world.switches.find((s) => s.id === switchId);
    const swMesh = this.builtWorld?.switchMeshes.get(switchId);
    if (swMesh) {
      const mat = swMesh.crystal.material as THREE.MeshStandardMaterial;
      mat.color.set(PALETTE.mintGreen);
      mat.emissive.set(PALETTE.mintGreen);
      mat.emissiveIntensity = 1.9;
    }
    this.audio.playCheckpoint();
    this.showToast(`${swDef?.label ?? 'Rift Mechanism'} Activated!`);
  }

  toggleHoverboard(): void {
    if (this.screen !== 'playing') return;
    this.isHoverboarding = !this.isHoverboarding;
    this.audio.playHoverboardToggle(this.isHoverboarding);
    this.nova.triggerSquash(1.15, 0.85);
    this.particles.emitBurst(this.pos.x, this.pos.y + 0.3, this.pos.z, 10, PALETTE.electricCyan, 4, 0.9, 0.4, 0);
    this.showToast(this.isHoverboarding ? 'Hoverboard Engaged!' : 'Hoverboard Stowed');
    this.emitHudSnapshot();
  }

  triggerJump(): void {
    if (this.screen !== 'playing') return;
    this.jumpBufferTimer = PHYSICS_CONFIG.jumpBufferTime;
    this.jumpHeld = true;
  }

  releaseJump(): void {
    this.jumpHeld = false;
  }

  triggerSlide(): void {
    if (this.screen !== 'playing') return;
    if (this.grounded && this.slideTimer <= 0 && !this.isHoverboarding) {
      this.slideTimer = PHYSICS_CONFIG.slideDuration;
      this.rollTimer = 0.22;
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      this.vel.x = fwdX * PHYSICS_CONFIG.slideSpeed;
      this.vel.z = fwdZ * PHYSICS_CONFIG.slideSpeed;
      this.particles.emitBurst(this.pos.x, this.pos.y + 0.1, this.pos.z, 6, PALETTE.cloudWhite, 3, 0.8, 0.35, -2);
    }
  }

  triggerInteract(): void {
    if (this.screen !== 'playing') return;
    for (const v of this.world.vines) {
      const dist = Math.hypot(this.pos.x - v.anchorX, this.pos.z - v.anchorZ);
      if (dist < 4.8 && !this.attachedVineId) {
        this.attachedVineId = v.id;
        this.vineAngle = 0.35;
        this.vineAngVel = 2.6;
        this.showToast('Swinging on Vine — Press [Space] to Launch!');
        return;
      }
    }
    for (const sw of this.world.switches) {
      const dist = Math.hypot(this.pos.x - sw.x, this.pos.z - sw.z);
      if (dist < 5.5) {
        this.activateSwitch(sw.id);
        return;
      }
    }
  }

  setMobileInput(input: Partial<MobileInputState>): void {
    Object.assign(this.mobileInput, input);
  }

  rotateCameraBy(dx: number, dy: number): void {
    const sens = 0.0042 * this.profile.settings.cameraSensitivity;
    this.camYaw -= dx * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens, -0.35, 1.15);
  }

  private updateCamera(dt: number): void {
    const speed = Math.hypot(this.vel.x, this.vel.z);
    const targetFov = THREE.MathUtils.clamp(60 + (speed - 8) * 0.85, 60, 76);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    _camTarget.set(this.pos.x, this.pos.y + (this.gravityDir === 1 ? 1.4 : 0.4), this.pos.z);

    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance;
    _camDesired.set(
      _camTarget.x + Math.sin(this.camYaw) * horizDist,
      _camTarget.y + vertDist,
      _camTarget.z + Math.cos(this.camYaw) * horizDist,
    );

    // Camera wall collision pull-in against world geometry
    if (this.builtWorld && this.builtWorld.wallRayTargets.length > 0) {
      _rayOrigin.copy(_camTarget);
      _rayDir.copy(_camDesired).sub(_camTarget);
      const maxLen = _rayDir.length();
      if (maxLen > 0.1) {
        _rayDir.divideScalar(maxLen);
        _raycaster.set(_rayOrigin, _rayDir);
        _raycaster.far = maxLen;
        const hits = _raycaster.intersectObjects(this.builtWorld.wallRayTargets, false);
        if (hits.length > 0 && hits[0].distance < maxLen - 0.35) {
          _camDesired.copy(_rayOrigin).addScaledVector(_rayDir, Math.max(1.4, hits[0].distance - 0.35));
        }
      }
    }

    const dampFactor = 1 - Math.exp(-14 * dt);
    this.camera.position.lerp(_camDesired, dampFactor);

    // Decaying trauma camera shake
    if (this.camTrauma > 0) {
      const shake = this.camTrauma * this.camTrauma * 0.25;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
      this.camTrauma = Math.max(0, this.camTrauma - dt * 2.2);
    }

    this.camera.lookAt(_camTarget);
  }

  private render(): void {
    if (this.builtWorld) {
      this.builtWorld.skyDome.position.copy(this.camera.position);
    }
    if (this.isSoftwareGl || !this.composer || !this.bloomPass?.enabled) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.2;
    this.onToast(msg);
    this.emitHudSnapshot();
  }

  private handleAchievementUnlock(name: string, rewardShards: number): void {
    this.audio.playMissionComplete();
    this.showToast(`Achievement Unlocked: ${name} (+${rewardShards} Shards)`);
  }

  private checkMissionsAndSave(): void {
    const newlyDone = evaluateMissions(this.profile);
    for (const m of newlyDone) {
      this.audio.playMissionComplete();
      this.showToast(`Mission Complete: ${m.name} (+${m.rewardShards} Shards)`);
    }
    this.saveStatus = 'saving';
    saveManager.saveProfile(this.profile);
    this.saveStatus = 'saved';
    this.emitHudSnapshot();
  }

  emitHudSnapshot(): void {
    const abilities: AbilityCooldownSnapshot[] = (
      ['pulse', 'gravity', 'dash', 'timeBubble', 'bridge'] as AbilityId[]
    ).map((id) => ({
      id,
      remaining: this.cooldowns[id],
      maxCooldown: ABILITY_CONFIG[id].cooldown,
      activeRemaining:
        id === 'gravity' && this.gravityDir === -1
          ? this.gravityTimer
          : id === 'timeBubble' && this.timeBubbleZone
            ? this.timeBubbleZone.remaining
            : id === 'bridge'
              ? this.riftBridgeRemaining
              : 0,
      activeMax:
        id === 'gravity'
          ? ABILITY_CONFIG.gravity.duration
          : id === 'timeBubble'
            ? ABILITY_CONFIG.timeBubble.duration
            : id === 'bridge'
              ? ABILITY_CONFIG.bridge.duration
              : 0,
    }));

    // Pick highest-priority incomplete mission for current world
    const worldMissions = MISSIONS.filter(
      (m) => (m.worldId === this.worldId || m.worldId === 'any') && !this.profile.completedMissions.includes(m.id),
    );
    const activeM = worldMissions[0] ?? MISSIONS.find((m) => m.worldId === this.worldId) ?? null;

    this.onHudUpdate({
      screen: this.screen,
      worldId: this.worldId,
      worldName: this.world.name,
      areaName: this.currentAreaName,
      checkpointName: this.currentCheckpoint.name,
      animState: this.animState,
      speed: Math.round(Math.hypot(this.vel.x, this.vel.z) * 3.6),
      isGrounded: this.grounded,
      isWallRunning: this.wallRunTimer > 0,
      isGrinding: this.isGrinding,
      isHoverboarding: this.isHoverboarding,
      gravityDir: this.gravityDir,
      hoverTrickScore: this.hoverTrickScore,
      hoverComboCount: this.hoverComboCount,
      hoverLastTrickLabel: this.hoverLastTrickLabel,
      timeBubbleActive: Boolean(this.timeBubbleZone),
      abilities,
      activeMission: activeM
        ? {
            id: activeM.id,
            name: activeM.name,
            description: activeM.description,
            progress: getMissionProgress(this.profile, activeM),
            target: activeM.target,
          }
        : null,
      raceState: {
        active: this.raceActive,
        elapsedSec: this.raceElapsed,
        targetTimeSec: this.world.raceStart?.targetTimeSec ?? 30,
        ringIndex: this.raceRingIndex,
        totalRings: this.world.raceRings.length,
      },
      runTimeSec: this.runTimeSec,
      runShards: this.runShards,
      runPrisms: this.runPrisms,
      tutorialHint: this.tutorialHint,
      toastMessage: this.toastMessage,
      interactPrompt: this.interactPrompt,
      victoryStats: this.victoryStats,
      saveStatus: this.saveStatus,
    });
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const kb = this.profile.settings.keyBindings;

    if (this.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      this.startGame();
      return;
    }

    if (e.code === kb.pause || e.code === 'KeyP') {
      if (this.screen === 'playing') {
        e.preventDefault();
        this.setScreen('paused');
        return;
      } else if (this.screen === 'paused') {
        e.preventDefault();
        this.setScreen('playing');
        return;
      }
    }

    if (this.screen !== 'playing') return;

    const wasHeld = this.keysHeld.has(e.code);
    this.keysHeld.add(e.code);

    if (e.code === kb.jump && !wasHeld) {
      e.preventDefault();
      this.triggerJump();
    } else if (e.code === kb.slide && !wasHeld) {
      this.triggerSlide();
    } else if (e.code === kb.interact && !wasHeld) {
      this.triggerInteract();
    } else if (e.code === kb.pulse && !wasHeld) {
      this.triggerAbility('pulse');
    } else if (e.code === kb.gravity && !wasHeld) {
      this.triggerAbility('gravity');
    } else if (e.code === kb.dash && !wasHeld) {
      this.triggerAbility('dash');
    } else if (e.code === kb.timeBubble && !wasHeld) {
      this.triggerAbility('timeBubble');
    } else if (e.code === kb.bridge && !wasHeld) {
      this.triggerAbility('bridge');
    } else if (e.code === kb.hoverboard && !wasHeld) {
      this.toggleHoverboard();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
    if (e.code === this.profile.settings.keyBindings.jump) {
      this.releaseJump();
    }
  };

  private onBlur = () => {
    // Clear held keys on blur without opening Pause modal (per verification hygiene)
    this.keysHeld.clear();
    this.jumpHeld = false;
    this.isDraggingMouse = false;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.screen !== 'playing') return;
    if (e.target !== this.renderer.domElement) return;
    this.isDraggingMouse = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.screen !== 'playing') return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.rotateCameraBy(e.movementX, e.movementY);
    } else if (this.isDraggingMouse) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.rotateCameraBy(dx, dy);
    }
  };

  private onMouseUp = () => {
    this.isDraggingMouse = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.screen !== 'playing') return;
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.005, 4.2, 13.5);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const preset = GRAPHICS_PRESETS[this.profile.settings.graphicsQuality];
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
    this.render();
  };

  private attachEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('resize', this.onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.onResize());
      this.resizeObserver.observe(this.container);
    }
  }

  getNextWorldId(): WorldId | null {
    const idx = WORLD_ORDER.indexOf(this.worldId);
    if (idx >= 0 && idx + 1 < WORLD_ORDER.length) return WORLD_ORDER[idx + 1];
    return null;
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('resize', this.onResize);

    if (this.builtWorld) this.builtWorld.dispose();
    this.nova.dispose();
    this.particles.dispose();
    this.textures.dispose();
    this.envMap?.dispose();
    this.composer?.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
