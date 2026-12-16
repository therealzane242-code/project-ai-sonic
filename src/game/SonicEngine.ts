import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { dreamAudio } from './audio';
import { buildCharacterRig, buildEggmanRig, type CharacterRig } from './characters';
import {
  buildLevel,
  buildSpecialStage,
  createItemBoxMesh,
  getPlatformHeightAt,
  type BuiltLevel,
  type GrindRailData,
} from './levelBuilder';
import { createContactShadowTexture, createSkyDomeTexture } from './textures';
import {
  CHARACTER_ROSTER,
  LEVEL_LIST,
  type BossHudInfo,
  type CharacterId,
  type CheatFlags,
  type CutsceneBeat,
  type CutsceneId,
  type GameState,
  type GhostReplayData,
  type HudSnapshot,
  type PlayMode,
  type PowerUpType,
  type RankGrade,
} from './types';

// Pre-allocated scratch math helpers (Zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _proj = new THREE.Vector3();

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface VirtualInputs {
  moveX: number;
  moveZ: number;
  jumpPressed: boolean;
  jumpHeld: boolean;
  boostHeld: boolean;
}

export class SonicEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private skyMesh: THREE.Mesh | null = null;
  private contactShadow: THREE.Mesh;

  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();

  private currentLevelNum = 1;
  private currentChar: CharacterId = 'sonic';
  private level: BuiltLevel | null = null;
  private rig: CharacterRig | null = null;

  // Super Sonic & Special Stage state
  private superUnlocked = false;
  private isSuperActive = false;
  private inSpecialStage = false;
  private specialTimeLeftMs = 0;
  private enteredBigRing = false;

  // Cutscene 3D stage actors
  private cutsceneGroup: THREE.Group | null = null;
  private cutsceneEggman: THREE.Group | null = null;
  private cutsceneCinos: CharacterRig | null = null;
  private cutsceneSonica: CharacterRig | null = null;
  private cutsceneHero: CharacterRig | null = null;
  private cutsceneActive = false;
  private cutsceneBeat: CutsceneBeat | null = null;
  private cutsceneId: CutsceneId | null = null;
  private cutsceneTime = 0;

  // Player physics state
  private pos = new THREE.Vector3(0, 0.5, 4);
  private vel = new THREE.Vector3(0, 0, 0);
  private facingYaw = 0;
  private grounded = false;
  private coyoteTimer = 0;
  private airTime = 0;
  private isSpinning = false;
  private isHoming = false;
  private homingTargetPos = new THREE.Vector3();
  private homingTargetKind: 'badnik' | 'spring' | 'itembox' = 'badnik';
  private homingTargetIndex = -1;
  private airSkillUsed = false;
  private isAirSkillActive = false;

  // Rail grind state
  private grindingRail: GrindRailData | null = null;
  private railSampleIdx = 0;
  private railSpeed = 32;
  private railCooldown = 0;

  // Camera state
  private camYaw = 0;
  private camPitch = 0.28;
  private camPos = new THREE.Vector3(0, 5, 14);
  private draggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Endgame-locked Debug Mode & Cheats
  private cheatsUnlocked = false;
  private cheats: CheatFlags = {
    debugMode: false,
    infiniteRings: false,
    moonGravity: false,
    hyperSpeed: false,
    godMode: false,
  };

  // Time Attack & Ghost Replay state
  private playMode: PlayMode = 'story';
  private recordedFrames: number[] = [];
  private recordSampleIntervalMs = 180;
  private nextRecordMs = 0;
  private completedGhostPacked: number[] = [];
  private activeGhost: GhostReplayData | null = null;
  private ghostEnabled = true;
  private ghostRig: CharacterRig | null = null;
  private ghostBeacon: THREE.Mesh;
  private ghostPos = new THREE.Vector3();
  private ghostYaw = 0;
  private ghostFlags = 0;
  private ghostVisible = false;
  private ghostSpeedEstimate = 0;
  private replayPaused = false;
  private replaySpeed = 1;
  private replayTimeMs = 0;
  private replayDurationMs = 0;

  // Power-Ups & 3D effect meshes
  private hasShield = false;
  private magnetMs = 0;
  private speedShoesMs = 0;
  private invincibleMs = 0;
  private shieldMesh: THREE.Mesh;
  private magnetMesh: THREE.Mesh;

  // Gameplay counters
  private gameState: GameState = 'playing';
  private rings = 0;
  private dreamOrbs = 0;
  private pinkOrbFound = false;
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private comboLabel = '';
  private maxComboInRun = 0;
  private boxesBrokenInRun = 0;
  private lastPowerUpLabel = '';
  private powerUpLabelTimer = 0;
  private railComboAccum = 0;
  private stamina = 100;
  private elapsedMs = 0;
  private invulnTimer = 0;
  private enemiesDefeated = 0;
  private lastSafePos = new THREE.Vector3(0, 1, 4);
  private lastHudPush = 0;
  private prevHomingKey = '';
  private prevBigRingUnlocked = false;
  private prevManualBoost = false;
  private lastSkidSfxMs = 0;

  // Particles pool
  private particles: SparkParticle[] = [];
  private particleGeo: THREE.OctahedronGeometry;
  private sparkMat: THREE.MeshBasicMaterial;
  private boostMat: THREE.MeshBasicMaterial;
  private pinkMat: THREE.MeshBasicMaterial;

  // Input flags
  private keys = new Set<string>();
  private jumpJustPressed = false;
  private virtualInput: VirtualInputs = {
    moveX: 0,
    moveZ: 0,
    jumpPressed: false,
    jumpHeld: false,
    boostHeld: false,
  };

  private onHudUpdate: (hud: HudSnapshot) => void;
  private onContextLostCb: (lost: boolean) => void;

  constructor(
    container: HTMLElement,
    initialLevel: number,
    initialChar: CharacterId,
    onHudUpdate: (hud: HudSnapshot) => void,
    onContextLost: (lost: boolean) => void
  ) {
    this.container = container;
    this.currentLevelNum = initialLevel;
    this.currentChar = initialChar;
    this.onHudUpdate = onHudUpdate;
    this.onContextLostCb = onContextLost;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.replaceChildren(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(64, aspect, 0.2, 1200);

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
    this.keyLight.position.set(25, 45, 25);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const d = 28;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 120;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.45);
    rimLight.position.set(-20, 15, -35);
    this.scene.add(rimLight);

    const shadowTex = createContactShadowTexture();
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 1.65),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.contactShadow);

    this.particleGeo = new THREE.OctahedronGeometry(0.18, 0);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.boostMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.pinkMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });

    this.shieldMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.32, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        wireframe: true,
      })
    );
    this.shieldMesh.visible = false;
    this.scene.add(this.shieldMesh);

    this.magnetMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.06, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.72,
      })
    );
    this.magnetMesh.rotation.x = Math.PI / 2;
    this.magnetMesh.visible = false;
    this.scene.add(this.magnetMesh);

    this.ghostBeacon = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.05, 24),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    this.ghostBeacon.rotation.x = -Math.PI / 2;
    this.ghostBeacon.visible = false;
    this.scene.add(this.ghostBeacon);

    this.loadLevel(initialLevel);
    this.loadCharacter(initialChar);
    this.resetRun();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);

    this.clock.start();
    this.tick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostCb(true);
  };

  private handleContextRestored = () => {
    this.onContextLostCb(false);
  };

  public setSuperUnlocked(unlocked: boolean): void {
    this.superUnlocked = unlocked;
  }

  public setCheatsUnlocked(unlocked: boolean): void {
    this.cheatsUnlocked = unlocked;
    if (!unlocked) {
      this.cheats = {
        debugMode: false,
        infiniteRings: false,
        moonGravity: false,
        hyperSpeed: false,
        godMode: false,
      };
    }
    this.pushHud(true);
  }

  public setCheatFlags(partial: Partial<CheatFlags>): void {
    if (!this.cheatsUnlocked) return;
    Object.assign(this.cheats, partial);
    if (this.cheats.infiniteRings) {
      this.rings = Math.max(999, this.rings);
    }
    this.pushHud(true);
  }

  public debugSpawn(kind: 'rings' | PowerUpType): void {
    if (!this.cheatsUnlocked || !this.level || this.cutsceneActive) return;
    const fx = -Math.sin(this.facingYaw);
    const fz = -Math.cos(this.facingYaw);
    const spawnX = this.pos.x + fx * 4.5;
    const spawnY = this.pos.y;
    const spawnZ = this.pos.z + fz * 4.5;

    if (kind === 'rings') {
      const baseGeo =
        this.level.rings[0]?.mesh.geometry ?? new THREE.TorusGeometry(0.55, 0.14, 8, 18);
      const baseMat =
        this.level.rings[0]?.mesh.material ??
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });
      for (let i = -2; i <= 2; i++) {
        const mesh = new THREE.Mesh(baseGeo, baseMat);
        const rx = spawnX + i * 1.1;
        const ry = spawnY + 1.0;
        const rz = spawnZ - Math.abs(i) * 0.4;
        mesh.position.set(rx, ry, rz);
        this.level.group.add(mesh);
        this.level.rings.push({
          pos: new THREE.Vector3(rx, ry, rz),
          mesh,
          collected: false,
          dynamic: true,
          vel: new THREE.Vector3(0, 0, 0),
          life: 60,
        });
      }
      dreamAudio.playCheatToggle();
      this.spawnParticles(new THREE.Vector3(spawnX, spawnY + 1, spawnZ), 8, 'spark');
      return;
    }

    const boxGroup = createItemBoxMesh(kind);
    boxGroup.position.set(spawnX, spawnY, spawnZ);
    this.level.group.add(boxGroup);
    this.level.itemBoxes.push({
      id: `debug-box-${Date.now()}-${Math.random()}`,
      kind,
      pos: new THREE.Vector3(spawnX, spawnY, spawnZ),
      group: boxGroup,
      collected: false,
      dynamic: true,
    });
    boxGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        this.level?.disposables.push(obj.geometry);
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => this.level?.disposables.push(m));
        } else {
          this.level?.disposables.push(obj.material);
        }
      }
    });
    dreamAudio.playCheatToggle();
    this.spawnParticles(new THREE.Vector3(spawnX, spawnY + 1, spawnZ), 10, 'boost');
  }

  public forceTransformSuper(): void {
    if (!this.cheatsUnlocked || this.playMode !== 'story' || this.isSuperActive || this.cutsceneActive) {
      return;
    }
    this.isSuperActive = true;
    this.stamina = 100;
    if (this.rig) {
      this.scene.remove(this.rig.root);
    }
    this.rig = buildCharacterRig('super-sonic');
    this.scene.add(this.rig.root);
    this.rig.root.position.copy(this.pos);
    dreamAudio.playSuperTransform();
    this.spawnParticles(this.pos, 22, 'spark');
    this.pushHud(true);
  }

  public getLastCompletedGhostPacked(): number[] {
    return this.completedGhostPacked.slice();
  }

  private disposeRigGroup(rig: CharacterRig | null): void {
    if (!rig) return;
    this.scene.remove(rig.root);
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }

  private applyGhostHologramStyle(rig: CharacterRig): void {
    rig.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
        const oldMat = obj.material;
        const ghostMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x22d3ee,
          emissiveIntensity: 0.65,
          roughness: 0.25,
          metalness: 0.35,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        });
        if (Array.isArray(oldMat)) {
          oldMat.forEach((m) => m.dispose());
        } else {
          oldMat.dispose();
        }
        obj.material = ghostMat;
      }
    });
  }

  private rebuildGhostRig(): void {
    this.disposeRigGroup(this.ghostRig);
    this.ghostRig = null;
    if (!this.activeGhost || this.activeGhost.levelNumber !== this.currentLevelNum) {
      return;
    }
    const rig = buildCharacterRig(this.activeGhost.characterId);
    this.applyGhostHologramStyle(rig);
    rig.root.visible = false;
    this.scene.add(rig.root);
    this.ghostRig = rig;
  }

  public setGhostReplay(ghost: GhostReplayData | null, enabled = true): void {
    this.activeGhost = ghost;
    this.ghostEnabled = enabled;
    this.rebuildGhostRig();
    this.pushHud(true);
  }

  public setGhostEnabled(enabled: boolean): void {
    this.ghostEnabled = enabled;
    if (!enabled && this.ghostRig) {
      this.ghostRig.root.visible = false;
      this.ghostBeacon.visible = false;
    }
    this.pushHud(true);
  }

  public startStoryMode(levelNumber?: number): void {
    this.playMode = 'story';
    if (this.rig) this.rig.root.visible = true;
    if (typeof levelNumber === 'number' && levelNumber !== this.currentLevelNum) {
      this.loadLevel(levelNumber);
    } else {
      this.resetRun();
    }
  }

  public startTimeAttack(
    levelNumber: number,
    charId?: CharacterId,
    ghost?: GhostReplayData | null
  ): void {
    this.playMode = 'time-attack';
    if (ghost !== undefined) {
      this.activeGhost = ghost;
    }
    if (charId && charId !== this.currentChar) {
      this.loadCharacter(charId);
    }
    if (levelNumber !== this.currentLevelNum || this.inSpecialStage) {
      this.loadLevel(levelNumber);
    } else {
      this.rebuildGhostRig();
      this.resetRun();
    }
  }

  public startWatchReplay(ghost: GhostReplayData): void {
    this.playMode = 'ghost-replay';
    this.activeGhost = ghost;
    this.ghostEnabled = true;
    this.replayPaused = false;
    this.replaySpeed = 1;
    this.replayTimeMs = 0;
    const packed = ghost.ghostPacked;
    const lastT = packed.length >= 6 ? packed[packed.length - 6] : ghost.timeMs;
    this.replayDurationMs = Math.max(ghost.timeMs, lastT, 1000);

    if (ghost.levelNumber !== this.currentLevelNum || this.inSpecialStage) {
      this.loadLevel(ghost.levelNumber);
    } else {
      this.rebuildGhostRig();
      this.resetRun();
    }
    this.playMode = 'ghost-replay';
    this.replayTimeMs = 0;
    this.replayPaused = false;
    if (this.rig) this.rig.root.visible = false;
    this.contactShadow.visible = false;
    this.pushHud(true);
  }

  public exitReplay(): void {
    this.playMode = 'time-attack';
    if (this.rig) this.rig.root.visible = true;
    this.resetRun();
  }

  public setReplayControls(opts: {
    paused?: boolean;
    speed?: number;
    progressRatio?: number;
  }): void {
    if (this.playMode !== 'ghost-replay') return;
    if (typeof opts.paused === 'boolean') {
      this.replayPaused = opts.paused;
    }
    if (typeof opts.speed === 'number' && Number.isFinite(opts.speed)) {
      this.replaySpeed = opts.speed;
    }
    if (typeof opts.progressRatio === 'number' && Number.isFinite(opts.progressRatio)) {
      const clamped = Math.max(0, Math.min(1, opts.progressRatio));
      this.replayTimeMs = clamped * this.replayDurationMs;
    }
    this.pushHud(true);
  }

  public activateSuperSonic(): void {
    if (!this.superUnlocked || this.isSuperActive || this.cutsceneActive) return;
    this.isSuperActive = true;
    this.stamina = 100;
    if (this.rig) {
      this.scene.remove(this.rig.root);
    }
    this.rig = buildCharacterRig('super-sonic');
    this.scene.add(this.rig.root);
    this.rig.root.position.copy(this.pos);
    dreamAudio.playSuperTransform();
    this.spawnParticles(this.pos, 22, 'spark');
    this.pushHud(true);
  }

  private clearStageObjects(): void {
    if (this.level) {
      this.scene.remove(this.level.group);
      this.level.disposables.forEach((d) => d.dispose());
      this.level = null;
    }
    if (this.skyMesh) {
      this.scene.remove(this.skyMesh);
      this.skyMesh.geometry.dispose();
      (this.skyMesh.material as THREE.Material).dispose();
      this.skyMesh = null;
    }
  }

  public loadLevel(levelNumber: number): void {
    this.inSpecialStage = false;
    this.currentLevelNum = levelNumber;
    this.clearStageObjects();

    const spec = LEVEL_LIST[Math.max(0, Math.min(19, levelNumber - 1))];
    this.scene.fog = new THREE.FogExp2(spec.fogColor, 0.0032);
    this.scene.background = new THREE.Color(spec.skyBottom);

    const skyTex = createSkyDomeTexture(spec.skyTop, spec.skyBottom);
    const skyGeo = new THREE.SphereGeometry(750, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    if (spec.era === 'movie-aftermath') {
      this.hemiLight.color.set(0xbae6fd);
      this.hemiLight.groundColor.set(0x0369a1);
      this.keyLight.color.set(0xfff7ed);
    } else if (spec.era === 'frontiers-starfall') {
      this.hemiLight.color.set(0xa7f3d0);
      this.hemiLight.groundColor.set(0x064e3b);
      this.keyLight.color.set(0xecfdf5);
    } else if (spec.era === 'shadow-ark') {
      this.hemiLight.color.set(0xfca5a5);
      this.hemiLight.groundColor.set(0x18181b);
      this.keyLight.color.set(0xfee2e2);
    } else {
      this.hemiLight.color.set(0xc7d2fe);
      this.hemiLight.groundColor.set(0x1e1b4b);
      this.keyLight.color.set(0xfef3c7);
    }

    this.level = buildLevel(levelNumber, this.renderer.capabilities.getMaxAnisotropy());
    this.scene.add(this.level.group);
    dreamAudio.switchEraMusic(spec.era, spec.isBossLevel ? 'boss' : 'normal');
    this.rebuildGhostRig();
    this.resetRun();
  }

  public startSpecialStage(levelNumber: number): void {
    this.inSpecialStage = true;
    this.currentLevelNum = levelNumber;
    this.clearStageObjects();

    this.scene.fog = new THREE.FogExp2('#1E1B4B', 0.0028);
    this.scene.background = new THREE.Color('#312E81');

    const skyTex = createSkyDomeTexture('#090717', '#4C1D95');
    const skyGeo = new THREE.SphereGeometry(750, 24, 16);
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    this.hemiLight.color.set(0xc4b5fd);
    this.hemiLight.groundColor.set(0x1e1b4b);
    this.keyLight.color.set(0xfef08a);

    this.level = buildSpecialStage(levelNumber, this.renderer.capabilities.getMaxAnisotropy());
    this.scene.add(this.level.group);
    dreamAudio.switchEraMusic('chronos-2026', 'special');
    dreamAudio.playBigRingWarp();

    this.pos.set(0, 0.5, 4);
    this.vel.set(0, 0, 0);
    this.facingYaw = 0;
    this.camYaw = 0;
    this.camPos.set(0, 5.5, 14.5);
    this.grounded = true;
    this.coyoteTimer = 0.15;
    this.airTime = 0;
    this.isSpinning = false;
    this.isHoming = false;
    this.airSkillUsed = false;
    this.isAirSkillActive = false;
    this.grindingRail = null;
    this.railCooldown = 0;

    this.gameState = 'special-stage';
    this.specialTimeLeftMs = 45000;
    this.rings = this.cheatsUnlocked && this.cheats.infiniteRings ? 999 : 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboLabel = '';
    this.railComboAccum = 0;
    this.hasShield = false;
    this.magnetMs = 0;
    this.speedShoesMs = 0;
    this.invincibleMs = 0;
    this.lastPowerUpLabel = '';
    this.powerUpLabelTimer = 0;
    this.stamina = 100;
    this.invulnTimer = 0;
    this.lastSafePos.set(0, 1, 4);

    this.pushHud(true);
  }

  public exitSpecialStage(): void {
    this.loadLevel(this.currentLevelNum);
  }

  public loadCharacter(charId: CharacterId): void {
    this.currentChar = charId;
    this.isSuperActive = charId === 'super-sonic';
    if (this.rig) {
      this.scene.remove(this.rig.root);
    }
    this.rig = buildCharacterRig(charId);
    this.scene.add(this.rig.root);
    this.rig.root.position.copy(this.pos);
    this.pushHud(true);
  }

  public setCutsceneState(
    active: boolean,
    cutsceneId: CutsceneId | null,
    beat: CutsceneBeat | null
  ): void {
    this.cutsceneActive = active;
    this.cutsceneId = cutsceneId;
    this.cutsceneBeat = beat;

    if (!active) {
      if (this.cutsceneGroup) {
        this.scene.remove(this.cutsceneGroup);
        this.cutsceneGroup = null;
        this.cutsceneEggman = null;
        this.cutsceneCinos = null;
        this.cutsceneSonica = null;
        this.cutsceneHero = null;
      }
      if (this.rig) this.rig.root.visible = true;
      this.pushHud(true);
      return;
    }

    this.cutsceneTime = 0;
    if (this.rig) this.rig.root.visible = false;

    if (!this.cutsceneGroup) {
      this.cutsceneGroup = new THREE.Group();
      const basePos = this.level
        ? new THREE.Vector3(0, Math.max(0, this.level.goalPos.y), Math.max(-350, this.level.goalPos.z + 18))
        : new THREE.Vector3(0, 0, 0);
      this.cutsceneGroup.position.copy(basePos);

      this.cutsceneHero = buildCharacterRig(
        this.currentChar === 'sonica' && cutsceneId === 'sonica-secret' ? 'sonic' : this.currentChar
      );
      this.cutsceneHero.root.position.set(-2.2, 0, 2);
      this.cutsceneHero.root.rotation.y = Math.PI;
      this.cutsceneGroup.add(this.cutsceneHero.root);

      this.cutsceneSonica = buildCharacterRig('sonica');
      this.cutsceneSonica.root.position.set(1.2, 0, 2.5);
      this.cutsceneSonica.root.rotation.y = Math.PI;
      this.cutsceneSonica.root.visible = cutsceneId === 'sonica-secret';
      this.cutsceneGroup.add(this.cutsceneSonica.root);

      this.cutsceneCinos = buildCharacterRig('metal-cinos');
      this.cutsceneCinos.root.position.set(0, 0, -5.5);
      this.cutsceneCinos.root.scale.setScalar(1.25);
      this.cutsceneCinos.root.visible =
        cutsceneId === 'metal-cinos' || cutsceneId === 'intro' || cutsceneId === 'eggman-finale';
      this.cutsceneGroup.add(this.cutsceneCinos.root);

      this.cutsceneEggman = buildEggmanRig();
      this.cutsceneEggman.position.set(0, 1.5, -7);
      this.cutsceneEggman.visible =
        cutsceneId === 'intro' ||
        cutsceneId === 'shadow-knuckles' ||
        cutsceneId === 'eggman-finale' ||
        cutsceneId === 'sonica-secret';
      this.cutsceneGroup.add(this.cutsceneEggman);

      this.scene.add(this.cutsceneGroup);
    }

    if (beat?.mood === 'sweet') {
      dreamAudio.playKissChime();
    }
    this.pushHud(true);
  }

  public resetRun(): void {
    if (this.inSpecialStage) {
      this.startSpecialStage(this.currentLevelNum);
      return;
    }

    if (this.currentChar !== 'super-sonic' && this.isSuperActive) {
      this.loadCharacter(this.currentChar);
    } else {
      this.isSuperActive = this.currentChar === 'super-sonic';
    }

    this.pos.set(0, 0.5, 4);
    this.vel.set(0, 0, 0);
    this.facingYaw = 0;
    this.camYaw = 0;
    this.camPos.set(0, 5.5, 14.5);
    this.grounded = true;
    this.coyoteTimer = 0.15;
    this.airTime = 0;
    this.isSpinning = false;
    this.isHoming = false;
    this.airSkillUsed = false;
    this.isAirSkillActive = false;
    this.grindingRail = null;
    this.railCooldown = 0;

    this.gameState = 'playing';
    this.enteredBigRing = false;
    this.specialTimeLeftMs = 0;
    this.prevHomingKey = '';
    this.prevBigRingUnlocked = false;
    this.prevManualBoost = false;
    this.recordedFrames = [];
    this.recordSampleIntervalMs = 180;
    this.nextRecordMs = 0;
    this.completedGhostPacked = [];
    this.replayTimeMs = 0;
    this.rings =
      this.cheatsUnlocked && this.playMode === 'story' && this.cheats.infiniteRings ? 999 : 0;
    this.dreamOrbs = 0;
    this.pinkOrbFound = false;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboLabel = '';
    this.maxComboInRun = 0;
    this.boxesBrokenInRun = 0;
    this.lastPowerUpLabel = '';
    this.powerUpLabelTimer = 0;
    this.railComboAccum = 0;
    this.hasShield = false;
    this.magnetMs = 0;
    this.speedShoesMs = 0;
    this.invincibleMs = 0;
    this.stamina = 100;
    this.elapsedMs = 0;
    this.invulnTimer = 0;
    this.enemiesDefeated = 0;
    this.lastSafePos.set(0, 1, 4);

    const spec = LEVEL_LIST[Math.max(0, Math.min(19, this.currentLevelNum - 1))];
    dreamAudio.setMusicMode(spec.isBossLevel ? 'boss' : 'normal');

    if (this.level) {
      for (let i = this.level.rings.length - 1; i >= 0; i--) {
        const r = this.level.rings[i];
        if (r.dynamic) {
          this.level.group.remove(r.mesh);
          this.level.rings.splice(i, 1);
        } else {
          r.collected = false;
          r.mesh.visible = true;
        }
      }
      this.level.dreamOrbs.forEach((o) => {
        o.collected = false;
        o.group.visible = true;
      });
      this.level.pinkOrb.collected = false;
      this.level.pinkOrb.group.visible = true;
      this.level.portalShieldMesh.visible = true;

      for (let i = this.level.itemBoxes.length - 1; i >= 0; i--) {
        const box = this.level.itemBoxes[i];
        if (box.dynamic) {
          this.level.group.remove(box.group);
          this.level.itemBoxes.splice(i, 1);
        } else {
          box.collected = false;
          box.group.visible = true;
        }
      }

      this.level.badniks.forEach((b) => {
        b.alive = true;
        if (b.isBoss) b.hp = b.maxHp ?? 3;
        b.pos.copy(b.homePos);
        b.group.visible = true;
        b.group.position.copy(b.homePos);
      });
    }

    this.pushHud(true);
  }

  public setVirtualInput(partial: Partial<VirtualInputs>): void {
    if (partial.jumpPressed) {
      this.jumpJustPressed = true;
    }
    Object.assign(this.virtualInput, partial);
  }

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    dreamAudio.unlock();
    if (this.cutsceneActive) return;
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    if (!this.keys.has(code)) {
      if (code === 'Space' || code === 'KeyZ') {
        this.jumpJustPressed = true;
      }
      if (code === 'KeyR') {
        this.resetRun();
      }
      if (code === 'KeyF') {
        this.activateSuperSonic();
      }
      if (code === 'KeyG' && this.cheatsUnlocked && this.playMode === 'story') {
        this.cheats.debugMode = !this.cheats.debugMode;
        dreamAudio.playCheatToggle();
        this.pushHud(true);
      }
      if (code === 'KeyC' && this.cheatsUnlocked && this.playMode === 'story' && this.cheats.debugMode) {
        this.debugSpawn('rings');
      }
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handlePointerDown = (e: PointerEvent) => {
    dreamAudio.unlock();
    if (e.target !== this.renderer.domElement) return;
    this.draggingCam = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.draggingCam) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.006;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.08, 0.72);
  };

  private handlePointerUp = () => {
    this.draggingCam = false;
  };

  private spawnParticles(
    origin: THREE.Vector3,
    count: number,
    tone: 'spark' | 'boost' | 'pink' = 'spark'
  ): void {
    const mat =
      tone === 'pink' ? this.pinkMat : tone === 'boost' ? this.boostMat : this.sparkMat;
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 70) break;
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          Math.random() * 6 + 2,
          (Math.random() - 0.5) * 9
        ),
        life: 0.48,
        maxLife: 0.48,
      });
    }
  }

  private scatterRings(): void {
    if (!this.level || this.rings <= 0) return;
    const count = Math.min(this.rings, 10);
    this.rings = 0;
    dreamAudio.playRingLoss();

    const baseGeo =
      this.level.rings[0]?.mesh.geometry ?? new THREE.TorusGeometry(0.55, 0.14, 8, 18);
    const baseMat =
      this.level.rings[0]?.mesh.material ??
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const mesh = new THREE.Mesh(baseGeo, baseMat);
      mesh.position.set(this.pos.x, this.pos.y + 1.2, this.pos.z);
      this.level.group.add(mesh);
      this.level.rings.push({
        pos: mesh.position.clone(),
        mesh,
        collected: false,
        dynamic: true,
        vel: new THREE.Vector3(Math.cos(ang) * 9, 10 + Math.random() * 4, Math.sin(ang) * 9),
        life: 4.5,
      });
    }
  }

  private findBestHomingTarget(): void {
    this.homingTargetIndex = -1;
    if (!this.level || this.grounded || this.grindingRail) return;

    const charFwdX = -Math.sin(this.facingYaw);
    const charFwdZ = -Math.cos(this.facingYaw);
    let bestScore = Infinity;

    for (let i = 0; i < this.level.badniks.length; i++) {
      const b = this.level.badniks[i];
      if (!b.alive || b.isHazardBomb) continue;
      _v1.set(b.pos.x - this.pos.x, b.pos.y + 1.0 - (this.pos.y + 0.8), b.pos.z - this.pos.z);
      const dist = _v1.length();
      const maxRange = b.isBoss ? 28 : 23;
      if (dist > maxRange || dist < 1.2) continue;
      const horizLen = Math.hypot(_v1.x, _v1.z) || 1;
      const dot = (_v1.x / horizLen) * charFwdX + (_v1.z / horizLen) * charFwdZ;
      if (dot < -0.25) continue;
      const weight = dist * (1.25 - dot * 0.4);
      if (weight < bestScore) {
        bestScore = weight;
        this.homingTargetKind = 'badnik';
        this.homingTargetIndex = i;
        this.homingTargetPos.set(b.pos.x, b.pos.y + 1.1, b.pos.z);
      }
    }

    for (let i = 0; i < this.level.springs.length; i++) {
      const s = this.level.springs[i];
      _v1.set(s.pos.x - this.pos.x, s.pos.y + 0.6 - (this.pos.y + 0.8), s.pos.z - this.pos.z);
      const dist = _v1.length();
      if (dist > 18 || dist < 1.5) continue;
      const horizLen = Math.hypot(_v1.x, _v1.z) || 1;
      const dot = (_v1.x / horizLen) * charFwdX + (_v1.z / horizLen) * charFwdZ;
      if (dot < 0.05) continue;
      const weight = dist * (1.3 - dot * 0.35);
      if (weight < bestScore) {
        bestScore = weight;
        this.homingTargetKind = 'spring';
        this.homingTargetIndex = i;
        this.homingTargetPos.set(s.pos.x, s.pos.y + 0.6, s.pos.z);
      }
    }

    for (let i = 0; i < this.level.itemBoxes.length; i++) {
      const box = this.level.itemBoxes[i];
      if (box.collected) continue;
      _v1.set(box.pos.x - this.pos.x, box.pos.y + 1.0 - (this.pos.y + 0.8), box.pos.z - this.pos.z);
      const dist = _v1.length();
      if (dist > 20 || dist < 1.3) continue;
      const horizLen = Math.hypot(_v1.x, _v1.z) || 1;
      const dot = (_v1.x / horizLen) * charFwdX + (_v1.z / horizLen) * charFwdZ;
      if (dot < -0.2) continue;
      const weight = dist * (1.28 - dot * 0.38);
      if (weight < bestScore) {
        bestScore = weight;
        this.homingTargetKind = 'itembox';
        this.homingTargetIndex = i;
        this.homingTargetPos.set(box.pos.x, box.pos.y + 1.0, box.pos.z);
      }
    }

    if (this.homingTargetIndex >= 0) {
      const nextKey = `${this.homingTargetKind}:${this.homingTargetIndex}`;
      if (nextKey !== this.prevHomingKey) {
        this.prevHomingKey = nextKey;
        dreamAudio.playLockOn();
      }
    } else {
      this.prevHomingKey = '';
    }
  }

  private addCombo(amount: number, label: string, baseScore = 0): void {
    this.combo += amount;
    this.comboTimer = 4.5;
    this.comboLabel = label;
    if (this.combo > this.maxComboInRun) {
      this.maxComboInRun = this.combo;
    }
    this.score += baseScore + 15 * this.combo;
    if (this.combo >= 5 && this.combo % 5 === 0) {
      dreamAudio.playComboMilestone();
    }
  }

  private breakItemBox(idx: number): void {
    if (!this.level) return;
    const box = this.level.itemBoxes[idx];
    if (!box || box.collected) return;
    box.collected = true;
    box.group.visible = false;
    this.boxesBrokenInRun++;

    let label = '';
    let tone: 'spark' | 'boost' | 'pink' = 'spark';
    switch (box.kind) {
      case 'super-rings':
        this.rings += 10;
        label = 'Super Rings (+10)';
        tone = 'spark';
        break;
      case 'shield':
        this.hasShield = true;
        label = 'Energy Shield';
        tone = 'boost';
        break;
      case 'magnet':
        this.magnetMs = 15000;
        label = 'Ring Magnet (15s)';
        tone = 'boost';
        break;
      case 'speed-shoes':
        this.speedShoesMs = 12000;
        label = 'Speed Shoes (12s)';
        tone = 'spark';
        break;
      case 'invincible':
        this.invincibleMs = 12000;
        label = 'Star Invincibility (12s)';
        tone = 'pink';
        break;
    }

    this.lastPowerUpLabel = label;
    this.powerUpLabelTimer = 2.8;
    this.stamina = 100;
    this.addCombo(2, 'Item Box Smash', 200);
    this.vel.y = Math.max(this.vel.y, 13.5);
    this.airSkillUsed = false;
    dreamAudio.playItemBoxBreak();
    this.spawnParticles(box.pos, 16, tone);
    this.pushHud(true);
  }

  private damageBadnik(bIdx: number): void {
    if (!this.level) return;
    const b = this.level.badniks[bIdx];
    if (!b || !b.alive || b.isHazardBomb) return;

    if (b.isBoss && b.hp && b.hp > 1) {
      b.hp -= 1;
      this.addCombo(1, 'Boss Hit', 500);
      this.vel.set(this.vel.x * 0.3, 18, 12);
      this.airSkillUsed = false;
      this.spawnParticles(b.pos, 14, 'boost');
      dreamAudio.playBossHit();
      this.pushHud(true);
      return;
    }

    if (b.isBoss) {
      b.hp = 0;
    }
    b.alive = false;
    b.group.visible = false;
    b.respawnTimer = b.isBoss ? 9999 : 8;
    this.enemiesDefeated++;
    this.addCombo(
      b.isBoss ? 3 : 2,
      b.isBoss ? 'Boss Finisher' : 'Homing Smash',
      b.isBoss ? 1500 : 200
    );
    this.vel.set(this.vel.x * 0.45, 16.5, this.vel.z * 0.45);
    this.airSkillUsed = false;
    this.spawnParticles(b.pos, b.isBoss ? 24 : 10, b.isBoss ? 'boost' : 'spark');

    if (b.isBoss) {
      const remainingBosses = this.level.badniks.some((other) => other.isBoss && other.alive);
      if (!remainingBosses) {
        dreamAudio.playBossDefeat();
        dreamAudio.setMusicMode('normal');
      } else {
        dreamAudio.playBossHit();
      }
      this.pushHud(true);
    } else {
      dreamAudio.playEnemyPop();
    }
  }

  private getBossHudInfo(): BossHudInfo {
    const spec = LEVEL_LIST[Math.max(0, Math.min(19, this.currentLevelNum - 1))];
    if (this.inSpecialStage || !spec.isBossLevel || !this.level) {
      return { active: false, name: '', hp: 0, maxHp: 0, defeated: true };
    }
    const bosses = this.level.badniks.filter((b) => b.isBoss);
    const maxHp = bosses.reduce((sum, b) => sum + (b.maxHp ?? 1), 0) || spec.bossHp;
    const hp = bosses.reduce((sum, b) => sum + (b.alive ? (b.hp ?? 1) : 0), 0);
    const defeated = bosses.length > 0 && bosses.every((b) => !b.alive);
    return {
      active: true,
      name: spec.bossTitle,
      hp,
      maxHp,
      defeated,
    };
  }

  private isBigRingQualified(): boolean {
    if (this.inSpecialStage) return false;
    const totalCollectedOrbs = this.dreamOrbs + (this.pinkOrbFound ? 1 : 0);
    return this.rings >= 9 || totalCollectedOrbs >= 6;
  }

  private stepPhysics(dt: number, elapsed: number): void {
    if (!this.level || !this.rig) return;
    if (this.cutsceneActive) return;

    const activeSpecId: CharacterId = this.isSuperActive ? 'super-sonic' : this.currentChar;
    const charSpec = CHARACTER_ROSTER.find((c) => c.id === activeSpecId)!;

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.railCooldown > 0) this.railCooldown -= dt;
    if (this.magnetMs > 0) this.magnetMs = Math.max(0, this.magnetMs - dt * 1000);
    if (this.speedShoesMs > 0) this.speedShoesMs = Math.max(0, this.speedShoesMs - dt * 1000);
    if (this.invincibleMs > 0) this.invincibleMs = Math.max(0, this.invincibleMs - dt * 1000);
    if (this.powerUpLabelTimer > 0) {
      this.powerUpLabelTimer = Math.max(0, this.powerUpLabelTimer - dt);
      if (this.powerUpLabelTimer <= 0) this.lastPowerUpLabel = '';
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboLabel = '';
      }
    }
    if (this.cheatsUnlocked && this.playMode === 'story' && this.cheats.infiniteRings) {
      this.rings = Math.max(999, this.rings);
    }

    if (this.playMode === 'ghost-replay') {
      if (!this.replayPaused && this.replayDurationMs > 0) {
        this.replayTimeMs = Math.min(
          this.replayDurationMs,
          this.replayTimeMs + dt * 1000 * this.replaySpeed
        );
      }
      this.sampleGhostPoseAt(this.replayTimeMs);
      if (this.ghostVisible) {
        this.pos.copy(this.ghostPos);
        this.facingYaw = this.ghostYaw;
      }
      return;
    }

    for (const p of this.level.platforms) {
      if (p.moveAmpX && p.basePos) {
        const dx = Math.sin(elapsed * (p.moveSpeed ?? 1) + (p.movePhase ?? 0)) * p.moveAmpX;
        const w = p.maxX - p.minX;
        const cx = p.basePos.x + dx;
        p.minX = cx - w / 2;
        p.maxX = cx + w / 2;
        if (p.mesh) p.mesh.position.x = cx;
      }
    }

    for (const b of this.level.badniks) {
      if (!b.alive) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          b.alive = true;
          b.group.visible = true;
        }
        continue;
      }
      const speedMult = b.patrolSpeed || (b.isBoss ? 3.0 : 2.0);
      const wave = Math.sin(elapsed * speedMult + b.phase) * b.patrolAmp;
      b.pos.copy(b.homePos);
      if (b.patrolAxis === 'x') b.pos.x += wave;
      else if (b.patrolAxis === 'z') b.pos.z += wave;
      else b.pos.y += wave;
      b.group.position.copy(b.pos);
      b.group.rotation.y = Math.sin(elapsed * 1.5 + b.phase) * 0.45;
    }

    if (
      this.gameState === 'cleared' ||
      this.gameState === 'special-cleared' ||
      this.gameState === 'special-failed'
    ) {
      this.vel.multiplyScalar(0.9);
      this.rig.root.rotation.y += dt * 1.8;
      return;
    }

    if (this.gameState === 'special-stage') {
      this.specialTimeLeftMs = Math.max(0, this.specialTimeLeftMs - dt * 1000);
      if (this.specialTimeLeftMs <= 0) {
        this.gameState = 'special-failed';
        dreamAudio.playRingLoss();
        this.pushHud(true);
        return;
      }
    } else {
      this.elapsedMs += dt * 1000;
    }

    if (this.keys.has('KeyQ')) this.camYaw += dt * 2.1;
    if (this.keys.has('KeyE')) this.camYaw -= dt * 2.1;

    let inX = this.virtualInput.moveX;
    let inZ = this.virtualInput.moveZ;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;

    const inputLen = Math.hypot(inX, inZ);
    if (inputLen > 1) {
      inX /= inputLen;
      inZ /= inputLen;
    }

    const boostHeld =
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('KeyX') ||
      this.virtualInput.boostHeld;
    const jumpHeld =
      this.keys.has('Space') || this.keys.has('KeyZ') || this.virtualInput.jumpHeld;

    _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _v2.set(0, 0, 0).addScaledVector(_right, inX).addScaledVector(_forward, -inZ);
    const hasMove = _v2.lengthSq() > 0.01;
    if (hasMove) _v2.normalize();

    const cheatsAllowed = this.cheatsUnlocked && this.playMode === 'story';
    const godActive =
      this.isSuperActive ||
      this.invincibleMs > 0 ||
      (cheatsAllowed && this.cheats.godMode);
    const debugFly = cheatsAllowed && this.cheats.debugMode;
    const isBoosting =
      (boostHeld && (this.isSuperActive || this.stamina > 2) && !this.grindingRail) ||
      (cheatsAllowed && this.cheats.hyperSpeed && hasMove);

    if (debugFly) {
      this.grindingRail = null;
      this.isHoming = false;
      this.isSpinning = false;
      this.grounded = false;
      this.stamina = 100;
      const flySpeed = 56;
      this.vel.x = _v2.x * flySpeed;
      this.vel.z = _v2.z * flySpeed;
      let flyY = 0;
      if (jumpHeld) flyY += 34;
      if (boostHeld) flyY -= 34;
      this.vel.y = flyY;
      this.pos.addScaledVector(this.vel, dt);
      if (hasMove) {
        const targetYaw = Math.atan2(-_v2.x, -_v2.z);
        let diff = targetYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 12);
      }
    } else {
      if (isBoosting && !this.prevManualBoost) {
        dreamAudio.playBoost();
      }
      this.prevManualBoost = isBoosting;
      if (this.isSuperActive || this.invincibleMs > 0) {
        this.stamina = 100;
      } else if (isBoosting) {
        this.stamina = Math.max(0, this.stamina - dt * 25);
        if (Math.random() < 0.4) {
          this.spawnParticles(this.pos, 1, this.currentChar === 'sonica' ? 'pink' : 'boost');
        }
      } else {
        this.stamina = Math.min(100, this.stamina + dt * (this.grounded ? 22 : 10));
      }

      if ((this.isSuperActive || this.invincibleMs > 0) && Math.random() < 0.25) {
        this.spawnParticles(this.pos, 1, this.invincibleMs > 0 ? 'pink' : 'spark');
      }

      this.findBestHomingTarget();

      const speedMult =
        (this.speedShoesMs > 0 ? 1.35 : 1) *
        (cheatsAllowed && this.cheats.hyperSpeed ? 1.85 : 1);
      const gravity = cheatsAllowed && this.cheats.moonGravity ? 19 : 42;

      if (this.grindingRail) {
        const rail = this.grindingRail;
        this.railSpeed = Math.min(58 * speedMult, Math.max(29, this.railSpeed + dt * 8));
        const stepPerSample = rail.length / (rail.samples.length - 1);
        this.railSampleIdx += (this.railSpeed * dt) / stepPerSample;

        this.railComboAccum += dt;
        if (this.railComboAccum >= 0.65) {
          this.railComboAccum = 0;
          this.addCombo(1, 'Rail Grind', 50);
        }

        if (Math.random() < 0.55) {
          this.spawnParticles(this.pos, 1, 'spark');
        }
        dreamAudio.playRailGrindTick();

        if (this.jumpJustPressed) {
          this.jumpJustPressed = false;
          this.grindingRail = null;
          this.railCooldown = 0.3;
          this.vel.y = charSpec.jumpForce * 0.98;
          this.grounded = false;
          this.isSpinning = true;
          this.addCombo(1, 'Rail Jump', 35);
          dreamAudio.playJump();
        } else if (this.railSampleIdx >= rail.samples.length - 1) {
          const endTan = rail.tangents[rail.tangents.length - 1];
          this.vel.copy(endTan).multiplyScalar(this.railSpeed);
          this.vel.y = Math.max(this.vel.y, 9);
          this.grindingRail = null;
          this.railCooldown = 0.25;
          this.grounded = false;
        } else {
          const idx = Math.floor(this.railSampleIdx);
          const frac = this.railSampleIdx - idx;
          const p0 = rail.samples[idx];
          const p1 = rail.samples[Math.min(idx + 1, rail.samples.length - 1)];
          const t0 = rail.tangents[idx];
          this.pos.lerpVectors(p0, p1, frac);
          this.pos.y += 0.35;
          this.vel.copy(t0).multiplyScalar(this.railSpeed);
          this.facingYaw = Math.atan2(-t0.x, -t0.z);
          this.isSpinning = false;
          this.isHoming = false;
        }
      } else if (this.isHoming) {
        _v1.subVectors(this.homingTargetPos, _v3.set(this.pos.x, this.pos.y + 0.7, this.pos.z));
        const dist = _v1.length();
        if (dist < 1.6 || dist > 30) {
          this.isHoming = false;
          if (this.homingTargetKind === 'badnik' && this.homingTargetIndex >= 0) {
            this.damageBadnik(this.homingTargetIndex);
          } else if (this.homingTargetKind === 'itembox' && this.homingTargetIndex >= 0) {
            this.breakItemBox(this.homingTargetIndex);
          } else {
            this.vel.y = 14;
          }
        } else {
          _v1.normalize().multiplyScalar(68 * Math.min(1.5, speedMult));
          this.vel.copy(_v1);
          this.pos.addScaledVector(this.vel, dt);
          this.facingYaw = Math.atan2(-this.vel.x, -this.vel.z);
          this.spawnParticles(
            this.pos,
            1,
            this.isSuperActive ? 'spark' : this.currentChar === 'sonica' ? 'pink' : 'boost'
          );
        }
      } else {
        const maxSpeed = (isBoosting ? charSpec.topSpeed * 1.45 : charSpec.topSpeed) * speedMult;
        const accel =
          (isBoosting ? charSpec.accel * 1.55 : charSpec.accel) *
          speedMult *
          (this.grounded ? 1 : 0.68);

        if (hasMove) {
          const curSpeed = Math.hypot(this.vel.x, this.vel.z);
          if (this.grounded && curSpeed > 18) {
            const dot = (this.vel.x / curSpeed) * _v2.x + (this.vel.z / curSpeed) * _v2.z;
            const nowMs = performance.now();
            if (dot < -0.55 && nowMs - this.lastSkidSfxMs > 450) {
              this.lastSkidSfxMs = nowMs;
              dreamAudio.playSkid();
            }
          }
          this.vel.x += _v2.x * accel * dt;
          this.vel.z += _v2.z * accel * dt;
          const targetYaw = Math.atan2(-_v2.x, -_v2.z);
          let diff = targetYaw - this.facingYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.facingYaw += diff * Math.min(1, dt * 11);
        } else if (isBoosting) {
          const fx = -Math.sin(this.facingYaw);
          const fz = -Math.cos(this.facingYaw);
          this.vel.x += fx * accel * dt;
          this.vel.z += fz * accel * dt;
        } else {
          const drag = this.grounded ? 0.91 : 0.985;
          this.vel.x *= Math.pow(drag, dt * 60);
          this.vel.z *= Math.pow(drag, dt * 60);
        }

        const hSpeed = Math.hypot(this.vel.x, this.vel.z);
        if (hSpeed > maxSpeed) {
          const excess = THREE.MathUtils.damp(hSpeed, maxSpeed, 5, dt);
          const scale = excess / hSpeed;
          this.vel.x *= scale;
          this.vel.z *= scale;
        }

        if (this.jumpJustPressed) {
          this.jumpJustPressed = false;
          if (this.grounded || this.coyoteTimer > 0) {
            this.vel.y = charSpec.jumpForce;
            this.grounded = false;
            this.coyoteTimer = 0;
            this.isSpinning = true;
            this.airSkillUsed = false;
            dreamAudio.playJump();
          } else if (this.homingTargetIndex >= 0) {
            this.isHoming = true;
            this.isSpinning = true;
            dreamAudio.playHomingDash();
          } else if (
            !this.airSkillUsed &&
            (charSpec.abilityClass === 'Speed' ||
              charSpec.abilityClass === 'Chaos' ||
              charSpec.abilityClass === 'Super')
          ) {
            this.airSkillUsed = true;
            const fx = -Math.sin(this.facingYaw);
            const fz = -Math.cos(this.facingYaw);
            this.vel.x = fx * charSpec.topSpeed * 1.3 * speedMult;
            this.vel.z = fz * charSpec.topSpeed * 1.3 * speedMult;
            this.vel.y = Math.max(this.vel.y, 7.8);
            this.addCombo(1, 'Air Dash', 40);
            this.spawnParticles(
              this.pos,
              8,
              this.isSuperActive ? 'spark' : this.currentChar === 'sonica' ? 'pink' : 'boost'
            );
            dreamAudio.playAirDash();
          }
        }

        this.isAirSkillActive = false;
        if (!this.grounded && jumpHeld && this.airTime > 0.18 && this.vel.y < 3.5) {
          if (charSpec.abilityClass === 'Flight' || charSpec.abilityClass === 'Super') {
            this.isAirSkillActive = true;
            this.isSpinning = false;
            this.vel.y = THREE.MathUtils.clamp(this.vel.y + 42 * dt, -2, 5.2);
          } else if (charSpec.abilityClass === 'Power' || charSpec.abilityClass === 'Chaos') {
            this.isAirSkillActive = true;
            this.isSpinning = false;
            const fx = -Math.sin(this.facingYaw);
            const fz = -Math.cos(this.facingYaw);
            this.vel.x = THREE.MathUtils.lerp(this.vel.x, fx * charSpec.topSpeed * 1.1 * speedMult, dt * 6);
            this.vel.z = THREE.MathUtils.lerp(this.vel.z, fz * charSpec.topSpeed * 1.1 * speedMult, dt * 6);
            this.vel.y = Math.max(this.vel.y, -2.2);
          }
        }

        if (!this.isAirSkillActive) {
          this.vel.y -= gravity * dt;
        }

        const prevY = this.pos.y;
        this.pos.addScaledVector(this.vel, dt);

        let highestGround: number | null = null;
        for (const p of this.level.platforms) {
          const hy = getPlatformHeightAt(p, this.pos.x, this.pos.z);
          if (hy !== null) {
            if (prevY >= hy - 1.2 && this.pos.y <= hy + 0.35 && this.vel.y <= 0.5) {
              if (highestGround === null || hy > highestGround) {
                highestGround = hy;
              }
            }
          }
        }

        if (highestGround !== null) {
          this.pos.y = highestGround;
          this.vel.y = 0;
          this.grounded = true;
          this.coyoteTimer = 0.14;
          this.airTime = 0;
          this.isSpinning = false;
          this.airSkillUsed = false;
          this.isAirSkillActive = false;
          this.lastSafePos.set(this.pos.x, highestGround + 0.6, this.pos.z);
        } else {
          this.grounded = false;
          this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
          this.airTime += dt;
        }

        if (this.railCooldown <= 0 && this.vel.y <= 4) {
          for (const rail of this.level.rails) {
            for (let i = 0; i < rail.samples.length - 1; i++) {
              const s = rail.samples[i];
              const dSq =
                (this.pos.x - s.x) ** 2 +
                (this.pos.y - s.y) ** 2 +
                (this.pos.z - s.z) ** 2;
              if (dSq < 2.2) {
                this.grindingRail = rail;
                this.railSampleIdx = i;
                this.railSpeed = Math.max(32, Math.hypot(this.vel.x, this.vel.z));
                this.railComboAccum = 0;
                this.grounded = false;
                this.isSpinning = false;
                this.addCombo(1, 'Rail Snap', 45);
                this.spawnParticles(this.pos, 8, 'spark');
                dreamAudio.playRing(3);
                break;
              }
            }
            if (this.grindingRail) break;
          }
        }
      }

      if (this.pos.y < -16) {
        if (!godActive) {
          if (this.hasShield) {
            this.hasShield = false;
            dreamAudio.playShieldBlock();
          } else {
            this.scatterRings();
          }
        }
        this.pos.copy(this.lastSafePos);
        this.vel.set(0, 2, 0);
        this.isHoming = false;
        this.grindingRail = null;
        this.invulnTimer = 1.5;
      }
    }

    // Rings (with Magnet attraction)
    for (let i = this.level.rings.length - 1; i >= 0; i--) {
      const r = this.level.rings[i];
      if (r.dynamic && !r.collected && r.vel && r.life !== undefined) {
        r.life -= dt;
        r.vel.y -= 28 * dt;
        r.pos.addScaledVector(r.vel, dt);
        if (r.pos.y < this.lastSafePos.y) {
          r.pos.y = this.lastSafePos.y;
          r.vel.y = Math.abs(r.vel.y) * 0.62;
        }
        r.mesh.position.copy(r.pos);
        if (r.life <= 0) {
          this.level.group.remove(r.mesh);
          this.level.rings.splice(i, 1);
          continue;
        }
      }
      if (r.collected) continue;
      r.mesh.rotation.y += dt * 3.8;

      if (this.magnetMs > 0) {
        _v1.set(this.pos.x - r.pos.x, this.pos.y + 0.8 - r.pos.y, this.pos.z - r.pos.z);
        const mDistSq = _v1.lengthSq();
        if (mDistSq > 0.05 && mDistSq < 144) {
          _v1.normalize().multiplyScalar(28 * dt);
          r.pos.add(_v1);
          r.mesh.position.copy(r.pos);
        }
      }

      const distSq =
        (this.pos.x - r.pos.x) ** 2 +
        (this.pos.y + 0.8 - r.pos.y) ** 2 +
        (this.pos.z - r.pos.z) ** 2;
      if (distSq < (this.isSuperActive ? 4.4 : 2.6)) {
        r.collected = true;
        r.mesh.visible = false;
        this.rings++;
        this.addCombo(1, 'Ring Line', 25);
        this.stamina = Math.min(100, this.stamina + 6);
        dreamAudio.playRing(this.combo);
        this.spawnParticles(r.pos, 4, 'spark');
      }
    }

    // Power-Up Item Boxes
    for (let i = 0; i < this.level.itemBoxes.length; i++) {
      const box = this.level.itemBoxes[i];
      if (box.collected) continue;
      box.group.rotation.y += dt * 2.2;
      const distSq =
        (this.pos.x - box.pos.x) ** 2 +
        (this.pos.y + 0.8 - (box.pos.y + 1.0)) ** 2 +
        (this.pos.z - box.pos.z) ** 2;
      if (distSq < 4.5) {
        this.breakItemBox(i);
      }
    }

    // Dream Orbs
    for (const orb of this.level.dreamOrbs) {
      if (orb.collected) continue;
      orb.group.rotation.y += dt * 1.8;
      orb.group.position.y = orb.pos.y + Math.sin(elapsed * 2.5) * 0.3;
      const distSq =
        (this.pos.x - orb.pos.x) ** 2 +
        (this.pos.y + 0.9 - orb.pos.y) ** 2 +
        (this.pos.z - orb.pos.z) ** 2;
      if (distSq < 5.5) {
        orb.collected = true;
        orb.group.visible = false;
        this.dreamOrbs++;
        this.addCombo(2, 'Blue Orb', 500);
        this.stamina = 100;
        dreamAudio.playDreamOrb();
        this.spawnParticles(orb.pos, 12, 'boost');
      }
    }

    // Secret Pink Orb!
    if (!this.level.pinkOrb.collected) {
      const po = this.level.pinkOrb;
      po.group.rotation.y += dt * 2.4;
      po.group.position.y = po.pos.y + Math.sin(elapsed * 3.0) * 0.35;
      const distSq =
        (this.pos.x - po.pos.x) ** 2 +
        (this.pos.y + 0.9 - po.pos.y) ** 2 +
        (this.pos.z - po.pos.z) ** 2;
      if (distSq < 6.0) {
        po.collected = true;
        po.group.visible = false;
        this.pinkOrbFound = true;
        this.addCombo(3, 'Secret Pink Orb', 1500);
        this.stamina = 100;
        dreamAudio.playPinkOrb();
        this.spawnParticles(po.pos, 18, 'pink');
        this.pushHud(true);
      }
    }

    // Springs
    for (const s of this.level.springs) {
      if (s.bounceTimer > 0) {
        s.bounceTimer -= dt;
        s.mesh.scale.y = 1 + Math.sin(s.bounceTimer * 28) * 0.35;
      } else {
        s.mesh.scale.y = 1;
      }
      const distSq =
        (this.pos.x - s.pos.x) ** 2 +
        (this.pos.y - s.pos.y) ** 2 +
        (this.pos.z - s.pos.z) ** 2;
      if (distSq < 3.2) {
        if (s.bounceTimer <= 0) {
          this.addCombo(1, 'Spring Launch', 50);
        }
        this.vel.y = s.impulseY;
        this.vel.x = s.dir.x * s.impulseForward;
        this.vel.z = s.dir.z * s.impulseForward;
        this.grounded = false;
        this.isHoming = false;
        this.isSpinning = true;
        this.airSkillUsed = false;
        s.bounceTimer = 0.35;
        dreamAudio.playSpring();
      }
    }

    // Dash Pads
    for (const pad of this.level.dashPads) {
      if (
        Math.abs(this.pos.x - pad.pos.x) < pad.halfW &&
        Math.abs(this.pos.z - pad.pos.z) < pad.halfD &&
        Math.abs(this.pos.y - pad.pos.y) < 1.6
      ) {
        if (Math.hypot(this.vel.x, this.vel.z) < pad.boostSpeed * 0.9) {
          this.addCombo(1, 'Dash Panel', 60);
        }
        this.vel.x = pad.dir.x * pad.boostSpeed;
        this.vel.z = pad.dir.z * pad.boostSpeed;
        this.facingYaw = Math.atan2(-pad.dir.x, -pad.dir.z);
        this.stamina = Math.min(100, this.stamina + 25);
        dreamAudio.playBoost();
      }
    }

    // Dash Rings
    for (const dr of this.level.dashRings) {
      dr.mesh.rotation.z += dt * 2.5;
      const distSq =
        (this.pos.x - dr.pos.x) ** 2 +
        (this.pos.y + 0.8 - dr.pos.y) ** 2 +
        (this.pos.z - dr.pos.z) ** 2;
      if (distSq < 7.2) {
        this.vel.copy(dr.dir).multiplyScalar(dr.speed);
        this.facingYaw = Math.atan2(-dr.dir.x, -dr.dir.z);
        this.isHoming = false;
        this.isSpinning = true;
        this.addCombo(1, 'Rainbow Ring', 80);
        dreamAudio.playBoost();
      }
    }

    // Badniks, Spike Bombs & Bosses
    for (let i = 0; i < this.level.badniks.length; i++) {
      const b = this.level.badniks[i];
      if (!b.alive) continue;
      const distSq =
        (this.pos.x - b.pos.x) ** 2 +
        (this.pos.y + 0.8 - (b.pos.y + 1.0)) ** 2 +
        (this.pos.z - b.pos.z) ** 2;
      if (distSq < (b.isBoss ? 4.4 : 2.3)) {
        if (b.isHazardBomb) {
          if (!godActive && this.invulnTimer <= 0) {
            this.invulnTimer = 1.4;
            this.vel.y = 9;
            this.vel.z = 12;
            if (this.hasShield) {
              this.hasShield = false;
              dreamAudio.playShieldBlock();
              this.spawnParticles(this.pos, 14, 'boost');
            } else {
              dreamAudio.playHazardBump();
              this.scatterRings();
              this.specialTimeLeftMs = Math.max(0, this.specialTimeLeftMs - 2500);
            }
          }
        } else if (
          this.isSpinning ||
          isBoosting ||
          this.vel.y < -4 ||
          (godActive && !b.isBoss)
        ) {
          this.damageBadnik(i);
        } else if (!godActive && this.invulnTimer <= 0) {
          this.invulnTimer = 1.6;
          this.vel.y = 10;
          this.vel.z = 10;
          if (this.hasShield) {
            this.hasShield = false;
            dreamAudio.playShieldBlock();
            this.spawnParticles(this.pos, 14, 'boost');
          } else {
            this.scatterRings();
          }
        }
      }
    }

    // Special Stage Chaos Emerald finish
    if (this.inSpecialStage && this.level.emeraldMesh && this.level.emeraldPos) {
      this.level.emeraldMesh.rotation.y += dt * 2.6;
      this.level.emeraldMesh.position.y =
        this.level.emeraldPos.y + Math.sin(elapsed * 3.2) * 0.35;
      const emDistSq =
        (this.pos.x - this.level.emeraldPos.x) ** 2 +
        (this.pos.y + 0.8 - this.level.emeraldPos.y) ** 2 +
        (this.pos.z - this.level.emeraldPos.z) ** 2;
      if (emDistSq < 11) {
        this.gameState = 'special-cleared';
        this.score += 3000 + Math.round(this.specialTimeLeftMs / 10);
        dreamAudio.playEmeraldFanfare();
        this.spawnParticles(this.level.emeraldPos, 28, 'spark');
        this.pushHud(true);
      }
      return;
    }

    // Regular Stage: Boss Gate, Portal Shield & Giant Big Ring behind the Portal!
    const bossInfo = this.getBossHudInfo();
    const bossReady = !bossInfo.active || bossInfo.defeated;
    const bigRingUnlocked = this.isBigRingQualified();
    if (bigRingUnlocked && !this.prevBigRingUnlocked) {
      this.prevBigRingUnlocked = true;
      dreamAudio.playBarrierBreak();
    }

    this.level.portalShieldMesh.visible = !(bigRingUnlocked && bossReady);
    this.level.bigRingMesh.rotation.y += dt * (bigRingUnlocked ? 2.8 : 0.9);
    const ringScale = bigRingUnlocked ? 1 + Math.sin(elapsed * 5) * 0.06 : 0.92;
    this.level.bigRingMesh.scale.setScalar(ringScale);

    this.level.goalRingMesh.rotation.y += dt * 2.4;

    if (!bossReady) {
      // Keep the Goal Gate sealed until the Boss Battle Level bosses are defeated!
      if (this.pos.z < this.level.goalPos.z + 5) {
        this.pos.z = this.level.goalPos.z + 5;
        this.vel.z = Math.max(8, Math.abs(this.vel.z) * 0.5);
      }
      return;
    }

    // Record Ghost Frame during standard/time-attack stage runs
    if (!this.inSpecialStage && this.elapsedMs >= this.nextRecordMs) {
      this.pushGhostFrame(isBoosting);
      this.nextRecordMs += this.recordSampleIntervalMs;
    }

    // Update live ghost hologram during Time Attack / Story race
    if (!this.inSpecialStage && this.ghostEnabled && this.activeGhost) {
      this.sampleGhostPoseAt(this.elapsedMs);
    } else {
      this.ghostVisible = false;
    }

    // Direct entry into Giant Big Ring behind the Goal Portal
    if (bigRingUnlocked) {
      const bigDistSq =
        (this.pos.x - this.level.bigRingPos.x) ** 2 +
        (this.pos.z - this.level.bigRingPos.z) ** 2;
      if (bigDistSq < 28 && Math.abs(this.pos.y - this.level.bigRingPos.y) < 9) {
        this.enteredBigRing = true;
        this.pushGhostFrame(isBoosting, true);
        this.completedGhostPacked = this.recordedFrames.slice();
        this.gameState = 'cleared';
        this.score += this.rings * 50 + this.dreamOrbs * 400 + (this.pinkOrbFound ? 1000 : 0);
        dreamAudio.playBigRingWarp();
        this.spawnParticles(this.level.bigRingPos, 28, 'spark');
        this.pushHud(true);
        return;
      }
    }

    // Standard Goal Portal Clear (stops right at portal if Big Ring not unlocked or player centers on portal)
    const goalDistSq =
      (this.pos.x - this.level.goalPos.x) ** 2 +
      (this.pos.z - this.level.goalPos.z) ** 2;
    if (
      goalDistSq < (bigRingUnlocked ? 16 : 34) &&
      Math.abs(this.pos.y - this.level.goalPos.y) < 10 &&
      (!bigRingUnlocked || this.pos.z > this.level.goalPos.z - 2.2)
    ) {
      this.pushGhostFrame(isBoosting, true);
      this.completedGhostPacked = this.recordedFrames.slice();
      this.gameState = 'cleared';
      this.score += this.rings * 50 + this.dreamOrbs * 400 + (this.pinkOrbFound ? 1000 : 0);
      dreamAudio.playStageClear();
      this.spawnParticles(this.level.goalPos, 24, this.pinkOrbFound ? 'pink' : 'boost');
      this.pushHud(true);
    }
  }

  private pushGhostFrame(isBoosting: boolean, forceFinal = false): void {
    if (this.recordedFrames.length >= 2700) {
      if (forceFinal) {
        this.recordedFrames.splice(this.recordedFrames.length - 6, 6);
      } else {
        // Halve density so runs up to several minutes stay under 450 frames (2700 ints)
        const compacted: number[] = [];
        for (let i = 0; i + 5 < this.recordedFrames.length; i += 12) {
          compacted.push(
            this.recordedFrames[i],
            this.recordedFrames[i + 1],
            this.recordedFrames[i + 2],
            this.recordedFrames[i + 3],
            this.recordedFrames[i + 4],
            this.recordedFrames[i + 5]
          );
        }
        this.recordedFrames = compacted;
        this.recordSampleIntervalMs *= 2;
      }
    }
    const flags =
      (this.isSpinning ? 1 : 0) |
      (isBoosting ? 2 : 0) |
      (this.grindingRail !== null ? 4 : 0) |
      (this.isSuperActive ? 8 : 0);
    this.recordedFrames.push(
      Math.round(this.elapsedMs),
      Math.round(this.pos.x * 100),
      Math.round(this.pos.y * 100),
      Math.round(this.pos.z * 100),
      Math.round(this.facingYaw * 100),
      flags
    );
  }

  private sampleGhostPoseAt(tMs: number): void {
    const ghost = this.activeGhost;
    if (
      !ghost ||
      !this.ghostRig ||
      !this.ghostEnabled ||
      ghost.levelNumber !== this.currentLevelNum ||
      ghost.ghostPacked.length < 6
    ) {
      this.ghostVisible = false;
      return;
    }

    const arr = ghost.ghostPacked;
    const frameCount = Math.floor(arr.length / 6);
    if (frameCount === 0) {
      this.ghostVisible = false;
      return;
    }

    this.ghostVisible = true;
    if (tMs <= arr[0] || frameCount === 1) {
      this.ghostPos.set(arr[1] / 100, arr[2] / 100, arr[3] / 100);
      this.ghostYaw = arr[4] / 100;
      this.ghostFlags = arr[5];
      this.ghostSpeedEstimate = 0;
      return;
    }

    const lastBase = (frameCount - 1) * 6;
    if (tMs >= arr[lastBase]) {
      this.ghostPos.set(arr[lastBase + 1] / 100, arr[lastBase + 2] / 100, arr[lastBase + 3] / 100);
      this.ghostYaw = arr[lastBase + 4] / 100;
      this.ghostFlags = arr[lastBase + 5];
      this.ghostSpeedEstimate = 0;
      return;
    }

    let lo = 0;
    let hi = frameCount - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid * 6] <= tMs) lo = mid;
      else hi = mid;
    }

    const i0 = lo * 6;
    const i1 = Math.min(frameCount - 1, lo + 1) * 6;
    const t0 = arr[i0];
    const t1 = arr[i1];
    const span = Math.max(1, t1 - t0);
    const alpha = Math.max(0, Math.min(1, (tMs - t0) / span));

    const x0 = arr[i0 + 1] / 100;
    const y0 = arr[i0 + 2] / 100;
    const z0 = arr[i0 + 3] / 100;
    const x1 = arr[i1 + 1] / 100;
    const y1 = arr[i1 + 2] / 100;
    const z1 = arr[i1 + 3] / 100;

    this.ghostPos.set(
      THREE.MathUtils.lerp(x0, x1, alpha),
      THREE.MathUtils.lerp(y0, y1, alpha),
      THREE.MathUtils.lerp(z0, z1, alpha)
    );

    const yaw0 = arr[i0 + 4] / 100;
    const yaw1 = arr[i1 + 4] / 100;
    let dy = yaw1 - yaw0;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.ghostYaw = yaw0 + dy * alpha;
    this.ghostFlags = arr[i0 + 5];
    this.ghostSpeedEstimate = Math.hypot(x1 - x0, z1 - z0) / (span / 1000);
  }

  private computeGhostSplitDeltaMs(): number | null {
    const ghost = this.activeGhost;
    if (
      !ghost ||
      !this.ghostEnabled ||
      ghost.levelNumber !== this.currentLevelNum ||
      ghost.ghostPacked.length < 6 ||
      this.playMode === 'ghost-replay'
    ) {
      return null;
    }
    if (this.gameState === 'cleared') {
      return Math.round(this.elapsedMs - ghost.timeMs);
    }
    const arr = ghost.ghostPacked;
    const frameCount = Math.floor(arr.length / 6);
    const myZ100 = Math.round(this.pos.z * 100);
    for (let i = 0; i < frameCount; i++) {
      if (arr[i * 6 + 3] <= myZ100) {
        return Math.round(this.elapsedMs - arr[i * 6]);
      }
    }
    return Math.round(this.elapsedMs - ghost.timeMs);
  }

  private updateCutsceneVisuals(dt: number, elapsed: number): void {
    if (!this.cutsceneGroup || !this.cutsceneBeat) return;
    this.cutsceneTime += dt;

    const base = this.cutsceneGroup.position;

    if (this.cutsceneEggman && this.cutsceneEggman.visible) {
      if (this.cutsceneId === 'sonica-secret' || this.cutsceneBeat.mood === 'annoyed') {
        const lift = Math.min(18, this.cutsceneTime * 3.8);
        this.cutsceneEggman.position.set(
          Math.sin(elapsed * 9) * 0.35,
          1.5 + lift,
          -7 - this.cutsceneTime * 4
        );
        this.cutsceneEggman.rotation.z = Math.sin(elapsed * 14) * 0.14;
      } else {
        this.cutsceneEggman.position.set(0, 1.5 + Math.sin(elapsed * 2.4) * 0.35, -7);
      }
    }

    if (this.cutsceneSonica && this.cutsceneSonica.root.visible && this.cutsceneHero) {
      if (this.cutsceneBeat.mood === 'sweet') {
        const approach = Math.min(1, this.cutsceneTime * 0.85);
        this.cutsceneSonica.root.position.x = THREE.MathUtils.lerp(1.2, -1.15, approach);
        this.cutsceneSonica.root.position.z = THREE.MathUtils.lerp(2.5, 2.05, approach);
        this.cutsceneSonica.root.rotation.y = -Math.PI / 2;
        this.cutsceneHero.root.rotation.y = Math.PI / 2;
        if (Math.random() < 0.25) {
          _v1.set(base.x - 1.5, base.y + 1.6, base.z + 2.0);
          this.spawnParticles(_v1, 1, 'pink');
        }
      } else {
        this.cutsceneSonica.root.position.set(1.2, Math.abs(Math.sin(elapsed * 4)) * 0.25, 2.5);
        this.cutsceneSonica.root.rotation.y = Math.PI;
      }
    }

    if (this.cutsceneCinos && this.cutsceneCinos.root.visible) {
      this.cutsceneCinos.root.position.y = Math.sin(elapsed * 3) * 0.12;
      if (Math.random() < 0.18) {
        _v1.set(base.x, base.y + 1.1, base.z - 5.5);
        this.spawnParticles(_v1, 1, 'boost');
      }
    }

    const focus = this.cutsceneBeat.cameraFocus;
    if (focus === 'eggman' && this.cutsceneEggman) {
      _desiredCam.set(base.x + 3.2, base.y + 3.5, base.z - 0.5);
      _lookTarget.set(
        base.x + this.cutsceneEggman.position.x,
        base.y + this.cutsceneEggman.position.y + 1.5,
        base.z + this.cutsceneEggman.position.z
      );
    } else if (focus === 'metal-cinos') {
      _desiredCam.set(base.x + 2.5, base.y + 2.2, base.z - 1.2);
      _lookTarget.set(base.x, base.y + 1.2, base.z - 5.5);
    } else if (focus === 'sonica') {
      _desiredCam.set(base.x - 1.4, base.y + 1.9, base.z + 6.4);
      _lookTarget.set(base.x - 1.5, base.y + 1.2, base.z + 2.0);
    } else if (focus === 'hero') {
      _desiredCam.set(base.x - 4.2, base.y + 2.0, base.z + 6.0);
      _lookTarget.set(base.x - 2.0, base.y + 1.2, base.z + 2.0);
    } else {
      _desiredCam.set(base.x + 7.5, base.y + 4.8, base.z + 8.5);
      _lookTarget.set(base.x, base.y + 1.4, base.z - 2.0);
    }

    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _desiredCam.x, 4.5, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _desiredCam.y, 4.5, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _desiredCam.z, 4.5, dt);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(_lookTarget);
  }

  private updateVisuals(dt: number, elapsed: number): void {
    if (!this.rig || !this.level) return;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 16 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(p.life / p.maxLife);
    }

    for (const prop of this.level.animatedProps) {
      prop.obj.rotation.y += prop.speedY * dt;
      if (prop.speedZ) prop.obj.rotation.z += prop.speedZ * dt;
    }

    if (this.cutsceneActive) {
      this.contactShadow.visible = false;
      this.shieldMesh.visible = false;
      this.magnetMesh.visible = false;
      this.ghostBeacon.visible = false;
      if (this.ghostRig) this.ghostRig.root.visible = false;
      this.updateCutsceneVisuals(dt, elapsed);
      return;
    }

    // Update Holographic Ghost Racer / Replay Rig
    if (this.ghostRig && this.ghostVisible && this.ghostEnabled) {
      this.ghostRig.root.visible = true;
      this.ghostRig.root.position.copy(this.ghostPos);
      this.ghostRig.root.rotation.y = this.ghostYaw;
      const gSpin = (this.ghostFlags & 1) !== 0;
      const gBoost = (this.ghostFlags & 2) !== 0;
      const gGrind = (this.ghostFlags & 4) !== 0;
      this.ghostRig.bodyPivot.visible = !gSpin || gGrind;
      this.ghostRig.spinBall.visible = gSpin && !gGrind;
      if (gSpin) {
        this.ghostRig.spinBall.rotation.x -= dt * 24;
      }
      this.ghostRig.boostAura.visible = gBoost && this.ghostSpeedEstimate > 10;
      if (this.ghostSpeedEstimate > 1.5 && !gGrind) {
        const freq = 6 + this.ghostSpeedEstimate * 0.42;
        const amp = Math.min(1.2, this.ghostSpeedEstimate * 0.036);
        this.ghostRig.leftLeg.rotation.x = Math.sin(elapsed * freq) * amp;
        this.ghostRig.rightLeg.rotation.x = -Math.sin(elapsed * freq) * amp;
        this.ghostRig.leftArm.rotation.x = -Math.sin(elapsed * freq) * amp * 0.85;
        this.ghostRig.rightArm.rotation.x = Math.sin(elapsed * freq) * amp * 0.85;
      } else {
        this.ghostRig.leftLeg.rotation.x = 0;
        this.ghostRig.rightLeg.rotation.x = 0;
      }
      this.ghostBeacon.visible = true;
      this.ghostBeacon.position.set(this.ghostPos.x, this.ghostPos.y + 0.08, this.ghostPos.z);
      this.ghostBeacon.rotation.z = elapsed * 2.5;
    } else {
      if (this.ghostRig) this.ghostRig.root.visible = false;
      this.ghostBeacon.visible = false;
    }

    if (this.playMode === 'ghost-replay') {
      this.rig.root.visible = false;
      this.contactShadow.visible = false;
      this.shieldMesh.visible = false;
      this.magnetMesh.visible = false;
      const rSpeed = this.ghostSpeedEstimate;
      const camDist = 9.5 + Math.min(3.5, rSpeed * 0.07);
      const camHeight = 4.2 + Math.sin(this.camPitch) * 6.5;
      _desiredCam.set(
        this.ghostPos.x + Math.sin(this.camYaw) * camDist,
        this.ghostPos.y + camHeight,
        this.ghostPos.z + Math.cos(this.camYaw) * camDist
      );
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _desiredCam.x, 9, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _desiredCam.y, 7, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _desiredCam.z, 9, dt);
      this.camera.position.copy(this.camPos);
      _lookTarget.set(this.ghostPos.x, this.ghostPos.y + 1.5, this.ghostPos.z);
      this.camera.lookAt(_lookTarget);
      this.keyLight.position.set(this.ghostPos.x + 22, this.ghostPos.y + 42, this.ghostPos.z + 20);
      this.keyLight.target.position.copy(this.ghostPos);
      this.keyLight.target.updateMatrixWorld();
      if (this.skyMesh) this.skyMesh.position.copy(this.ghostPos);
      return;
    }

    const hSpeed = Math.hypot(this.vel.x, this.vel.z);

    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = this.facingYaw;
    this.rig.root.visible =
      this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    this.shieldMesh.visible = this.hasShield;
    if (this.hasShield) {
      this.shieldMesh.position.set(this.pos.x, this.pos.y + 0.9, this.pos.z);
      this.shieldMesh.rotation.y += dt * 2.4;
      this.shieldMesh.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.04);
    }

    this.magnetMesh.visible = this.magnetMs > 0;
    if (this.magnetMs > 0) {
      this.magnetMesh.position.set(this.pos.x, this.pos.y + 0.9, this.pos.z);
      this.magnetMesh.rotation.z += dt * 4.5;
      this.magnetMesh.rotation.y += dt * 2.5;
    }

    const showSpinBall = this.isSpinning && !this.isAirSkillActive && !this.grindingRail;
    this.rig.bodyPivot.visible = !showSpinBall;
    this.rig.spinBall.visible = showSpinBall;
    if (showSpinBall) {
      this.rig.spinBall.rotation.x -= dt * 24;
      this.rig.spinBall.rotation.z += dt * 8;
    }

    const boostActive =
      (this.isSuperActive ||
        ((this.keys.has('ShiftLeft') ||
          this.keys.has('ShiftRight') ||
          this.keys.has('KeyX') ||
          this.virtualInput.boostHeld) &&
          this.stamina > 2)) &&
      hSpeed > 18;
    this.rig.boostAura.visible = boostActive;
    if (boostActive) {
      const pulse = 1 + Math.sin(elapsed * 45) * 0.1;
      this.rig.boostAura.scale.set(pulse, 1, pulse);
    }

    if (this.grindingRail) {
      this.rig.bodyPivot.rotation.x = 0.15;
      this.rig.bodyPivot.rotation.z = Math.sin(elapsed * 10) * 0.12;
      this.rig.leftLeg.rotation.x = 0.45;
      this.rig.rightLeg.rotation.x = -0.45;
      this.rig.leftArm.rotation.z = 0.7;
      this.rig.rightArm.rotation.z = -0.7;
    } else if (this.grounded && hSpeed > 1.2) {
      const freq = 6 + hSpeed * 0.42;
      const amp = Math.min(1.25, hSpeed * 0.038);
      this.rig.leftLeg.rotation.x = Math.sin(elapsed * freq) * amp;
      this.rig.rightLeg.rotation.x = -Math.sin(elapsed * freq) * amp;
      this.rig.leftArm.rotation.x = -Math.sin(elapsed * freq) * amp * 0.85;
      this.rig.rightArm.rotation.x = Math.sin(elapsed * freq) * amp * 0.85;
      this.rig.leftArm.rotation.z = 0;
      this.rig.rightArm.rotation.z = 0;
      this.rig.bodyPivot.rotation.x = Math.min(0.42, hSpeed * 0.011);
      this.rig.bodyPivot.rotation.z = 0;
    } else if (!this.grounded && this.isAirSkillActive) {
      this.rig.bodyPivot.rotation.x = 0.45;
      this.rig.leftLeg.rotation.x = 0.35;
      this.rig.rightLeg.rotation.x = 0.25;
      this.rig.leftArm.rotation.z = 0.9;
      this.rig.rightArm.rotation.z = -0.9;
    } else {
      this.rig.leftLeg.rotation.x = THREE.MathUtils.damp(this.rig.leftLeg.rotation.x, 0, 10, dt);
      this.rig.rightLeg.rotation.x = THREE.MathUtils.damp(this.rig.rightLeg.rotation.x, 0, 10, dt);
      this.rig.leftArm.rotation.x = THREE.MathUtils.damp(this.rig.leftArm.rotation.x, 0, 10, dt);
      this.rig.rightArm.rotation.x = THREE.MathUtils.damp(this.rig.rightArm.rotation.x, 0, 10, dt);
      this.rig.leftArm.rotation.z = 0;
      this.rig.rightArm.rotation.z = 0;
      this.rig.bodyPivot.rotation.x = THREE.MathUtils.damp(this.rig.bodyPivot.rotation.x, 0, 10, dt);
      this.rig.bodyPivot.rotation.z = 0;
    }

    if (this.currentChar === 'tails' && !this.isSuperActive) {
      this.rig.specialGroup.rotation.z += dt * (this.isAirSkillActive ? 28 : 8);
    } else if (this.isSuperActive) {
      this.rig.specialGroup.rotation.y += dt * 4.5;
    }

    let shadowY = -999;
    for (const p of this.level.platforms) {
      const hy = getPlatformHeightAt(p, this.pos.x, this.pos.z);
      if (hy !== null && hy <= this.pos.y + 0.5 && hy > shadowY) {
        shadowY = hy;
      }
    }
    if (shadowY > -500) {
      this.contactShadow.visible = true;
      this.contactShadow.position.set(this.pos.x, shadowY + 0.03, this.pos.z);
      const heightAbove = Math.max(0, this.pos.y - shadowY);
      const s = THREE.MathUtils.clamp(1 - heightAbove * 0.05, 0.35, 1);
      this.contactShadow.scale.set(s, s, 1);
      (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = s * 0.72;
    } else {
      this.contactShadow.visible = false;
    }

    if (!this.draggingCam && hSpeed > 8 && !this.keys.has('KeyQ') && !this.keys.has('KeyE')) {
      const travelYaw = Math.atan2(-this.vel.x, -this.vel.z);
      let diff = travelYaw - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) < Math.PI * 0.6) {
        this.camYaw += diff * Math.min(1, dt * 1.45);
      }
    }

    const camDist = 9.5 + Math.min(3.5, hSpeed * 0.07);
    const camHeight = 3.8 + Math.sin(this.camPitch) * 6.5;
    _desiredCam.set(
      this.pos.x + Math.sin(this.camYaw) * camDist,
      this.pos.y + camHeight,
      this.pos.z + Math.cos(this.camYaw) * camDist
    );
    this.camPos.x = THREE.MathUtils.damp(this.camPos.x, _desiredCam.x, 9, dt);
    this.camPos.y = THREE.MathUtils.damp(this.camPos.y, _desiredCam.y, 7, dt);
    this.camPos.z = THREE.MathUtils.damp(this.camPos.z, _desiredCam.z, 9, dt);
    this.camera.position.copy(this.camPos);

    _lookTarget.set(this.pos.x, this.pos.y + 1.5, this.pos.z);
    this.camera.lookAt(_lookTarget);

    const targetFov = THREE.MathUtils.clamp(64 + (hSpeed - 20) * 0.45, 64, 83);
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    this.keyLight.position.set(this.pos.x + 22, this.pos.y + 42, this.pos.z + 20);
    this.keyLight.target.position.copy(this.pos);
    this.keyLight.target.updateMatrixWorld();

    if (this.skyMesh) {
      this.skyMesh.position.copy(this.pos);
    }
  }

  private computeRank(): RankGrade {
    const spec = LEVEL_LIST[Math.max(0, Math.min(19, this.currentLevelNum - 1))];
    const orbRatio = this.dreamOrbs / spec.totalOrbs;
    if (orbRatio >= 0.8 && (this.pinkOrbFound || this.elapsedMs <= spec.parTimeMs * 1.15)) return 'S';
    if (orbRatio >= 0.6 || this.elapsedMs <= spec.parTimeMs) return 'A';
    if (orbRatio >= 0.2 || this.rings >= 15) return 'B';
    return 'C';
  }

  private pushHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 50) return;
    this.lastHudPush = now;

    let lockOn = { visible: false, x: 50, y: 50, label: '' };
    if (this.homingTargetIndex >= 0 && !this.grounded && !this.isHoming && !this.cutsceneActive) {
      _proj.copy(this.homingTargetPos).project(this.camera);
      if (_proj.z < 1) {
        const xPct = (_proj.x * 0.5 + 0.5) * 100;
        const yPct = (-_proj.y * 0.5 + 0.5) * 100;
        if (xPct > 5 && xPct < 95 && yPct > 5 && yPct < 95) {
          lockOn = {
            visible: true,
            x: xPct,
            y: yPct,
            label:
              this.homingTargetKind === 'badnik'
                ? 'ATTACK'
                : this.homingTargetKind === 'itembox'
                ? 'SMASH'
                : 'SPRING',
          };
        }
      }
    }

    const hSpeed = Math.hypot(this.vel.x, this.vel.z);
    const speedKmh = Math.round(hSpeed * 4.4);
    const spec = LEVEL_LIST[Math.max(0, Math.min(19, this.currentLevelNum - 1))];

    this.onHudUpdate({
      state: this.cutsceneActive ? 'cutscene' : this.gameState,
      playMode: this.playMode,
      rings: this.rings,
      dreamOrbs: this.dreamOrbs,
      totalOrbs: spec.totalOrbs,
      pinkOrbFound: this.pinkOrbFound,
      bigRingUnlocked: this.isBigRingQualified(),
      enteredBigRing: this.enteredBigRing,
      speedKmh: this.playMode === 'ghost-replay' ? Math.round(this.ghostSpeedEstimate * 4.4) : speedKmh,
      elapsedMs: this.playMode === 'ghost-replay' ? this.replayTimeMs : this.elapsedMs,
      specialTimeLeftMs: this.specialTimeLeftMs,
      score: this.score,
      combo: this.combo,
      comboLabel: this.comboLabel,
      comboTimeRatio: Math.max(0, Math.min(1, this.comboTimer / 4.5)),
      maxComboInRun: this.maxComboInRun,
      boxesBrokenInRun: this.boxesBrokenInRun,
      lastPowerUpLabel: this.powerUpLabelTimer > 0 ? this.lastPowerUpLabel : '',
      powerUps: {
        hasShield: this.hasShield,
        magnetMs: this.magnetMs,
        speedShoesMs: this.speedShoesMs,
        invincibleMs: this.invincibleMs,
      },
      debug: {
        x: Number(this.pos.x.toFixed(1)),
        y: Number(this.pos.y.toFixed(1)),
        z: Number(this.pos.z.toFixed(1)),
        vy: Number(this.vel.y.toFixed(1)),
        grounded: this.grounded,
      },
      ghostActive: Boolean(
        this.activeGhost &&
          this.ghostEnabled &&
          this.activeGhost.levelNumber === this.currentLevelNum
      ),
      ghostRunnerName: this.activeGhost?.runnerName ?? '',
      ghostTargetTimeMs: this.activeGhost?.timeMs ?? 0,
      ghostDeltaMs: this.computeGhostSplitDeltaMs(),
      replayPaused: this.replayPaused,
      replaySpeed: this.replaySpeed,
      replayProgressRatio:
        this.replayDurationMs > 0
          ? Math.max(0, Math.min(1, this.replayTimeMs / this.replayDurationMs))
          : 0,
      replayCurrentMs: this.replayTimeMs,
      replayDurationMs: this.replayDurationMs,
      stamina: Math.round(this.stamina),
      isBoosting:
        (this.isSuperActive ||
          ((this.keys.has('ShiftLeft') ||
            this.keys.has('ShiftRight') ||
            this.keys.has('KeyX') ||
            this.virtualInput.boostHeld) &&
            this.stamina > 2)) &&
        hSpeed > 18,
      isGrinding: this.grindingRail !== null,
      isAirSkillActive: this.isAirSkillActive,
      isSuperActive: this.isSuperActive,
      boss: this.getBossHudInfo(),
      lockOn,
      rank: this.computeRank(),
      enemiesDefeated: this.enemiesDefeated,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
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

  private tick = (): void => {
    if (this.disposed) return;
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    this.stepPhysics(dt, elapsed);
    this.updateVisuals(dt, elapsed);
    this.pushHud();

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearStageObjects();
    this.disposeRigGroup(this.ghostRig);
    this.ghostRig = null;
    this.particleGeo.dispose();
    this.sparkMat.dispose();
    this.boostMat.dispose();
    this.pinkMat.dispose();
    this.shieldMesh.geometry.dispose();
    (this.shieldMesh.material as THREE.Material).dispose();
    this.magnetMesh.geometry.dispose();
    (this.magnetMesh.material as THREE.Material).dispose();
    this.ghostBeacon.geometry.dispose();
    (this.ghostBeacon.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
