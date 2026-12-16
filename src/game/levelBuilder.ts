import * as THREE from 'three';
import { buildCharacterRig, buildEggmanRig } from './characters';
import {
  createCheckerTrackTexture,
  createDashPadTexture,
  createGrassTopTexture,
} from './textures';
import { LEVEL_LIST, type EraTheme, type PowerUpType } from './types';

export interface PlatformCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  bottomY: number;
  slopeZ?: number;
  centerZ?: number;
  baseTopY?: number;
  moveAmpX?: number;
  moveSpeed?: number;
  movePhase?: number;
  basePos?: THREE.Vector3;
  mesh?: THREE.Object3D;
}

export interface RingEntity {
  pos: THREE.Vector3;
  mesh: THREE.Mesh;
  collected: boolean;
  dynamic?: boolean;
  vel?: THREE.Vector3;
  life?: number;
}

export interface DreamOrbEntity {
  pos: THREE.Vector3;
  group: THREE.Group;
  collected: boolean;
}

export interface PinkOrbEntity {
  pos: THREE.Vector3;
  group: THREE.Group;
  collected: boolean;
}

export interface SpringEntity {
  pos: THREE.Vector3;
  impulseY: number;
  impulseForward: number;
  dir: THREE.Vector3;
  mesh: THREE.Group;
  bounceTimer: number;
}

export interface DashPadEntity {
  pos: THREE.Vector3;
  halfW: number;
  halfD: number;
  dir: THREE.Vector3;
  boostSpeed: number;
}

export interface DashRingEntity {
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  speed: number;
  mesh: THREE.Group;
}

export interface BadnikEntity {
  id: string;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  patrolAmp: number;
  patrolAxis: 'x' | 'z' | 'hover';
  patrolSpeed: number;
  phase: number;
  alive: boolean;
  isBoss?: boolean;
  isHazardBomb?: boolean;
  hp?: number;
  maxHp?: number;
  group: THREE.Group;
  respawnTimer: number;
}

export interface GrindRailData {
  curve: THREE.CatmullRomCurve3;
  length: number;
  samples: THREE.Vector3[];
  tangents: THREE.Vector3[];
}

export interface ItemBoxEntity {
  id: string;
  kind: PowerUpType;
  pos: THREE.Vector3;
  group: THREE.Group;
  collected: boolean;
  dynamic?: boolean;
}

export interface BuiltLevel {
  group: THREE.Group;
  platforms: PlatformCollider[];
  rings: RingEntity[];
  dreamOrbs: DreamOrbEntity[];
  pinkOrb: PinkOrbEntity;
  itemBoxes: ItemBoxEntity[];
  springs: SpringEntity[];
  dashPads: DashPadEntity[];
  dashRings: DashRingEntity[];
  badniks: BadnikEntity[];
  rails: GrindRailData[];
  goalPos: THREE.Vector3;
  goalRingMesh: THREE.Mesh;
  portalShieldMesh: THREE.Mesh;
  bigRingPos: THREE.Vector3;
  bigRingMesh: THREE.Group;
  emeraldMesh: THREE.Group | null;
  emeraldPos: THREE.Vector3 | null;
  oceanMesh: THREE.Mesh | null;
  animatedProps: Array<{ obj: THREE.Object3D; speedY: number; speedZ?: number }>;
  disposables: Array<{ dispose: () => void }>;
}

const ITEM_BOX_COLORS: Record<PowerUpType, number> = {
  'super-rings': 0xfacc15,
  shield: 0x38bdf8,
  magnet: 0xa855f7,
  'speed-shoes': 0xef4444,
  invincible: 0xf472b6,
};

export function createItemBoxMesh(kind: PowerUpType): THREE.Group {
  const boxGroup = new THREE.Group();
  const color = ITEM_BOX_COLORS[kind];

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.88, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 })
  );
  base.position.y = 0.15;
  boxGroup.add(base);

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 1.45, 1.45),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.75,
    })
  );
  shell.position.y = 1.05;
  shell.castShadow = true;
  boxGroup.add(shell);

  const screenMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.2,
  });
  const screenFront = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 1.5), screenMat);
  screenFront.position.y = 1.05;
  boxGroup.add(screenFront);

  const screenSide = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.12, 1.12), screenMat);
  screenSide.position.y = 1.05;
  boxGroup.add(screenSide);

  const topCrown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshBasicMaterial({ color })
  );
  topCrown.position.y = 2.15;
  boxGroup.add(topCrown);

  return boxGroup;
}

export function getPlatformHeightAt(p: PlatformCollider, x: number, z: number): number | null {
  if (x < p.minX - 0.4 || x > p.maxX + 0.4 || z < p.minZ - 0.4 || z > p.maxZ + 0.4) {
    return null;
  }
  if (p.slopeZ !== undefined && p.centerZ !== undefined && p.baseTopY !== undefined) {
    return p.baseTopY + p.slopeZ * (z - p.centerZ);
  }
  return p.topY;
}

export function buildLevel(levelNumber: number, maxAnisotropy: number): BuiltLevel {
  const spec = LEVEL_LIST[Math.max(0, Math.min(19, levelNumber - 1))];
  const era: EraTheme = spec.era;
  const seed = levelNumber;

  const group = new THREE.Group();
  const platforms: PlatformCollider[] = [];
  const rings: RingEntity[] = [];
  const dreamOrbs: DreamOrbEntity[] = [];
  const itemBoxes: ItemBoxEntity[] = [];
  const springs: SpringEntity[] = [];
  const dashPads: DashPadEntity[] = [];
  const dashRings: DashRingEntity[] = [];
  const badniks: BadnikEntity[] = [];
  const rails: GrindRailData[] = [];
  const animatedProps: Array<{ obj: THREE.Object3D; speedY: number; speedZ?: number }> = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const trackTex = createCheckerTrackTexture(era, maxAnisotropy);
  const topTex = createGrassTopTexture(era, maxAnisotropy);
  const dashTex = createDashPadTexture(maxAnisotropy);
  disposables.push(trackTex, topTex, dashTex);

  const cliffColor =
    era === 'movie-aftermath'
      ? 0x8b5a2b
      : era === 'frontiers-starfall'
      ? 0x1e293b
      : era === 'shadow-ark'
      ? 0x18181b
      : 0x1e1b4b;
  const cliffMat = new THREE.MeshStandardMaterial({
    color: cliffColor,
    roughness: 0.82,
    metalness: era === 'shadow-ark' || era === 'chronos-2026' ? 0.35 : 0.08,
  });
  const trimColor =
    era === 'movie-aftermath'
      ? 0x34d399
      : era === 'frontiers-starfall'
      ? 0x38bdf8
      : era === 'shadow-ark'
      ? 0xef4444
      : 0xf59e0b;
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.3,
    metalness: 0.45,
    emissive: trimColor,
    emissiveIntensity: 0.28,
  });

  const ringGeo = new THREE.TorusGeometry(0.55, 0.14, 10, 22);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.92,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
  });

  const orbCoreGeo = new THREE.OctahedronGeometry(0.95, 1);
  const orbCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.15,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    clearcoat: 1,
  });
  const orbHaloGeo = new THREE.TorusGeometry(1.35, 0.07, 8, 28);
  const orbHaloMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

  const pinkOrbGeo = new THREE.OctahedronGeometry(1.05, 1);
  const pinkOrbMat = new THREE.MeshPhysicalMaterial({
    color: 0xf472b6,
    roughness: 0.08,
    metalness: 0.2,
    emissive: 0xec4899,
    emissiveIntensity: 0.9,
    clearcoat: 1,
  });
  const pinkHaloMat = new THREE.MeshBasicMaterial({ color: 0xfbcfe8 });

  const springBaseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.7 });
  const springTopMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.25,
    metalness: 0.25,
    emissive: 0xdc2626,
    emissiveIntensity: 0.2,
  });
  const dashMat = new THREE.MeshBasicMaterial({ map: dashTex });
  const railMat = new THREE.MeshStandardMaterial({
    color: era === 'shadow-ark' ? 0xf43f5e : era === 'chronos-2026' ? 0xfbbf24 : 0x38bdf8,
    roughness: 0.2,
    metalness: 0.85,
    emissive: era === 'shadow-ark' ? 0xdc2626 : era === 'chronos-2026' ? 0xd97706 : 0x0284c7,
    emissiveIntensity: 0.45,
  });

  disposables.push(
    cliffMat,
    trimMat,
    ringGeo,
    ringMat,
    orbCoreGeo,
    orbCoreMat,
    orbHaloGeo,
    orbHaloMat,
    pinkOrbGeo,
    pinkOrbMat,
    pinkHaloMat,
    springBaseMat,
    springTopMat,
    dashMat,
    railMat
  );

  const addPlatform = (
    id: string,
    cx: number,
    topY: number,
    cz: number,
    w: number,
    d: number,
    thickness = 3.2,
    opts?: {
      useGrass?: boolean;
      slopeZ?: number;
      moveAmpX?: number;
      moveSpeed?: number;
      movePhase?: number;
    }
  ) => {
    const platGroup = new THREE.Group();
    platGroup.position.set(cx, topY, cz);
    const slopeZ = opts?.slopeZ ?? 0;
    if (slopeZ !== 0) platGroup.rotation.x = Math.atan(slopeZ);

    const deckTex = (opts?.useGrass ? topTex : trackTex).clone();
    deckTex.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(d / 8)));
    deckTex.needsUpdate = true;
    disposables.push(deckTex);

    const deckMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      roughness: 0.58,
      metalness: era === 'shadow-ark' || era === 'chronos-2026' ? 0.32 : 0.08,
    });
    disposables.push(deckMat);

    const deckGeo = new THREE.BoxGeometry(w, 0.5, d);
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = -0.25;
    deck.receiveShadow = true;
    deck.castShadow = true;
    platGroup.add(deck);

    const underGeo = new THREE.BoxGeometry(w * 0.92, thickness, d * 0.92);
    const under = new THREE.Mesh(underGeo, cliffMat);
    under.position.y = -0.5 - thickness / 2;
    under.receiveShadow = true;
    under.castShadow = true;
    platGroup.add(under);

    const trimGeo = new THREE.BoxGeometry(w + 0.16, 0.24, d + 0.16);
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.42;
    platGroup.add(trim);

    disposables.push(deckGeo, underGeo, trimGeo);
    group.add(platGroup);

    platforms.push({
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      topY,
      bottomY: topY - thickness - 0.5,
      slopeZ: slopeZ !== 0 ? slopeZ : undefined,
      centerZ: slopeZ !== 0 ? cz : undefined,
      baseTopY: slopeZ !== 0 ? topY : undefined,
      moveAmpX: opts?.moveAmpX,
      moveSpeed: opts?.moveSpeed,
      movePhase: opts?.movePhase,
      basePos: new THREE.Vector3(cx, topY, cz),
      mesh: platGroup,
    });
  };

  const addRing = (x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    group.add(mesh);
    rings.push({ pos: new THREE.Vector3(x, y, z), mesh, collected: false });
  };

  const addRingLine = (start: THREE.Vector3, end: THREE.Vector3, count: number, arcHeight = 0) => {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = THREE.MathUtils.lerp(start.x, end.x, t);
      const z = THREE.MathUtils.lerp(start.z, end.z, t);
      const y = THREE.MathUtils.lerp(start.y, end.y, t) + Math.sin(t * Math.PI) * arcHeight;
      addRing(x, y, z);
    }
  };

  const addDreamOrb = (x: number, y: number, z: number) => {
    const orbGroup = new THREE.Group();
    orbGroup.position.set(x, y, z);
    const core = new THREE.Mesh(orbCoreGeo, orbCoreMat);
    const halo = new THREE.Mesh(orbHaloGeo, orbHaloMat);
    halo.rotation.x = Math.PI / 3;
    const halo2 = new THREE.Mesh(orbHaloGeo, orbHaloMat);
    halo2.rotation.y = Math.PI / 3;
    orbGroup.add(core, halo, halo2);
    group.add(orbGroup);
    dreamOrbs.push({ pos: new THREE.Vector3(x, y, z), group: orbGroup, collected: false });
  };

  const createPinkOrb = (x: number, y: number, z: number): PinkOrbEntity => {
    const orbGroup = new THREE.Group();
    orbGroup.position.set(x, y, z);
    const core = new THREE.Mesh(pinkOrbGeo, pinkOrbMat);
    const halo1 = new THREE.Mesh(orbHaloGeo, pinkHaloMat);
    halo1.rotation.x = Math.PI / 4;
    const halo2 = new THREE.Mesh(orbHaloGeo, pinkHaloMat);
    halo2.rotation.z = Math.PI / 4;
    orbGroup.add(core, halo1, halo2);
    group.add(orbGroup);
    return { pos: new THREE.Vector3(x, y, z), group: orbGroup, collected: false };
  };

  const addSpring = (x: number, y: number, z: number, impulseY = 28, impulseForward = 21, dirZ = -1) => {
    const springGroup = new THREE.Group();
    springGroup.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.25, 16), springBaseMat);
    base.position.y = 0.125;
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12), cliffMat);
    coil.position.y = 0.35;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.05, 0.24, 18), springTopMat);
    pad.position.y = 0.56;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), springBaseMat);
    star.position.y = 0.68;
    star.scale.y = 0.3;
    springGroup.add(base, coil, pad, star);
    group.add(springGroup);
    springs.push({
      pos: new THREE.Vector3(x, y, z),
      impulseY,
      impulseForward,
      dir: new THREE.Vector3(0, 0, dirZ).normalize(),
      mesh: springGroup,
      bounceTimer: 0,
    });
  };

  const addDashPad = (x: number, y: number, z: number, w = 4.2, d = 6.5, dirX = 0, dirZ = -1, boostSpeed = 58) => {
    const padGeo = new THREE.PlaneGeometry(w, d);
    const pad = new THREE.Mesh(padGeo, dashMat);
    pad.rotation.x = -Math.PI / 2;
    const dir = new THREE.Vector3(dirX, 0, dirZ).normalize();
    pad.rotation.z = Math.atan2(-dir.x, -dir.z);
    pad.position.set(x, y + 0.04, z);
    group.add(pad);
    disposables.push(padGeo);

    dashPads.push({
      pos: new THREE.Vector3(x, y, z),
      halfW: w / 2 + 0.45,
      halfD: d / 2 + 0.45,
      dir,
      boostSpeed,
    });
  };

  const addDashRing = (x: number, y: number, z: number, dirX = 0, dirY = 0.16, dirZ = -1, speed = 58) => {
    const ringGroup = new THREE.Group();
    ringGroup.position.set(x, y, z);
    const dir = new THREE.Vector3(dirX, dirY, dirZ).normalize();
    ringGroup.lookAt(x + dir.x, y + dir.y, z + dir.z);

    const outer = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.24, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.2,
        metalness: 0.85,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.5,
      })
    );
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.12, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    ringGroup.add(outer, inner);
    group.add(ringGroup);

    dashRings.push({ pos: new THREE.Vector3(x, y, z), dir, speed, mesh: ringGroup });
  };

  const addBadnik = (
    id: string,
    x: number,
    y: number,
    z: number,
    patrolAxis: 'x' | 'z' | 'hover' = 'x',
    patrolAmp = 3.5,
    patrolSpeed = 2.0
  ) => {
    const bot = new THREE.Group();
    bot.position.set(x, y, z);

    const hull = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 16, 14),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.28, metalness: 0.6 })
    );
    hull.position.y = 0.9;
    hull.castShadow = true;
    bot.add(hull);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.34, 0.45),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.15,
        metalness: 0.8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
      })
    );
    visor.position.set(0, 1.0, 0.62);
    bot.add(visor);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.1, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 })
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.9;
    bot.add(band);

    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.18, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.75 })
      );
      wing.position.set(s * 0.95, 0.95, 0);
      bot.add(wing);
    }

    group.add(bot);
    badniks.push({
      id,
      homePos: new THREE.Vector3(x, y, z),
      pos: new THREE.Vector3(x, y, z),
      patrolAmp,
      patrolAxis,
      patrolSpeed,
      phase: Math.random() * Math.PI * 2,
      alive: true,
      group: bot,
      respawnTimer: 0,
    });
  };

  const addGrindRail = (points: THREE.Vector3[]) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.24, 10, false);
    const tube = new THREE.Mesh(tubeGeo, railMat);
    tube.castShadow = true;
    group.add(tube);
    disposables.push(tubeGeo);

    for (let i = 0; i <= 4; i++) {
      const pt = curve.getPoint(i / 4);
      const pylonGeo = new THREE.CylinderGeometry(0.14, 0.22, 14, 8);
      const pylon = new THREE.Mesh(pylonGeo, cliffMat);
      pylon.position.set(pt.x, pt.y - 7.1, pt.z);
      group.add(pylon);
      disposables.push(pylonGeo);
    }

    const steps = 120;
    const samples: THREE.Vector3[] = [];
    const tangents: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      samples.push(curve.getPointAt(t));
      tangents.push(curve.getTangentAt(t).normalize());
    }
    rails.push({ curve, length: curve.getLength(), samples, tangents });

    for (let i = 1; i <= 9; i++) {
      const p = curve.getPointAt(i / 10);
      addRing(p.x, p.y + 1.15, p.z);
    }
  };

  const addScenicArch = (x: number, y: number, z: number, radius = 14) => {
    const archMat = new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.55 });
    const archGeo = new THREE.TorusGeometry(radius, 1.35, 12, 32, Math.PI);
    const arch = new THREE.Mesh(archGeo, archMat);
    arch.position.set(x, y, z);
    arch.castShadow = true;
    group.add(arch);
    disposables.push(archMat, archGeo);
  };

  const addItemBox = (id: string, kind: PowerUpType, x: number, y: number, z: number) => {
    const boxGroup = createItemBoxMesh(kind);
    boxGroup.position.set(x, y, z);
    group.add(boxGroup);
    itemBoxes.push({
      id,
      kind,
      pos: new THREE.Vector3(x, y, z),
      group: boxGroup,
      collected: false,
    });
  };

  // ===================================================================
  // COURSE ARCHITECTURE
  // ===================================================================
  const sway = (seed % 2 === 0 ? 1 : -1) * (4 + (seed % 4) * 2.5);
  const elevStep = (seed % 3) * 1.4;
  const useGrassStart = era === 'movie-aftermath' || era === 'frontiers-starfall';
  const powerTypes: PowerUpType[] = ['super-rings', 'shield', 'magnet', 'speed-shoes', 'invincible'];
  const pickPower = (offset: number): PowerUpType =>
    powerTypes[(seed + offset) % powerTypes.length];

  addPlatform(`l${seed}-start`, 0, 0, -10, 22, 46, 4, { useGrass: useGrassStart });
  addRingLine(new THREE.Vector3(0, 1.1, -2), new THREE.Vector3(0, 1.1, -24), 7);
  addItemBox(`box1-${seed}`, pickPower(0), -6.5, 0, -14);
  addDashPad(0, 0, -27, 4.6, 6.5, 0, -1, 56 + (seed % 5) * 2);

  const s2X = sway * 0.45;
  addPlatform(`l${seed}-ramp`, s2X, 2 + elevStep, -50, 16, 28, 3.5, { slopeZ: -0.18 });
  addRingLine(
    new THREE.Vector3(s2X, 5.2 + elevStep, -62),
    new THREE.Vector3(s2X, 6.2 + elevStep, -78),
    5,
    3.5
  );

  const s3X = sway;
  const s3Y = 4 + elevStep;
  addPlatform(`l${seed}-mid`, s3X, s3Y, -102, 28, 52, 4.2, { useGrass: useGrassStart });
  addBadnik(`b1-${seed}`, s3X - 5, s3Y, -94, 'x', 4.5, 2 + seed * 0.08);
  addBadnik(`b2-${seed}`, s3X + 5, s3Y, -110, 'x', 4.5, 2 + seed * 0.08);
  addDreamOrb(s3X, s3Y + 2.2, -102); // Orb 1
  addItemBox(`box2-${seed}`, pickPower(1), s3X + 8.5, s3Y, -92);
  addSpring(s3X - 8, s3Y, -116, 26, 22);
  addDashPad(s3X + 7, s3Y, -120, 4.2, 6, 0, -1, 56);

  const railSide = seed % 2 === 0 ? 1 : -1;
  addGrindRail([
    new THREE.Vector3(s3X - 8 * railSide, s3Y + 8, -130),
    new THREE.Vector3(s3X - 11 * railSide, s3Y + 10.5, -158),
    new THREE.Vector3(s3X * 0.4, s3Y + 9, -186),
    new THREE.Vector3(0, s3Y + 7.5, -210),
  ]);
  addDreamOrb(s3X - 11 * railSide, s3Y + 12.2, -158); // Orb 2

  addPlatform(`l${seed}-bridge`, s3X + 7 * railSide, s3Y, -170, 15, 78, 3.5, {
    moveAmpX: seed >= 6 ? 4 : 0,
    moveSpeed: 1.25,
    movePhase: seed * 0.5,
  });
  addRingLine(
    new THREE.Vector3(s3X + 7 * railSide, s3Y + 1.1, -142),
    new THREE.Vector3(s3X + 7 * railSide, s3Y + 1.1, -198),
    8
  );
  addDreamOrb(s3X + 7 * railSide, s3Y + 2.2, -170); // Orb 3

  addPlatform(`l${seed}-chain-pad`, 0, s3Y + 1, -222, 24, 32, 4, { useGrass: useGrassStart });
  addItemBox(`box3-${seed}`, pickPower(2), -7, s3Y + 1, -218);
  addSpring(0, s3Y + 1, -233, 25, 21);
  addDashRing(0, s3Y + 9.2, -250, 0, 0.14, -1, 56);
  addBadnik(`chain1-${seed}`, 0, s3Y + 9.5, -264, 'hover', 0.8);
  addBadnik(`chain2-${seed}`, 0, s3Y + 10.5, -278, 'hover', 0.8);
  addBadnik(`chain3-${seed}`, 0, s3Y + 10.0, -292, 'hover', 0.8);
  addDreamOrb(0, s3Y + 13.5, -278); // Orb 4

  addPlatform(`l${seed}-side-catwalk`, -14 * railSide, s3Y + 2, -272, 10, 78, 3);
  addRingLine(
    new THREE.Vector3(-14 * railSide, s3Y + 3.1, -242),
    new THREE.Vector3(-14 * railSide, s3Y + 3.1, -300),
    6
  );
  addItemBox(`box4-${seed}`, pickPower(3), -14 * railSide, s3Y + 2, -272);

  // Final Arena / Portal & Giant Big Ring Platform!
  const finalY = s3Y + 2;
  const isBoss = spec.isBossLevel;
  const arenaW = isBoss ? 44 : 34;
  const arenaD = isBoss ? 82 : 74;
  addPlatform(`l${seed}-goal`, 0, finalY, -342, arenaW, arenaD, 5, { useGrass: useGrassStart });
  addDreamOrb(0, finalY + 2.5, -314); // Orb 5
  addItemBox(`box5-${seed}`, isBoss ? 'shield' : pickPower(4), isBoss ? -12 : 9, finalY, -318);
  if (isBoss) {
    addItemBox(`box6-${seed}`, 'super-rings', 12, finalY, -318);
  }

  // Escalating Boss Battle Level Bosses (Levels 5, 10, 15, 20)
  if (spec.bossKind === 'cinos') {
    const bossSpeed = levelNumber >= 15 ? 4.2 : 2.9;
    const rivalRig = buildCharacterRig('metal-cinos');
    rivalRig.root.scale.setScalar(levelNumber >= 15 ? 1.55 : 1.38);
    group.add(rivalRig.root);
    badniks.push({
      id: `boss-cinos-${seed}`,
      homePos: new THREE.Vector3(0, finalY, -334),
      pos: new THREE.Vector3(0, finalY, -334),
      patrolAmp: 12,
      patrolAxis: 'x',
      patrolSpeed: bossSpeed,
      phase: 0,
      alive: true,
      isBoss: true,
      hp: spec.bossHp,
      maxHp: spec.bossHp,
      group: rivalRig.root,
      respawnTimer: 0,
    });
  } else if (spec.bossKind === 'eggman') {
    const eggRig = buildEggmanRig();
    eggRig.scale.setScalar(1.2);
    group.add(eggRig);
    badniks.push({
      id: `boss-eggman-${seed}`,
      homePos: new THREE.Vector3(0, finalY + 1.2, -334),
      pos: new THREE.Vector3(0, finalY + 1.2, -334),
      patrolAmp: 13,
      patrolAxis: 'x',
      patrolSpeed: 3.3,
      phase: 0,
      alive: true,
      isBoss: true,
      hp: spec.bossHp,
      maxHp: spec.bossHp,
      group: eggRig,
      respawnTimer: 0,
    });
  } else if (spec.bossKind === 'dual-final') {
    // Level 20 Final Boss: CinoS (3 HP) + Dr. Eggman (3 HP) TOGETHER!
    const cinosRig = buildCharacterRig('metal-cinos');
    cinosRig.root.scale.setScalar(1.55);
    group.add(cinosRig.root);
    badniks.push({
      id: 'boss-final-cinos',
      homePos: new THREE.Vector3(-7, finalY, -330),
      pos: new THREE.Vector3(-7, finalY, -330),
      patrolAmp: 11,
      patrolAxis: 'x',
      patrolSpeed: 4.5,
      phase: 0,
      alive: true,
      isBoss: true,
      hp: 3,
      maxHp: 3,
      group: cinosRig.root,
      respawnTimer: 0,
    });

    const eggRig = buildEggmanRig();
    eggRig.scale.setScalar(1.25);
    group.add(eggRig);
    badniks.push({
      id: 'boss-final-eggman',
      homePos: new THREE.Vector3(7, finalY + 1.5, -340),
      pos: new THREE.Vector3(7, finalY + 1.5, -340),
      patrolAmp: 12,
      patrolAxis: 'x',
      patrolSpeed: 3.8,
      phase: Math.PI,
      alive: true,
      isBoss: true,
      hp: 3,
      maxHp: 3,
      group: eggRig,
      respawnTimer: 0,
    });
  } else {
    addBadnik(`guard1-${seed}`, -6, finalY, -334, 'x', 4);
    addBadnik(`guard2-${seed}`, 6, finalY, -334, 'x', 4);
  }

  const goalPos = new THREE.Vector3(0, finalY, -356);
  const bigRingPos = new THREE.Vector3(0, finalY + 4.4, -369);

  // ===================================================================
  // SECRET PINK ORB (Orb #6 — 5 blue + 1 pink = 6 Orbs!)
  // ===================================================================
  const secretSide = seed % 2 === 0 ? -1 : 1;
  let pinkOrb: PinkOrbEntity;
  if (seed % 4 === 1) {
    const sx = s3X + secretSide * 22;
    const sz = -104;
    addPlatform(`l${seed}-secret`, sx, s3Y + 2.5, sz, 9, 9, 3);
    addSpring(s3X + secretSide * 11, s3Y, -104, 18, 12);
    pinkOrb = createPinkOrb(sx, s3Y + 4.8, sz);
  } else if (seed % 4 === 2) {
    const sx = s2X + secretSide * 15;
    const sz = -52;
    addPlatform(`l${seed}-secret`, sx, 7 + elevStep, sz, 9, 10, 3);
    pinkOrb = createPinkOrb(sx, 9.2 + elevStep, sz);
  } else if (seed % 4 === 3) {
    const sx = 15 * railSide;
    const sz = -272;
    addPlatform(`l${seed}-secret`, sx, s3Y + 5.5, sz, 9, 10, 3);
    pinkOrb = createPinkOrb(sx, s3Y + 7.8, sz);
  } else {
    pinkOrb = createPinkOrb(0, finalY + 2.4, -362);
  }

  addScenicArch(s3X, s3Y, -90, 16);
  addScenicArch(0, finalY, -318, 17);

  if (era === 'movie-aftermath') {
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const pz = -20 - i * 28;
      const px = side * (26 + (i % 3) * 8);
      const islandGeo = new THREE.CylinderGeometry(5, 2, 10, 8);
      const island = new THREE.Mesh(islandGeo, cliffMat);
      island.position.set(px, -3, pz);
      group.add(island);
      const crownGeo = new THREE.ConeGeometry(4.2, 2.5, 7);
      const crown = new THREE.Mesh(crownGeo, trimMat);
      crown.position.set(px, 3.2, pz);
      group.add(crown);
      disposables.push(islandGeo, crownGeo);
    }
  } else if (era === 'frontiers-starfall' || era === 'chronos-2026') {
    const pillarMat = new THREE.MeshPhysicalMaterial({
      color: era === 'frontiers-starfall' ? 0x10b981 : 0xf59e0b,
      roughness: 0.2,
      metalness: 0.65,
      emissive: era === 'frontiers-starfall' ? 0x059669 : 0xd97706,
      emissiveIntensity: 0.35,
    });
    disposables.push(pillarMat);
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cGeo = new THREE.OctahedronGeometry(3.8 + (i % 3) * 1.4, 0);
      const c = new THREE.Mesh(cGeo, pillarMat);
      c.scale.set(0.65, 2.4, 0.65);
      c.position.set(side * (26 + (i % 3) * 6), 5 + (i % 3) * 4, -25 - i * 28);
      group.add(c);
      animatedProps.push({ obj: c, speedY: 0.45 * side });
      disposables.push(cGeo);
    }
  } else {
    const arkMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.85 });
    disposables.push(arkMat);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const gearGeo = new THREE.TorusGeometry(9 + (i % 3) * 3, 1.3, 8, 16);
      const gear = new THREE.Mesh(gearGeo, arkMat);
      gear.position.set(side * 28, 7 + (i % 2) * 7, -40 - i * 40);
      gear.rotation.y = Math.PI / 2;
      group.add(gear);
      animatedProps.push({ obj: gear, speedY: 0, speedZ: side * 0.45 });
      disposables.push(gearGeo);
    }
  }

  // ===================================================================
  // GOAL PORTAL + SEALED / UNLOCKABLE GIANT BIG RING BEHIND IT!
  // ===================================================================
  const goalGroup = new THREE.Group();
  goalGroup.position.copy(goalPos);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.65 });
  const portalGlowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const portalShieldMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const goalRingMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.15,
    metalness: 0.95,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
  });
  disposables.push(pillarMat, portalGlowMat, portalShieldMat, goalRingMat);

  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.85, 9, 12), pillarMat);
    pillar.position.set(s * 5.2, 4.5, 0);
    pillar.castShadow = true;
    goalGroup.add(pillar);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.9, 1.4), pillarMat);
  topBeam.position.set(0, 9.2, 0);
  goalGroup.add(topBeam);

  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 8.6), portalGlowMat);
  portalPlane.position.set(0, 4.4, 0);
  goalGroup.add(portalPlane);

  // Barrier covering the Giant Big Ring behind the portal until 9 Rings or 6 Orbs!
  const portalShieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 8.8), portalShieldMat);
  portalShieldMesh.position.set(0, 4.4, -3.5);
  goalGroup.add(portalShieldMesh);

  const goalRingMesh = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 12, 32), goalRingMat);
  goalRingMesh.position.set(0, 4.6, 0);
  goalGroup.add(goalRingMesh);
  group.add(goalGroup);

  // Giant Special Stage Big Ring behind the Goal Portal!
  const bigRingMesh = new THREE.Group();
  bigRingMesh.position.copy(bigRingPos);
  const giantTorus = new THREE.Mesh(
    new THREE.TorusGeometry(4.0, 0.65, 14, 36),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.12,
      metalness: 0.95,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
    })
  );
  const giantCore = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 28),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  bigRingMesh.add(giantTorus, giantCore);
  group.add(bigRingMesh);

  // Horizon Ocean / Cloud Sea
  const seaGeo = new THREE.PlaneGeometry(1600, 1600, 32, 32);
  const seaColor =
    era === 'movie-aftermath'
      ? 0x0284c7
      : era === 'frontiers-starfall'
      ? 0x0f766e
      : era === 'shadow-ark'
      ? 0x18181b
      : 0x1e1b4b;
  const seaMat = new THREE.MeshStandardMaterial({
    color: seaColor,
    roughness: era === 'movie-aftermath' ? 0.18 : 0.65,
    metalness: era === 'movie-aftermath' ? 0.65 : 0.25,
    emissive: seaColor,
    emissiveIntensity: 0.2,
  });
  const oceanMesh = new THREE.Mesh(seaGeo, seaMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(0, -14, -180);
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);
  disposables.push(seaGeo, seaMat);

  return {
    group,
    platforms,
    rings,
    dreamOrbs,
    pinkOrb,
    itemBoxes,
    springs,
    dashPads,
    dashRings,
    badniks,
    rails,
    goalPos,
    goalRingMesh,
    portalShieldMesh,
    bigRingPos,
    bigRingMesh,
    emeraldMesh: null,
    emeraldPos: null,
    oceanMesh,
    animatedProps,
    disposables,
  };
}

export function buildSpecialStage(levelNumber: number, maxAnisotropy: number): BuiltLevel {
  const group = new THREE.Group();
  const platforms: PlatformCollider[] = [];
  const rings: RingEntity[] = [];
  const dreamOrbs: DreamOrbEntity[] = [];
  const itemBoxes: ItemBoxEntity[] = [];
  const springs: SpringEntity[] = [];
  const dashPads: DashPadEntity[] = [];
  const dashRings: DashRingEntity[] = [];
  const badniks: BadnikEntity[] = [];
  const rails: GrindRailData[] = [];
  const animatedProps: Array<{ obj: THREE.Object3D; speedY: number }> = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const trackTex = createCheckerTrackTexture('chronos-2026', maxAnisotropy);
  const dashTex = createDashPadTexture(maxAnisotropy);
  disposables.push(trackTex, dashTex);

  const trackMat = new THREE.MeshStandardMaterial({
    map: trackTex,
    roughness: 0.4,
    metalness: 0.35,
  });
  const neonTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const ringGeo = new THREE.TorusGeometry(0.55, 0.14, 10, 22);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.92,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.4,
  });
  const dashMat = new THREE.MeshBasicMaterial({ map: dashTex });
  disposables.push(trackMat, neonTrimMat, ringGeo, ringMat, dashMat);

  // Special Stage 250m High-Speed Bonus Skyway
  const deckTex = trackTex.clone();
  deckTex.repeat.set(3, 30);
  deckTex.needsUpdate = true;
  disposables.push(deckTex);

  const runwayGeo = new THREE.BoxGeometry(20, 0.6, 260);
  const runwayMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.45, metalness: 0.25 });
  const runway = new THREE.Mesh(runwayGeo, runwayMat);
  runway.position.set(0, -0.3, -120);
  runway.receiveShadow = true;
  group.add(runway);
  disposables.push(runwayGeo, runwayMat);

  // Side neon guide rails
  for (const s of [-1, 1]) {
    const railGeo = new THREE.BoxGeometry(0.45, 1.1, 260);
    const rail = new THREE.Mesh(railGeo, neonTrimMat);
    rail.position.set(s * 10, 0.55, -120);
    group.add(rail);
    disposables.push(railGeo);
  }

  platforms.push({
    id: 'special-runway',
    minX: -10,
    maxX: 10,
    minZ: -250,
    maxZ: 10,
    topY: 0,
    bottomY: -3,
  });

  // Dash Pads & Rings along the Special Stage
  for (let z = -22; z >= -210; z -= 38) {
    const xOff = ((Math.abs(z) + levelNumber * 7) % 12) - 6;
    const padGeo = new THREE.PlaneGeometry(4.2, 6.5);
    const pad = new THREE.Mesh(padGeo, dashMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(xOff, 0.04, z);
    group.add(pad);
    disposables.push(padGeo);

    dashPads.push({
      pos: new THREE.Vector3(xOff, 0, z),
      halfW: 2.5,
      halfD: 3.6,
      dir: new THREE.Vector3(0, 0, -1),
      boostSpeed: 64,
    });

    // Ring arc
    for (let r = 0; r < 5; r++) {
      const rx = THREE.MathUtils.clamp(xOff + Math.sin(r * 0.6) * 2.2, -8, 8);
      const rz = z - 8 - r * 3.5;
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.position.set(rx, 1.15, rz);
      group.add(mesh);
      rings.push({ pos: mesh.position.clone(), mesh, collected: false });
    }
  }

  // Spike-Bomb Hazards to dodge!
  const bombMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.25,
    metalness: 0.5,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
  });
  disposables.push(bombMat);
  for (let i = 0; i < 8 + Math.min(8, Math.floor(levelNumber / 2)); i++) {
    const bz = -30 - i * 22;
    const bx = (((i * 7 + levelNumber * 3) % 15) - 7.5);
    const bombGroup = new THREE.Group();
    bombGroup.position.set(bx, 0, bz);
    const sphere = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), bombMat);
    sphere.position.y = 1.0;
    bombGroup.add(sphere);
    group.add(bombGroup);
    badniks.push({
      id: `bomb-${i}`,
      homePos: new THREE.Vector3(bx, 0, bz),
      pos: new THREE.Vector3(bx, 0, bz),
      patrolAmp: 3.5,
      patrolAxis: 'x',
      patrolSpeed: 2.5 + levelNumber * 0.1,
      phase: i * 0.9,
      alive: true,
      isHazardBomb: true,
      group: bombGroup,
      respawnTimer: 0,
    });
  }

  // Chaos Emerald at the finish pedestal!
  const emeraldColors = [
    0x10b981, // Green
    0x38bdf8, // Cyan
    0xfacc15, // Yellow
    0xef4444, // Red
    0xc084fc, // Purple
    0x3b82f6, // Blue
    0xf8fafc, // White
  ];
  const emColor = emeraldColors[(levelNumber - 1) % emeraldColors.length];
  const emeraldPos = new THREE.Vector3(0, 2.2, -238);
  const emeraldMesh = new THREE.Group();
  emeraldMesh.position.copy(emeraldPos);

  const emGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.65, 0),
    new THREE.MeshPhysicalMaterial({
      color: emColor,
      roughness: 0.08,
      metalness: 0.2,
      emissive: emColor,
      emissiveIntensity: 0.75,
      clearcoat: 1,
    })
  );
  emGem.scale.set(1.1, 0.85, 1.1);
  const emHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.12, 8, 28),
    new THREE.MeshBasicMaterial({ color: emColor })
  );
  emeraldMesh.add(emGem, emHalo);
  group.add(emeraldMesh);

  const spBoxes: Array<{ kind: PowerUpType; x: number; z: number }> = [
    { kind: 'speed-shoes', x: -5, z: -48 },
    { kind: 'magnet', x: 5, z: -132 },
  ];
  spBoxes.forEach((sb, idx) => {
    const boxGroup = createItemBoxMesh(sb.kind);
    boxGroup.position.set(sb.x, 0, sb.z);
    group.add(boxGroup);
    itemBoxes.push({
      id: `sp-box-${idx}`,
      kind: sb.kind,
      pos: new THREE.Vector3(sb.x, 0, sb.z),
      group: boxGroup,
      collected: false,
    });
  });

  // Dummy PinkOrb & Goal structures to keep BuiltLevel interface unified
  const dummyPink = new THREE.Group();
  dummyPink.visible = false;
  const dummyShield = new THREE.Mesh();
  dummyShield.visible = false;
  const dummyBig = new THREE.Group();
  dummyBig.visible = false;
  const dummyGoalRing = new THREE.Mesh();
  dummyGoalRing.visible = false;

  return {
    group,
    platforms,
    rings,
    dreamOrbs,
    pinkOrb: { pos: new THREE.Vector3(0, -999, 0), group: dummyPink, collected: true },
    itemBoxes,
    springs,
    dashPads,
    dashRings,
    badniks,
    rails,
    goalPos: new THREE.Vector3(0, -999, 0),
    goalRingMesh: dummyGoalRing,
    portalShieldMesh: dummyShield,
    bigRingPos: new THREE.Vector3(0, -999, 0),
    bigRingMesh: dummyBig,
    emeraldMesh,
    emeraldPos,
    oceanMesh: null,
    animatedProps,
    disposables,
  };
}
