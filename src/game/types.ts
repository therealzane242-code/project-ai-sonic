export type CharacterId =
  | 'sonic'
  | 'tails'
  | 'knuckles'
  | 'amy'
  | 'shadow'
  | 'sonica'
  | 'metal-cinos'
  | 'super-sonic';

export type AbilityClass = 'Speed' | 'Flight' | 'Power' | 'Chaos' | 'Super';

export type EraTheme =
  | 'movie-aftermath'
  | 'frontiers-starfall'
  | 'shadow-ark'
  | 'chronos-2026';

export type GameState = 'playing' | 'cleared' | 'special-stage' | 'special-cleared' | 'special-failed' | 'cutscene';

export type RankGrade = 'S' | 'A' | 'B' | 'C';

export type CutsceneId =
  | 'intro'
  | 'metal-cinos'
  | 'shadow-knuckles'
  | 'eggman-finale'
  | 'sonica-secret';

export interface CharacterSpec {
  id: CharacterId;
  name: string;
  tagline: string;
  abilityClass: AbilityClass;
  specialty: string;
  primaryColor: string;
  accentColor: string;
  topSpeed: number;
  accel: number;
  jumpForce: number;
  airSkillLabel: string;
  requiresSuperUnlock?: boolean;
}

export interface LevelSpec {
  levelNumber: number; // 1..20
  name: string;
  era: EraTheme;
  eraLabel: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  accentHex: string;
  parTimeMs: number;
  totalOrbs: number; // 5 blue orbs (+ 1 secret pink orb = 6 orbs)
  isBossLevel: boolean;
  bossKind: 'none' | 'cinos' | 'eggman' | 'dual-final';
  bossTitle: string;
  bossHp: number;
  pinkOrbHint: string;
}

export interface LockOnReticle {
  visible: boolean;
  x: number;
  y: number;
  label: string;
}

export interface BossHudInfo {
  active: boolean;
  name: string;
  hp: number;
  maxHp: number;
  defeated: boolean;
}

export type PowerUpType = 'super-rings' | 'shield' | 'magnet' | 'speed-shoes' | 'invincible';

export interface ActivePowerUps {
  hasShield: boolean;
  magnetMs: number;
  speedShoesMs: number;
  invincibleMs: number;
}

export interface CheatFlags {
  debugMode: boolean;
  infiniteRings: boolean;
  moonGravity: boolean;
  hyperSpeed: boolean;
  godMode: boolean;
}

export interface DebugTelemetry {
  x: number;
  y: number;
  z: number;
  vy: number;
  grounded: boolean;
}

export type AchievementId =
  | 'first-rings'
  | 'combo-10'
  | 'combo-25'
  | 'power-box'
  | 'orb-hunter'
  | 'pink-orb-sonica'
  | 'boss-cinos'
  | 'boss-titan'
  | 'boss-overcharged'
  | 'big-ring'
  | 'super-unlock'
  | 'game-beaten';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  points: number;
  category: 'Action' | 'Collection' | 'Boss' | 'Mastery';
}

export const ACHIEVEMENT_LIST: AchievementDef[] = [
  {
    id: 'first-rings',
    title: 'Ring Runner',
    description: 'Hold 10 or more Rings in a single stage run',
    points: 25,
    category: 'Collection',
  },
  {
    id: 'power-box',
    title: 'Item Box Crusher',
    description: 'Smash 3 Power-Up Item Boxes across your runs',
    points: 30,
    category: 'Action',
  },
  {
    id: 'combo-10',
    title: 'Combo Surge',
    description: 'Reach a 10x Action Combo chain',
    points: 40,
    category: 'Action',
  },
  {
    id: 'combo-25',
    title: 'Hyper Chronos Chain',
    description: 'Reach a blazing 25x Action Combo chain',
    points: 75,
    category: 'Action',
  },
  {
    id: 'orb-hunter',
    title: 'Orb Collector',
    description: 'Collect all 5 Blue Orbs in any level',
    points: 50,
    category: 'Collection',
  },
  {
    id: 'pink-orb-sonica',
    title: 'Secret Pink Heart',
    description: 'Clear any level as Sonica after finding the Secret Pink Orb',
    points: 80,
    category: 'Collection',
  },
  {
    id: 'big-ring',
    title: 'Special Stage Traveler',
    description: 'Open the Giant Big Ring behind a portal and enter a Special Stage',
    points: 60,
    category: 'Mastery',
  },
  {
    id: 'boss-cinos',
    title: 'Reverse-Sonic Slayer',
    description: 'Defeat CinoS in the Level 5 Boss Battle Level',
    points: 75,
    category: 'Boss',
  },
  {
    id: 'boss-titan',
    title: 'Titan Egg-Cracker',
    description: 'Defeat Dr. Robotnik in the Level 10 Boss Battle Level',
    points: 90,
    category: 'Boss',
  },
  {
    id: 'boss-overcharged',
    title: 'Chaos Overcharge Breaker',
    description: 'Defeat Overcharged CinoS in the Level 15 Boss Battle Level',
    points: 110,
    category: 'Boss',
  },
  {
    id: 'super-unlock',
    title: 'Golden Awakening',
    description: 'Earn 5 Chaos Emeralds in Special Stages to unlock Super Sonic',
    points: 150,
    category: 'Mastery',
  },
  {
    id: 'game-beaten',
    title: '2026 Chronos Champion',
    description: 'Beat Level 20 Final Boss (CinoS & Eggman) to unlock Debug Mode & Cheats',
    points: 250,
    category: 'Boss',
  },
];

export type PlayMode = 'story' | 'time-attack' | 'ghost-replay';

export type SaveSlotId = 'slot1' | 'slot2' | 'slot3';

export type SaveMode = 'auto' | 'manual';

export interface GhostReplayData {
  id: string;
  levelNumber: number;
  characterId: CharacterId;
  runnerName: string;
  timeMs: number;
  score: number;
  rank: RankGrade;
  ghostPacked: number[]; // flat [tMs, x100, y100, z100, yaw100, flags, ...]
  source: 'local-pb' | 'cloud-pb' | 'global';
  updatedAtMs: number;
}

export interface LeaderboardEntryRecord {
  entryId: string;
  ownerId: string;
  displayName: string;
  levelNumber: number;
  characterId: CharacterId;
  timeMs: number;
  score: number;
  rank: RankGrade;
  ghostPacked: number[];
  updatedAtMs: number;
}

export interface HudSnapshot {
  state: GameState;
  playMode: PlayMode;
  rings: number;
  dreamOrbs: number;
  totalOrbs: number;
  pinkOrbFound: boolean;
  bigRingUnlocked: boolean;
  enteredBigRing: boolean;
  speedKmh: number;
  elapsedMs: number;
  specialTimeLeftMs: number;
  score: number;
  combo: number;
  comboLabel: string;
  comboTimeRatio: number;
  maxComboInRun: number;
  boxesBrokenInRun: number;
  lastPowerUpLabel: string;
  powerUps: ActivePowerUps;
  debug: DebugTelemetry;
  ghostActive: boolean;
  ghostRunnerName: string;
  ghostTargetTimeMs: number;
  ghostDeltaMs: number | null;
  replayPaused: boolean;
  replaySpeed: number;
  replayProgressRatio: number;
  replayCurrentMs: number;
  replayDurationMs: number;
  stamina: number;
  isBoosting: boolean;
  isGrinding: boolean;
  isAirSkillActive: boolean;
  isSuperActive: boolean;
  boss: BossHudInfo;
  lockOn: LockOnReticle;
  rank: RankGrade;
  enemiesDefeated: number;
}

export interface LevelBestRecord {
  bestTimeMs: number;
  bestRank: RankGrade;
  bestScore: number;
  pinkOrbFound: boolean;
  emeraldEarned: boolean;
  cleared: boolean;
}

export interface SaveProgress {
  slotId: SaveSlotId;
  slotName: string;
  saveMode: SaveMode;
  lastLevel: number;
  lastChar: CharacterId;
  updatedAtMs: number;
  unlockedLevel: number; // Starts at 1, increments as you beat levels
  unlockedCutscenes: CutsceneId[];
  unlockedAchievements: AchievementId[];
  gameBeaten: boolean;
  totalBoxesBroken: number;
  bestCombo: number;
  records: Record<string, LevelBestRecord>;
  timeAttackGhosts: Record<string, GhostReplayData>;
}

export interface CutsceneBeat {
  speaker: string;
  speakerColor: string;
  text: string;
  cameraFocus: 'hero' | 'eggman' | 'metal-cinos' | 'sonica' | 'wide';
  mood: 'epic' | 'menacing' | 'annoyed' | 'sweet';
}

export interface CutsceneScript {
  id: CutsceneId;
  title: string;
  subtitle: string;
  unlockHint: string;
  beats: CutsceneBeat[];
}

export const CHARACTER_ROSTER: CharacterSpec[] = [
  {
    id: 'sonic',
    name: 'Sonic',
    tagline: 'Post-2026 Blue Blur',
    abilityClass: 'Speed',
    specialty: 'Hyper Air Boost & Homing Chain',
    primaryColor: '#1D63FF',
    accentColor: '#EF4444',
    topSpeed: 43,
    accel: 56,
    jumpForce: 19.6,
    airSkillLabel: 'Air Boost',
  },
  {
    id: 'shadow',
    name: 'Shadow',
    tagline: 'Ultimate Lifeform',
    abilityClass: 'Chaos',
    specialty: 'Chaos Snap & Doom Hover',
    primaryColor: '#DC2626',
    accentColor: '#FACC15',
    topSpeed: 44,
    accel: 57,
    jumpForce: 19.8,
    airSkillLabel: 'Chaos Glide',
  },
  {
    id: 'sonica',
    name: 'Sonica',
    tagline: 'Cute Star Speedster',
    abilityClass: 'Speed',
    specialty: 'Heart Ribbon Dash & Double Jump',
    primaryColor: '#38BDF8',
    accentColor: '#F472B6',
    topSpeed: 42,
    accel: 55,
    jumpForce: 20.0,
    airSkillLabel: 'Ribbon Boost',
  },
  {
    id: 'tails',
    name: 'Tails',
    tagline: 'Sky Mechanic Ace',
    abilityClass: 'Flight',
    specialty: 'Twin-Tail Helicopter Hover',
    primaryColor: '#F59E0B',
    accentColor: '#38BDF8',
    topSpeed: 38,
    accel: 49,
    jumpForce: 19.0,
    airSkillLabel: 'Tail Flight',
  },
  {
    id: 'knuckles',
    name: 'Knuckles',
    tagline: 'Master Emerald Guardian',
    abilityClass: 'Power',
    specialty: 'Sky Glide & Meteor Slam',
    primaryColor: '#EF4444',
    accentColor: '#10B981',
    topSpeed: 39,
    accel: 51,
    jumpForce: 19.4,
    airSkillLabel: 'Power Glide',
  },
  {
    id: 'amy',
    name: 'Amy Rose',
    tagline: 'Piko Hammer Striker',
    abilityClass: 'Speed',
    specialty: 'Hammer Spin Dash',
    primaryColor: '#F45B9A',
    accentColor: '#EF4444',
    topSpeed: 40,
    accel: 52,
    jumpForce: 19.8,
    airSkillLabel: 'Hammer Boost',
  },
  {
    id: 'metal-cinos',
    name: 'CinoS',
    tagline: 'Evil Reverse-Sonic Rival',
    abilityClass: 'Chaos',
    specialty: 'Malice Overdrive & Dark Snap',
    primaryColor: '#991B1B',
    accentColor: '#C084FC',
    topSpeed: 45,
    accel: 58,
    jumpForce: 19.6,
    airSkillLabel: 'Dark Surge',
  },
  {
    id: 'super-sonic',
    name: 'Super Sonic',
    tagline: 'Golden Chaos Form',
    abilityClass: 'Super',
    specialty: 'Infinite Boost & Emerald Flight',
    primaryColor: '#FACC15',
    accentColor: '#F59E0B',
    topSpeed: 52,
    accel: 68,
    jumpForce: 22.0,
    airSkillLabel: 'Chaos Flight',
    requiresSuperUnlock: true,
  },
];

const LEVEL_NAMES: Array<{
  name: string;
  era: EraTheme;
  eraLabel: string;
  subtitle: string;
  isBossLevel: boolean;
  bossKind: 'none' | 'cinos' | 'eggman' | 'dual-final';
  bossTitle: string;
  bossHp: number;
  pinkOrbHint: string;
}> = [
  // Section 1: Movie 3 Aftermath (Levels 1-5 -> 5 Emeralds)
  {
    name: 'Green Hills Aftermath',
    era: 'movie-aftermath',
    eraLabel: 'Section 1 · Movie 3 Aftermath',
    subtitle: 'Sunlit coastal loops outside Green Hills after the Eclipse Cannon blast',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Take the spring on the mid-plaza to the secret right island',
  },
  {
    name: 'Tokyo Neon Highway',
    era: 'movie-aftermath',
    eraLabel: 'Section 1 · Movie 3 Aftermath',
    subtitle: 'High-speed expressway ramps above glowing midnight skyscrapers',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Secret sky deck on the left side above the first ramp',
  },
  {
    name: 'Master Emerald Shrine',
    era: 'movie-aftermath',
    eraLabel: 'Section 1 · Movie 3 Aftermath',
    subtitle: 'Floating emerald terraces guarded by leftover Robotnik gunships',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Secret side ledge beside the aerial Badnik homing chain',
  },
  {
    name: 'G.U.N. Orbital Bridge',
    era: 'movie-aftermath',
    eraLabel: 'Section 1 · Movie 3 Aftermath',
    subtitle: 'Twin steel suspension rails over the Pacific storm front',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Floating just behind the Goal Portal pillar',
  },
  {
    name: 'Boss Battle Level: CinoS Awakens',
    era: 'movie-aftermath',
    eraLabel: 'Section 1 · Boss Battle Level',
    subtitle: 'Face CinoS—evil Sonic spelled backwards—on the shattered Eclipse Colony',
    isBossLevel: true,
    bossKind: 'cinos',
    bossTitle: 'CinoS (Reverse-Sonic)',
    bossHp: 3,
    pinkOrbHint: 'Take the side spring on the mid-plaza before the Boss Arena',
  },

  // Section 2: Frontiers & Starfall Islands (Levels 6-10 -> 5 Emeralds)
  {
    name: 'Kronos Cyber Meadow',
    era: 'frontiers-starfall',
    eraLabel: 'Section 2 · Starfall Islands',
    subtitle: 'Ancient grass cliffs laced with glowing digital speed-rails',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'High secret sky deck off the right side of the ramp',
  },
  {
    name: 'Ares Canyon Dash',
    era: 'frontiers-starfall',
    eraLabel: 'Section 2 · Starfall Islands',
    subtitle: 'Red desert sandstone ramps and chained aerial spring highways',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Secret ledge to the right of the aerial homing chain',
  },
  {
    name: 'Chaos Island Spire',
    era: 'frontiers-starfall',
    eraLabel: 'Section 2 · Starfall Islands',
    subtitle: 'Volcanic sky-bridges suspended over glowing magma fissures',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Floating directly behind the Goal Portal',
  },
  {
    name: 'Ouranos Titan Skyway',
    era: 'frontiers-starfall',
    eraLabel: 'Section 2 · Starfall Islands',
    subtitle: 'Colossal ancient towers linked by hyper-velocity dash rings',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Spring off the mid-plaza to the outer right secret island',
  },
  {
    name: 'Boss Battle Level: Titan Egg-Core',
    era: 'frontiers-starfall',
    eraLabel: 'Section 2 · Boss Battle Level',
    subtitle: 'Dr. Robotnik hijacks a reinforced Titan Mech Pod (4-Hit Boss)',
    isBossLevel: true,
    bossKind: 'eggman',
    bossTitle: 'Dr. Robotnik (Titan Pod)',
    bossHp: 4,
    pinkOrbHint: 'Check the upper left sky-ledge above the opening ramp',
  },

  // Section 3: Shadow & Space Colony ARK (Levels 11-15 -> 5 Emeralds)
  {
    name: 'Radical Highway 2026',
    era: 'shadow-ark',
    eraLabel: 'Section 3 · Shadow & ARK',
    subtitle: 'Twisted suspension bridges lit by crimson searchlights',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Secret platform beside the triple Badnik chasm',
  },
  {
    name: 'Space Colony ARK Drift',
    era: 'shadow-ark',
    eraLabel: 'Section 3 · Shadow & ARK',
    subtitle: 'Zero-gravity orbital rails skirting the Earth horizon',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Perched behind the final Goal Portal',
  },
  {
    name: 'Black Comet Outpost',
    era: 'shadow-ark',
    eraLabel: 'Section 3 · Shadow & ARK',
    subtitle: 'Crystalline Doom energy bridges swarming with Egg-Pawns',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Use the side spring on the mid-plaza',
  },
  {
    name: 'Doom Wing Gauntlet',
    era: 'shadow-ark',
    eraLabel: 'Section 3 · Shadow & ARK',
    subtitle: 'Aerial obstacle course built for Chaos Snap and Power Glide',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'High secret sky deck off the opening ramp',
  },
  {
    name: 'Boss Battle Level: CinoS Overcharged',
    era: 'shadow-ark',
    eraLabel: 'Section 3 · Boss Battle Level',
    subtitle: 'Meaner, faster CinoS surges with dark Chaos energy (5-Hit Boss)',
    isBossLevel: true,
    bossKind: 'cinos',
    bossTitle: 'CinoS Overcharged',
    bossHp: 5,
    pinkOrbHint: 'Hidden on the side ledge next to the aerial Badnik chain',
  },

  // Section 4: 2026 Chronos Finale (Levels 16-20 -> 5 Emeralds + Final Dual Boss)
  {
    name: 'Prism Hyperway',
    era: 'chronos-2026',
    eraLabel: 'Section 4 · 2026 Chronos Finale',
    subtitle: '2026 multiverse light-bridges connecting every past Sonic realm',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Tucked just behind the final Goal Portal',
  },
  {
    name: 'Cyber-Metropolis 2026',
    era: 'chronos-2026',
    eraLabel: 'Section 4 · 2026 Chronos Finale',
    subtitle: 'Supersonic neon sky-tracks built for maximum boost velocity',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Side spring off the mid-plaza leads to the Pink Orb island',
  },
  {
    name: 'Shattered Sky Citadel',
    era: 'chronos-2026',
    eraLabel: 'Section 4 · 2026 Chronos Finale',
    subtitle: 'Drifting fortress fragments outside Robotnik’s final stronghold',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'High sky deck off the left side of the first ramp',
  },
  {
    name: 'Chronos Nexus Corridor',
    era: 'chronos-2026',
    eraLabel: 'Section 4 · 2026 Chronos Finale',
    subtitle: 'High-stakes final gauntlet leading straight into the Omega Citadel',
    isBossLevel: false,
    bossKind: 'none',
    bossTitle: '',
    bossHp: 0,
    pinkOrbHint: 'Secret platform beside the final triple-Badnik jump',
  },
  {
    name: 'Boss Battle Level: CinoS & Eggman Finale',
    era: 'chronos-2026',
    eraLabel: 'Section 4 · Final Boss Battle',
    subtitle: 'The ultimate 2026 showdown against CinoS AND Dr. Eggman together!',
    isBossLevel: true,
    bossKind: 'dual-final',
    bossTitle: 'CinoS & Dr. Eggman',
    bossHp: 6,
    pinkOrbHint: 'Perched behind the final Goal Portal — grab it before warping!',
  },
];

const ERA_PALETTES: Record<
  EraTheme,
  { skyTop: string; skyBottom: string; fogColor: string; accentHex: string }
> = {
  'movie-aftermath': {
    skyTop: '#0B6BCB',
    skyBottom: '#8EE4FF',
    fogColor: '#67CEFA',
    accentHex: '#0EA5E9',
  },
  'frontiers-starfall': {
    skyTop: '#163C4D',
    skyBottom: '#6EE7B7',
    fogColor: '#348E91',
    accentHex: '#10B981',
  },
  'shadow-ark': {
    skyTop: '#090717',
    skyBottom: '#581C87',
    fogColor: '#2E1065',
    accentHex: '#EF4444',
  },
  'chronos-2026': {
    skyTop: '#0F172A',
    skyBottom: '#312E81',
    fogColor: '#1E1B4B',
    accentHex: '#F59E0B',
  },
};

export const LEVEL_LIST: LevelSpec[] = LEVEL_NAMES.map((item, idx) => {
  const pal = ERA_PALETTES[item.era];
  return {
    levelNumber: idx + 1,
    name: item.name,
    era: item.era,
    eraLabel: item.eraLabel,
    subtitle: item.subtitle,
    skyTop: pal.skyTop,
    skyBottom: pal.skyBottom,
    fogColor: pal.fogColor,
    accentHex: pal.accentHex,
    parTimeMs: 65000 + idx * 1800,
    totalOrbs: 5,
    isBossLevel: item.isBossLevel,
    bossKind: item.bossKind,
    bossTitle: item.bossTitle,
    bossHp: item.bossHp,
    pinkOrbHint: item.pinkOrbHint,
  };
});

export const CUTSCENES: Record<CutsceneId, CutsceneScript> = {
  intro: {
    id: 'intro',
    title: 'After the Eclipse (2026)',
    subtitle: 'Prologue · Unlocked at Start',
    unlockHint: 'Start Level 1',
    beats: [
      {
        speaker: 'Sonic',
        speakerColor: '#38BDF8',
        text: 'Ever since Movie 3’s Eclipse Cannon shattered and the 2026 rifts opened, Eggman has been hiding something way nastier than Metal Sonic.',
        cameraFocus: 'hero',
        mood: 'epic',
      },
      {
        speaker: 'Tails',
        speakerColor: '#F59E0B',
        text: 'Five Emeralds are scattered across each of the four timeline sections! Collect 6 Orbs or 9 Rings to unlock the Giant Ring behind each Goal Portal!',
        cameraFocus: 'wide',
        mood: 'epic',
      },
      {
        speaker: 'Dr. Robotnik',
        speakerColor: '#EF4444',
        text: 'Hahaha! Say hello to CinoS—my reverse-engineered anti-Sonic nightmare! Only Level 1 stands between you and total defeat!',
        cameraFocus: 'eggman',
        mood: 'annoyed',
      },
    ],
  },
  'metal-cinos': {
    id: 'metal-cinos',
    title: 'Enter CinoS (Reverse-Sonic)',
    subtitle: 'Section 1 Boss Cutscene',
    unlockHint: 'Clear Level 5 Boss Battle',
    beats: [
      {
        speaker: 'CinoS',
        speakerColor: '#F43F5E',
        text: 'S-O-N-I-C backwards is C-I-N-O-S. Unlike Metal Sonic, I have Shadow-tier Chaos fury and zero restraint.',
        cameraFocus: 'metal-cinos',
        mood: 'menacing',
      },
      {
        speaker: 'Shadow',
        speakerColor: '#DC2626',
        text: 'Hmph. You survived his first ambush, Sonic. Stay sharp—he’ll only get faster and meaner in the Starfall and ARK sectors.',
        cameraFocus: 'hero',
        mood: 'epic',
      },
      {
        speaker: 'CinoS',
        speakerColor: '#F43F5E',
        text: 'This isn’t over. Meet me at full Chaos Overcharge in the next timeline.',
        cameraFocus: 'metal-cinos',
        mood: 'menacing',
      },
    ],
  },
  'shadow-knuckles': {
    id: 'shadow-knuckles',
    title: 'Titan Tower Stand-Off',
    subtitle: 'Section 2 Boss Cutscene',
    unlockHint: 'Clear Level 10 Boss Battle',
    beats: [
      {
        speaker: 'Knuckles',
        speakerColor: '#EF4444',
        text: 'One Meteor Slam shattered your Titan armor, Eggman! Stay away from the Chaos Emeralds!',
        cameraFocus: 'hero',
        mood: 'epic',
      },
      {
        speaker: 'Shadow',
        speakerColor: '#DC2626',
        text: 'Next stop is Space Colony ARK. If CinoS wants a real Chaos battle, he can face me head-on.',
        cameraFocus: 'wide',
        mood: 'epic',
      },
      {
        speaker: 'Dr. Robotnik',
        speakerColor: '#EF4444',
        text: 'Grrr—my magnificent Titan circuitry!! Fine! Wait until you reach the 2026 Finale—CinoS and I will crush you together!',
        cameraFocus: 'eggman',
        mood: 'annoyed',
      },
    ],
  },
  'eggman-finale': {
    id: 'eggman-finale',
    title: '2026 Chronos Victory',
    subtitle: 'Level 20 Final Boss Cutscene',
    unlockHint: 'Clear Level 20 Final Boss Battle',
    beats: [
      {
        speaker: 'Amy Rose',
        speakerColor: '#F472B6',
        text: 'Both CinoS AND Dr. Eggman are down! Every timeline from Green Hills to 2026 is finally safe!',
        cameraFocus: 'hero',
        mood: 'epic',
      },
      {
        speaker: 'Dr. Robotnik',
        speakerColor: '#EF4444',
        text: 'NOOO! Twenty levels, four Boss Battles, and my reverse-Sonic CinoS—all wrecked! I’m blasting out of 2026 before my mustache catches fire!!',
        cameraFocus: 'eggman',
        mood: 'annoyed',
      },
      {
        speaker: 'Sonic',
        speakerColor: '#38BDF8',
        text: 'Catch you next decade, Egghead! Super Sonic and the whole crew are unstoppable!',
        cameraFocus: 'wide',
        mood: 'epic',
      },
    ],
  },
  'sonica-secret': {
    id: 'sonica-secret',
    title: 'Secret Pink Orb Ending',
    subtitle: 'Sonica Special Cutscene',
    unlockHint: 'Beat any level as Sonica with its Secret Pink Orb',
    beats: [
      {
        speaker: 'Dr. Robotnik',
        speakerColor: '#EF4444',
        text: 'Ugh!! Outrun AND out-sparkled?! How did she find the Secret Pink Orb?! Forget this—I’m leaving!!',
        cameraFocus: 'eggman',
        mood: 'annoyed',
      },
      {
        speaker: 'Sonica',
        speakerColor: '#F472B6',
        text: 'Hmph! Bye-bye, grumpy Eggman! Nobody ruins our 2026 adventure when I’m running beside you!',
        cameraFocus: 'sonica',
        mood: 'sweet',
      },
      {
        speaker: 'Sonica',
        speakerColor: '#F472B6',
        text: 'We beat the stage AND grabbed the Secret Pink Orb! Come here—*mwah!* That’s your victory kiss for being the best partner ever! ♥',
        cameraFocus: 'sonica',
        mood: 'sweet',
      },
    ],
  },
};
