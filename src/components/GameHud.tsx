import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Compass,
  Zap,
  Sparkles,
  Keyboard,
  Film,
  Heart,
  Lock,
  Gem,
  ShieldAlert,
  Award,
  Bug,
  CheckCircle2,
  Magnet,
  Shield,
  Star,
  Footprints,
  Wrench,
  Timer,
  Ghost,
  Play,
  Pause,
  Save,
  HardDrive,
  Cloud,
  Upload,
  Download,
  RefreshCw,
  LogOut,
  Trash2,
  Eye,
} from 'lucide-react';
import {
  ACHIEVEMENT_LIST,
  CHARACTER_ROSTER,
  CUTSCENES,
  LEVEL_LIST,
  type AchievementDef,
  type CharacterId,
  type CheatFlags,
  type CutsceneId,
  type EraTheme,
  type GhostReplayData,
  type HudSnapshot,
  type LeaderboardEntryRecord,
  type PlayMode,
  type PowerUpType,
  type SaveMode,
  type SaveProgress,
  type SaveSlotId,
} from '../game/types';
import type { VirtualInputs } from '../game/SonicEngine';
import type { CloudSaveSummary, User } from '../firebase';

interface GameHudProps {
  hud: HudSnapshot;
  activeLevel: number;
  activeChar: CharacterId;
  muted: boolean;
  progress: SaveProgress;
  savedSlots: Record<SaveSlotId, SaveProgress>;
  activeSlotId: SaveSlotId;
  hasUnsavedChanges: boolean;
  saveNotice: string;
  syncStatus: 'idle' | 'saving' | 'saved' | 'error';
  user: User | null;
  authLoading: boolean;
  authError: string;
  cloudSlots: Partial<Record<SaveSlotId, CloudSaveSummary>>;
  superUnlocked: boolean;
  cheatsUnlocked: boolean;
  cheatFlags: CheatFlags;
  recentAchievement: AchievementDef | null;
  contextLost: boolean;
  playMode: PlayMode;
  ghostEnabled: boolean;
  activeGhost: GhostReplayData | null;
  leaderboardLevel: number;
  leaderboardRows: LeaderboardEntryRecord[];
  leaderboardLoading: boolean;
  leaderboardError: string;
  submissionNotice: string;
  onSelectLevel: (levelNum: number) => void;
  onSelectChar: (charId: CharacterId) => void;
  onPlayCutscene: (id: CutsceneId) => void;
  onResetRun: () => void;
  onToggleMute: () => void;
  onEnterSpecialStage: () => void;
  onExitSpecialStage: () => void;
  onTransformSuper: () => void;
  onVirtualInput: (partial: Partial<VirtualInputs>) => void;
  onToggleCheat: (key: keyof CheatFlags) => void;
  onDebugSpawn: (kind: 'rings' | PowerUpType) => void;
  onForceTransformSuper: () => void;
  onStartTimeAttack: (levelNum: number, customGhost?: GhostReplayData | null) => void;
  onReturnToStory: () => void;
  onToggleGhostEnabled: () => void;
  onWatchReplay: (ghost: GhostReplayData) => void;
  onExitReplay: () => void;
  onReplayControl: (opts: { paused?: boolean; speed?: number; progressRatio?: number }) => void;
  onSelectLeaderboardLevel: (lvl: number) => void;
  onRefreshLeaderboard: () => void;
  onUploadLocalGhost: (lvl: number) => void;
  onManualSaveNow: () => void;
  onRevertUnsaved: () => void;
  onSetSaveMode: (mode: SaveMode) => void;
  onRenameSlot: (name: string) => void;
  onSwitchSlot: (slotId: SaveSlotId) => void;
  onResetSlot: (slotId: SaveSlotId) => void;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => { ok: boolean; error?: string };
  onPushCloudSlot: () => void;
  onPullCloudSlot: (slotId: SaveSlotId) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
}

function formatTimer(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSec = Math.floor(safeMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((safeMs % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function formatSplitDelta(deltaMs: number): string {
  const sign = deltaMs <= 0 ? '-' : '+';
  const abs = Math.abs(deltaMs);
  const sec = (abs / 1000).toFixed(2);
  return `${sign}${sec}s`;
}

const ERA_TABS: Array<{ id: EraTheme; label: string; range: [number, number] }> = [
  { id: 'movie-aftermath', label: '1-5 · Movie 3', range: [1, 5] },
  { id: 'frontiers-starfall', label: '6-10 · Starfall', range: [6, 10] },
  { id: 'shadow-ark', label: '11-15 · Shadow ARK', range: [11, 15] },
  { id: 'chronos-2026', label: '16-20 · 2026 Finale', range: [16, 20] },
];

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  activeLevel,
  activeChar,
  muted,
  progress,
  savedSlots,
  activeSlotId,
  hasUnsavedChanges,
  saveNotice,
  syncStatus,
  user,
  authLoading,
  authError,
  cloudSlots,
  superUnlocked,
  cheatsUnlocked,
  cheatFlags,
  recentAchievement,
  contextLost,
  playMode,
  ghostEnabled,
  activeGhost,
  leaderboardLevel,
  leaderboardRows,
  leaderboardLoading,
  leaderboardError,
  submissionNotice,
  onSelectLevel,
  onSelectChar,
  onPlayCutscene,
  onResetRun,
  onToggleMute,
  onEnterSpecialStage,
  onExitSpecialStage,
  onTransformSuper,
  onVirtualInput,
  onToggleCheat,
  onDebugSpawn,
  onForceTransformSuper,
  onStartTimeAttack,
  onReturnToStory,
  onToggleGhostEnabled,
  onWatchReplay,
  onExitReplay,
  onReplayControl,
  onSelectLeaderboardLevel,
  onRefreshLeaderboard,
  onUploadLocalGhost,
  onManualSaveNow,
  onRevertUnsaved,
  onSetSaveMode,
  onRenameSlot,
  onSwitchSlot,
  onResetSlot,
  onExportSave,
  onImportSave,
  onPushCloudSlot,
  onPullCloudSlot,
  onSignInGoogle,
  onSignOut,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<
    | 'team'
    | 'levels'
    | 'time-attack'
    | 'save-data'
    | 'cutscenes'
    | 'achievements'
    | 'debug'
    | 'controls'
  >('team');
  const [eraFilter, setEraFilter] = useState<EraTheme>('movie-aftermath');
  const [confirmResetSlot, setConfirmResetSlot] = useState<SaveSlotId | null>(null);
  const [importError, setImportError] = useState<string>('');
  const [renameDraft, setRenameDraft] = useState<string>(progress.slotName);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const levelSpec = LEVEL_LIST[Math.max(0, Math.min(19, activeLevel - 1))];
  const displayCharId: CharacterId = hud.isSuperActive ? 'super-sonic' : activeChar;
  const charSpec = CHARACTER_ROSTER.find((c) => c.id === displayCharId)!;
  const bestRec = progress.records[`L${activeLevel}`];

  const totalPinkFound = Object.values(progress.records).filter((r) => r.pinkOrbFound).length;
  const totalEmeralds = Object.values(progress.records).filter((r) => r.emeraldEarned).length;

  const activeEraTab = ERA_TABS.find((t) => t.id === eraFilter) ?? ERA_TABS[0];
  const sectionEmeralds = LEVEL_LIST.filter(
    (l) => l.levelNumber >= activeEraTab.range[0] && l.levelNumber <= activeEraTab.range[1]
  ).filter((l) => progress.records[`L${l.levelNumber}`]?.emeraldEarned).length;

  const currentSectionIndex = Math.floor((activeLevel - 1) / 5);
  const currentSectionEmeralds = LEVEL_LIST.slice(
    currentSectionIndex * 5,
    currentSectionIndex * 5 + 5
  ).filter((l) => progress.records[`L${l.levelNumber}`]?.emeraldEarned).length;

  const totalOrbsWithPink = hud.dreamOrbs + (hud.pinkOrbFound ? 1 : 0);
  const ringsNeeded = Math.max(0, 9 - hud.rings);
  const orbsNeeded = Math.max(0, 6 - totalOrbsWithPink);

  const canAdvanceNext = activeLevel < 20 && activeLevel + 1 <= progress.unlockedLevel;

  const nextLevel = () => {
    const next = activeLevel >= 20 ? 1 : activeLevel + 1;
    if (next <= progress.unlockedLevel) {
      onSelectLevel(next);
    }
  };

  const totalAchievementPoints = ACHIEVEMENT_LIST.reduce((acc, a) => acc + a.points, 0);
  const earnedAchievementPoints = ACHIEVEMENT_LIST.filter((a) =>
    progress.unlockedAchievements.includes(a.id)
  ).reduce((acc, a) => acc + a.points, 0);

  const comboTier =
    hud.combo >= 25
      ? '2026 Legend!'
      : hud.combo >= 15
      ? 'Hyper Chronos!'
      : hud.combo >= 10
      ? 'Extreme Chain!'
      : hud.combo >= 5
      ? 'Awesome!'
      : 'Combo';

  const localPbForLb = progress.timeAttackGhosts[`L${leaderboardLevel}`] ?? null;
  const localPbForActive = progress.timeAttackGhosts[`L${activeLevel}`] ?? null;

  if (hud.state === 'cutscene') {
    return null;
  }

  const inSpecial =
    hud.state === 'special-stage' ||
    hud.state === 'special-cleared' ||
    hud.state === 'special-failed';

  const handleEntryToGhost = (row: LeaderboardEntryRecord): GhostReplayData => ({
    id: row.entryId,
    levelNumber: row.levelNumber,
    characterId: row.characterId,
    runnerName: row.displayName,
    timeMs: row.timeMs,
    score: row.score,
    rank: row.rank,
    ghostPacked: row.ghostPacked,
    source: 'global',
    updatedAtMs: row.updatedAtMs,
  });

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const res = onImportSave(text);
      if (!res.ok) {
        setImportError(res.error || 'Could not import save file');
      } else {
        setImportError('');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Boost / Grind / Super Screen Tint */}
      {(hud.isBoosting || hud.isGrinding || hud.isSuperActive) && (
        <div
          className="pointer-events-none fixed inset-0 transition-opacity duration-150"
          style={{
            boxShadow: hud.isSuperActive
              ? 'inset 0 0 115px rgba(250, 204, 21, 0.34)'
              : hud.isGrinding
              ? 'inset 0 0 90px rgba(250, 204, 21, 0.25)'
              : activeChar === 'sonica'
              ? 'inset 0 0 110px rgba(244, 114, 182, 0.32)'
              : activeChar === 'metal-cinos' || activeChar === 'shadow'
              ? 'inset 0 0 110px rgba(239, 68, 68, 0.30)'
              : 'inset 0 0 110px rgba(56, 189, 248, 0.30)',
          }}
        />
      )}

      {/* Homing Attack Dynamic Reticle */}
      {hud.lockOn.visible && (
        <div
          className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
          style={{ left: `${hud.lockOn.x}%`, top: `${hud.lockOn.y}%` }}
        >
          <div className="relative flex h-12 w-12 items-center justify-center">
            <div className="h-9 w-9 rotate-45 border-2 border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.85)]" />
            <span className="absolute -bottom-5 whitespace-nowrap font-mono text-[10px] font-bold tracking-wider text-cyan-200">
              {hud.lockOn.label} [SPACE]
            </span>
          </div>
        </div>
      )}

      {/* Achievement Unlocked Toast Banner */}
      {recentAchievement && (
        <div className="pointer-events-none fixed top-4 left-1/2 z-40 -translate-x-1/2">
          <div className="flex items-center gap-3 rounded-xl border border-amber-400/70 bg-[#0A132A] px-4 py-2.5 shadow-2xl">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-[11px] font-bold text-amber-300">
                <span>Achievement Unlocked!</span>
                <span className="font-mono">+{recentAchievement.points}G</span>
              </div>
              <div className="font-display text-sm font-bold text-white">
                {recentAchievement.title}
              </div>
              <div className="text-[11px] text-slate-300">{recentAchievement.description}</div>
            </div>
          </div>
        </div>
      )}

      {/* Top Telemetry Strip + Boss Bar + Stage Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div className="pointer-events-auto rounded-xl border border-white/12 bg-[#080E1F]/92 px-4 py-3 shadow-lg">
          <div className="flex items-baseline gap-4 sm:gap-5">
            <div>
              <div className="text-[11px] font-medium text-slate-400">Rings</div>
              <div className="font-display text-2xl font-bold tabular-nums leading-tight text-amber-400">
                {String(hud.rings).padStart(3, '0')}
              </div>
            </div>

            {!inSpecial && (
              <>
                <div className="h-7 w-px bg-white/10" />

                <div>
                  <div className="text-[11px] font-medium text-slate-400">Orbs</div>
                  <div className="font-display text-2xl font-bold tabular-nums leading-tight text-sky-300">
                    {hud.dreamOrbs}
                    <span className="text-sm font-semibold text-slate-400"> / {hud.totalOrbs}</span>
                  </div>
                </div>

                <div className="h-7 w-px bg-white/10" />

                <div>
                  <div className="text-[11px] font-medium text-slate-400">Pink Orb</div>
                  <div
                    className={`flex items-center gap-1 font-display text-base font-bold leading-tight ${
                      hud.pinkOrbFound ? 'text-pink-400' : 'text-slate-500'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        hud.pinkOrbFound ? 'fill-pink-400 text-pink-300' : 'text-slate-600'
                      }`}
                    />
                    <span>{hud.pinkOrbFound ? 'Found' : 'Hidden'}</span>
                  </div>
                </div>
              </>
            )}

            <div className="hidden sm:block h-7 w-px bg-white/10" />

            <div className="hidden sm:block">
              <div className="text-[11px] font-medium text-slate-400">
                {inSpecial
                  ? 'Special Timer'
                  : hud.playMode === 'ghost-replay'
                  ? 'Replay Time'
                  : hud.playMode === 'time-attack'
                  ? 'Time Attack'
                  : 'Time'}
              </div>
              <div className="flex items-baseline gap-2">
                <span
                  className={`font-mono text-xl font-bold tabular-nums leading-tight ${
                    inSpecial && hud.specialTimeLeftMs < 10000
                      ? 'text-rose-400'
                      : inSpecial
                      ? 'text-amber-300'
                      : hud.playMode === 'time-attack'
                      ? 'text-cyan-300'
                      : 'text-white'
                  }`}
                >
                  {formatTimer(inSpecial ? hud.specialTimeLeftMs : hud.elapsedMs)}
                </span>
                {hud.playMode === 'time-attack' && hud.ghostDeltaMs !== null && (
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      hud.ghostDeltaMs <= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatSplitDelta(hud.ghostDeltaMs)}
                  </span>
                )}
              </div>
            </div>

            <div className="hidden md:block h-7 w-px bg-white/10" />

            <div className="hidden md:block">
              <div className="text-[11px] font-medium text-slate-400">Speed</div>
              <div className="font-display text-xl font-bold tabular-nums leading-tight text-cyan-300">
                {hud.speedKmh} <span className="text-xs font-medium text-slate-400">km/h</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${hud.stamina}%`,
                  backgroundColor: charSpec.primaryColor,
                }}
              />
            </div>
            <span className="whitespace-nowrap font-mono text-[11px] text-slate-300 tabular-nums">
              {hud.isSuperActive
                ? 'SUPER SONIC ACTIVE'
                : hud.playMode === 'ghost-replay'
                ? `REPLAY · ${hud.ghostRunnerName || 'Ghost'}`
                : hud.isGrinding
                ? 'Rail Grind'
                : hud.isAirSkillActive
                ? charSpec.airSkillLabel
                : hud.isBoosting
                ? 'Overdrive'
                : `${charSpec.name} · ${charSpec.abilityClass}`}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3 text-[11px]">
            {inSpecial ? (
              <span className="font-semibold text-amber-300">
                Special Stage: Dodge red Spike Bombs & grab the Chaos Emerald!
              </span>
            ) : hud.playMode === 'time-attack' ? (
              <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
                <Ghost className="h-3.5 w-3.5" />
                {hud.ghostActive
                  ? `Racing Ghost: ${hud.ghostRunnerName} (${formatTimer(hud.ghostTargetTimeMs)})`
                  : 'Time Attack Solo · Finish to record your 3D Ghost'}
              </span>
            ) : (
              <span className={hud.bigRingUnlocked ? 'font-semibold text-emerald-400' : 'text-slate-400'}>
                {hud.bigRingUnlocked
                  ? 'Big Ring Behind Portal: OPEN! Step behind Goal Portal to enter Special Stage'
                  : `Big Ring Lock: Need ${ringsNeeded} more Ring${ringsNeeded === 1 ? '' : 's'} or ${orbsNeeded} more Orb${orbsNeeded === 1 ? '' : 's'}`}
              </span>
            )}
            {hud.combo > 1 && (
              <span className="font-display font-bold text-amber-300 tabular-nums">
                {hud.combo}x Chain
              </span>
            )}
          </div>

          {!inSpecial && (
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
              <span>Pink Hint: {levelSpec.pinkOrbHint}</span>
              <span className="flex items-center gap-1 font-semibold text-emerald-300 whitespace-nowrap">
                <Gem className="h-3 w-3" />
                Section Emeralds: {currentSectionEmeralds}/5
              </span>
            </div>
          )}

          {/* Active Power-Ups & Item Box Flash */}
          {(hud.lastPowerUpLabel ||
            hud.powerUps.hasShield ||
            hud.powerUps.magnetMs > 0 ||
            hud.powerUps.speedShoesMs > 0 ||
            hud.powerUps.invincibleMs > 0) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2 text-[11px]">
              {hud.lastPowerUpLabel && (
                <span className="rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-200 border border-amber-400/40">
                  Box: {hud.lastPowerUpLabel}
                </span>
              )}
              {hud.powerUps.hasShield && (
                <span className="flex items-center gap-1 rounded bg-sky-500/20 px-2 py-0.5 font-semibold text-sky-300 border border-sky-400/40">
                  <Shield className="h-3 w-3" />
                  Shield
                </span>
              )}
              {hud.powerUps.magnetMs > 0 && (
                <span className="flex items-center gap-1 rounded bg-purple-500/20 px-2 py-0.5 font-semibold text-purple-300 border border-purple-400/40 tabular-nums">
                  <Magnet className="h-3 w-3" />
                  Magnet {Math.ceil(hud.powerUps.magnetMs / 1000)}s
                </span>
              )}
              {hud.powerUps.speedShoesMs > 0 && (
                <span className="flex items-center gap-1 rounded bg-rose-500/20 px-2 py-0.5 font-semibold text-rose-300 border border-rose-400/40 tabular-nums">
                  <Footprints className="h-3 w-3" />
                  Speed {Math.ceil(hud.powerUps.speedShoesMs / 1000)}s
                </span>
              )}
              {hud.powerUps.invincibleMs > 0 && (
                <span className="flex items-center gap-1 rounded bg-pink-500/20 px-2 py-0.5 font-semibold text-pink-300 border border-pink-400/40 tabular-nums">
                  <Star className="h-3 w-3" />
                  Invincible {Math.ceil(hud.powerUps.invincibleMs / 1000)}s
                </span>
              )}
            </div>
          )}

          {/* Debug Coordinate Telemetry */}
          {cheatsUnlocked && cheatFlags.debugMode && playMode === 'story' && (
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-emerald-400/30 pt-1.5 font-mono text-[10px] text-emerald-300">
              <span className="font-bold">DEBUG FLY</span>
              <span>X:{hud.debug.x}</span>
              <span>Y:{hud.debug.y}</span>
              <span>Z:{hud.debug.z}</span>
              <span>VY:{hud.debug.vy}</span>
              <span>[G] Toggle · [C] Rings</span>
            </div>
          )}
        </div>

        {/* Center Boss Health Bar */}
        {hud.boss.active && !inSpecial && (
          <div className="pointer-events-auto mx-auto w-full max-w-sm rounded-xl border border-rose-500/40 bg-[#120918]/92 px-4 py-2.5 shadow-xl">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-display font-bold text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                Boss Battle Level
              </span>
              <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                {hud.boss.defeated ? 'DEFEATED' : `${hud.boss.hp} / ${hud.boss.maxHp} HP`}
              </span>
            </div>
            <div className="mt-0.5 font-display text-sm font-bold text-white">
              {hud.boss.name}
            </div>
            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-150"
                style={{
                  width: `${
                    hud.boss.maxHp > 0
                      ? Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Top-Right Stage Info, Mode & Save Indicator */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/12 bg-[#080E1F]/92 px-3.5 py-2.5 shadow-lg">
          <div className="hidden md:block pr-2 text-right">
            <div className="font-display text-sm font-bold text-white whitespace-nowrap">
              {inSpecial
                ? `Special Stage · Emerald #${levelSpec.levelNumber}`
                : `Level ${levelSpec.levelNumber} · ${levelSpec.name}`}
            </div>
            <div className="flex items-center justify-end gap-2 text-[11px] text-slate-400 whitespace-nowrap">
              <span>
                {progress.slotName} ·{' '}
                {progress.saveMode === 'manual' ? 'Manual Save' : 'Auto-Save'}
                {syncStatus === 'saved' && user ? ' · Cloud' : ''}
              </span>
              {bestRec && (
                <span>
                  · Best {bestRec.bestRank} ({formatTimer(bestRec.bestTimeMs)})
                </span>
              )}
            </div>
          </div>

          {hasUnsavedChanges && (
            <button
              type="button"
              onClick={onManualSaveNow}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/20 px-2.5 text-xs font-bold text-amber-200 hover:bg-amber-500/35 whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Now</span>
            </button>
          )}

          {playMode === 'time-attack' && (
            <button
              type="button"
              onClick={onReturnToStory}
              className="flex h-9 items-center gap-1 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-2.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/35 whitespace-nowrap"
            >
              <Timer className="h-3.5 w-3.5" />
              <span>Exit Time Attack</span>
            </button>
          )}

          {superUnlocked && !hud.isSuperActive && playMode !== 'ghost-replay' && (
            <button
              type="button"
              onClick={onTransformSuper}
              title="Transform into Super Sonic (F)"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 font-display text-xs font-bold text-amber-300 transition-colors hover:bg-amber-500/35 whitespace-nowrap"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Super [F]</span>
            </button>
          )}

          <button
            type="button"
            onClick={onResetRun}
            title="Restart Level (R)"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-slate-900 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-slate-900 text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-sky-300" />
            )}
          </button>
        </div>
      </div>

      {/* Live Action Combo Card */}
      {hud.combo >= 2 && hud.playMode !== 'ghost-replay' && (
        <div className="pointer-events-none fixed right-5 top-28 z-10 w-52 rounded-xl border border-amber-400/45 bg-[#080E1F]/92 px-3.5 py-2.5 shadow-xl">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wide text-amber-300">
              {comboTier}
            </span>
            <span className="font-display text-2xl font-bold tabular-nums text-white">
              {hud.combo}x
            </span>
          </div>
          {hud.comboLabel && (
            <div className="mt-0.5 text-[11px] font-medium text-cyan-300 truncate">
              {hud.comboLabel}
            </div>
          )}
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-75"
              style={{ width: `${Math.round(hud.comboTimeRatio * 100)}%` }}
            />
          </div>
        </div>
      )}

      {contextLost && (
        <div className="pointer-events-auto mx-auto rounded-xl border border-amber-400/40 bg-[#080E1F]/95 px-6 py-4 text-center shadow-2xl">
          <p className="font-display text-base font-bold text-amber-300">
            Graphics context paused — restoring 3D stage
          </p>
        </div>
      )}

      {/* Ghost Watch Replay Playback Controls Overlay */}
      {hud.playMode === 'ghost-replay' && (
        <div className="pointer-events-auto mx-auto mb-3 w-full max-w-xl rounded-2xl border border-cyan-400/45 bg-[#080E1F]/96 px-4 py-3 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-display font-bold text-cyan-300">
              <Ghost className="h-4 w-4" />
              <span>
                3D Ghost Replay · {hud.ghostRunnerName || 'Ghost'} (L{activeLevel})
              </span>
            </div>
            <span className="font-mono text-slate-300 tabular-nums">
              {formatTimer(hud.replayCurrentMs)} / {formatTimer(hud.replayDurationMs)}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(hud.replayProgressRatio * 1000)}
            onChange={(e) =>
              onReplayControl({ progressRatio: Number(e.target.value) / 1000 })
            }
            className="mt-2.5 w-full accent-cyan-400 cursor-pointer"
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onReplayControl({ paused: !hud.replayPaused })}
                className="flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
              >
                {hud.replayPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Play</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </>
                )}
              </button>
              {[0.5, 1, 2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onReplayControl({ speed: spd })}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-bold ${
                    hud.replaySpeed === spd
                      ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200'
                      : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {activeGhost && (
                <button
                  type="button"
                  onClick={() => onStartTimeAttack(activeGhost.levelNumber, activeGhost)}
                  className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/35"
                >
                  Race This Ghost
                </button>
              )}
              <button
                type="button"
                onClick={onExitReplay}
                className="rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Exit Replay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage Clear Modal */}
      {hud.state === 'cleared' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0A1124] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-sky-300">
                  Level {levelSpec.levelNumber} · {levelSpec.name}
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {hud.playMode === 'time-attack' ? 'Time Attack Finish!' : 'Stage Cleared!'}
                </h2>
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 font-display text-4xl font-bold text-amber-300">
                {hud.rank}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/10 py-4">
              <div>
                <div className="text-xs text-slate-400">Clear Time</div>
                <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-white">
                  {formatTimer(hud.elapsedMs)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Pink Orb</div>
                <div
                  className={`mt-0.5 font-display text-base font-bold ${
                    hud.pinkOrbFound ? 'text-pink-400' : 'text-slate-400'
                  }`}
                >
                  {hud.pinkOrbFound ? 'Collected ♥' : 'Missed'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Final Score</div>
                <div className="mt-0.5 font-display text-base font-bold tabular-nums text-amber-300">
                  {hud.score.toLocaleString()}
                </div>
              </div>
            </div>

            {hud.playMode === 'time-attack' && hud.ghostTargetTimeMs > 0 && (
              <div className="mt-3 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 text-xs">
                <span className="font-semibold text-cyan-200">
                  vs {hud.ghostRunnerName || 'Ghost'}:{' '}
                </span>
                <span
                  className={`font-mono font-bold ${
                    hud.elapsedMs <= hud.ghostTargetTimeMs
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }`}
                >
                  {formatSplitDelta(hud.elapsedMs - hud.ghostTargetTimeMs)} (Target{' '}
                  {formatTimer(hud.ghostTargetTimeMs)})
                </span>
              </div>
            )}

            {submissionNotice && (
              <div className="mt-2.5 rounded-lg border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
                {submissionNotice}
              </div>
            )}

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Orbs: {hud.dreamOrbs} / {hud.totalOrbs}
              </span>
              <span>
                Max Combo: {hud.maxComboInRun}x · Boxes: {hud.boxesBrokenInRun}
              </span>
              <span>
                Pink: {totalPinkFound}/20 · Emeralds: {totalEmeralds}/20
              </span>
            </div>

            {activeLevel === 20 && (
              <div className="mt-3 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300">
                Game Beaten! Debug Mode & Cheats are now UNLOCKED in the Command Dock!
              </div>
            )}

            {hud.bigRingUnlocked && hud.playMode === 'story' && (
              <button
                type="button"
                onClick={onEnterSpecialStage}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/60 bg-amber-500/20 px-4 py-3 font-display text-sm font-bold text-amber-300 transition-colors hover:bg-amber-500/35"
              >
                <Gem className="h-4 w-4 text-emerald-300" />
                <span>Enter Giant Big Ring → Special Stage!</span>
              </button>
            )}

            {localPbForActive && (
              <button
                type="button"
                onClick={() => onWatchReplay(localPbForActive)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-200 transition-colors hover:bg-cyan-500/30"
              >
                <Ghost className="h-4 w-4" />
                <span>
                  Watch Level {activeLevel} PB Ghost Replay (
                  {formatTimer(localPbForActive.timeMs)})
                </span>
              </button>
            )}

            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={onResetRun}
                className="flex-1 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
              >
                {hud.playMode === 'time-attack' ? 'Retry Time Attack' : 'Replay Level'}
              </button>
              {hud.playMode === 'time-attack' ? (
                <button
                  type="button"
                  onClick={onReturnToStory}
                  className="flex-1 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                >
                  Story Mode
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextLevel}
                  disabled={!canAdvanceNext && activeLevel < 20}
                  className="flex-1 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-50 whitespace-nowrap"
                >
                  {activeLevel >= 20 ? 'Play Level 1' : `Level ${activeLevel + 1}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Special Stage Cleared Modal */}
      {hud.state === 'special-cleared' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-emerald-400/40 bg-[#0A1124] p-6 shadow-2xl text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/20">
              <Gem className="h-7 w-7 text-emerald-300" />
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-white">
              Chaos Emerald Collected!
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Section Emeralds: {currentSectionEmeralds} / 5 · Total Emeralds: {totalEmeralds} / 20
            </p>
            {superUnlocked && (
              <div className="mt-3 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300">
                Super Sonic is UNLOCKED! Press [F] mid-run or pick Super Sonic in Heroes!
              </div>
            )}
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={onExitSpecialStage}
                className="flex-1 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                Return to Level {activeLevel}
              </button>
              <button
                type="button"
                onClick={nextLevel}
                className="flex-1 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
              >
                {activeLevel >= 20 ? 'Play Level 1' : `Level ${activeLevel + 1}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Special Stage Failed Modal */}
      {hud.state === 'special-failed' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-400/40 bg-[#0A1124] p-6 shadow-2xl text-center">
            <h2 className="font-display text-2xl font-bold text-rose-300">
              Special Stage Time Up!
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Dodge the red Spike Bombs and use Dash Pads to reach the Chaos Emerald before 45s runs out!
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={onExitSpecialStage}
                className="flex-1 rounded-lg border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                Exit to Level {activeLevel}
              </button>
              <button
                type="button"
                onClick={onEnterSpecialStage}
                className="flex-1 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
              >
                Retry Special Stage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Controls */}
      {hud.playMode !== 'ghost-replay' && (
        <div className="flex items-end justify-between px-4 pb-24 sm:hidden">
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5">
            <div />
            <button
              type="button"
              onPointerDown={() => onVirtualInput({ moveZ: -1 })}
              onPointerUp={() => onVirtualInput({ moveZ: 0 })}
              onPointerLeave={() => onVirtualInput({ moveZ: 0 })}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#080E1F]/85 text-sm font-bold text-white"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => onVirtualInput({ moveX: -1 })}
              onPointerUp={() => onVirtualInput({ moveX: 0 })}
              onPointerLeave={() => onVirtualInput({ moveX: 0 })}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#080E1F]/85 text-sm font-bold text-white"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => onVirtualInput({ moveZ: 1 })}
              onPointerUp={() => onVirtualInput({ moveZ: 0 })}
              onPointerLeave={() => onVirtualInput({ moveZ: 0 })}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#080E1F]/85 text-sm font-bold text-white"
            >
              ▼
            </button>
            <button
              type="button"
              onPointerDown={() => onVirtualInput({ moveX: 1 })}
              onPointerUp={() => onVirtualInput({ moveX: 0 })}
              onPointerLeave={() => onVirtualInput({ moveX: 0 })}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#080E1F]/85 text-sm font-bold text-white"
            >
              ▶
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2.5">
            <button
              type="button"
              onPointerDown={() => onVirtualInput({ boostHeld: true })}
              onPointerUp={() => onVirtualInput({ boostHeld: false })}
              onPointerLeave={() => onVirtualInput({ boostHeld: false })}
              className="flex h-12 px-4 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/25 font-display text-xs font-bold text-amber-200"
            >
              Boost
            </button>
            <button
              type="button"
              onPointerDown={() => onVirtualInput({ jumpPressed: true, jumpHeld: true })}
              onPointerUp={() => onVirtualInput({ jumpPressed: false, jumpHeld: false })}
              onPointerLeave={() => onVirtualInput({ jumpPressed: false, jumpHeld: false })}
              className="flex h-14 px-5 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/30 font-display text-sm font-bold text-white"
            >
              Jump
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="pointer-events-none flex flex-col items-center pb-4 px-3">
        <div
          className={`pointer-events-auto flex flex-col items-center transition-transform duration-200 ${
            dockCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
          }`}
          style={{ maxWidth: 'min(1120px, 96vw)', width: '100%' }}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#080E1F]/94 px-3.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Show Command Dock</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Dock</span>
              </>
            )}
          </button>

          <div className="w-full rounded-xl border border-white/12 bg-[#080E1F]/95 p-3 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setDockTab('team')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'team'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Heroes ({CHARACTER_ROSTER.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('levels')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'levels'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Levels ({progress.unlockedLevel}/20 · {totalEmeralds}◆)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('time-attack')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'time-attack'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-cyan-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  <span>Time Attack & Ghosts</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRenameDraft(progress.slotName);
                    setDockTab('save-data');
                  }}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'save-data'
                      ? 'bg-emerald-400 text-slate-950'
                      : hasUnsavedChanges
                      ? 'text-amber-300 hover:bg-white/5'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>
                    Save Data{hasUnsavedChanges ? ' *' : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('cutscenes')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'cutscenes'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>Cutscenes ({progress.unlockedCutscenes.length}/5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('achievements')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'achievements'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>
                    Achievements ({progress.unlockedAchievements.length}/{ACHIEVEMENT_LIST.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('debug')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'debug'
                      ? 'bg-emerald-400 text-slate-950'
                      : cheatsUnlocked
                      ? 'text-emerald-300 hover:bg-white/5 hover:text-white'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                >
                  {cheatsUnlocked ? (
                    <Bug className="h-3.5 w-3.5" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                  <span>Debug</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDockTab('controls')}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dockTab === 'controls'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  <span>Controls</span>
                </button>
              </div>
            </div>

            {dockTab === 'team' && (
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                {CHARACTER_ROSTER.map((char) => {
                  const locked = Boolean(char.requiresSuperUnlock && !superUnlocked);
                  const selected = char.id === activeChar;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      disabled={locked}
                      onClick={() => onSelectChar(char.id)}
                      className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        locked
                          ? 'cursor-not-allowed border-white/5 bg-slate-950/60 text-slate-500 opacity-70'
                          : selected
                          ? 'border-sky-400 bg-sky-500/15 text-white'
                          : 'border-white/10 bg-slate-900/75 text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold truncate">{char.name}</span>
                        {locked ? (
                          <Lock className="h-3 w-3 shrink-0 text-amber-400" />
                        ) : (
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: char.primaryColor }}
                          />
                        )}
                      </div>
                      <span className="mt-0.5 text-[10px] text-slate-400 whitespace-nowrap">
                        {locked
                          ? `Need 5 Emeralds (${totalEmeralds}/5)`
                          : `${char.abilityClass} · ${char.airSkillLabel}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {dockTab === 'levels' && (
              <div className="mt-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ERA_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setEraFilter(tab.id)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          eraFilter === tab.id
                            ? 'bg-white/15 text-white'
                            : 'bg-slate-900 text-slate-400 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                    <Gem className="h-3.5 w-3.5" />
                    <span>Section Emeralds: {sectionEmeralds} / 5</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                  {LEVEL_LIST.filter((l) => l.era === eraFilter).map((lvl) => {
                    const locked = lvl.levelNumber > progress.unlockedLevel;
                    const selected = lvl.levelNumber === activeLevel;
                    const rec = progress.records[`L${lvl.levelNumber}`];
                    return (
                      <button
                        key={lvl.levelNumber}
                        type="button"
                        disabled={locked}
                        onClick={() => onSelectLevel(lvl.levelNumber)}
                        className={`flex flex-col items-start rounded-lg border px-2.5 py-2 text-left transition-colors ${
                          locked
                            ? 'cursor-not-allowed border-white/5 bg-slate-950/60 text-slate-500 opacity-65'
                            : selected
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-white/10 bg-slate-900/75 text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="font-mono text-[11px] font-bold text-sky-300">
                            L{lvl.levelNumber}
                          </span>
                          <div className="flex items-center gap-1">
                            {locked && <Lock className="h-3 w-3 text-slate-500" />}
                            {rec?.emeraldEarned && (
                              <Gem className="h-3 w-3 text-emerald-400" />
                            )}
                            {rec?.pinkOrbFound && (
                              <Heart className="h-3 w-3 fill-pink-400 text-pink-300" />
                            )}
                            {rec?.cleared && (
                              <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-300">
                                <Trophy className="h-2.5 w-2.5" />
                                {rec.bestRank}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="mt-0.5 font-display text-xs font-bold line-clamp-1">
                          {lvl.name}
                        </span>
                        <span
                          className={`text-[10px] ${
                            lvl.isBossLevel && !locked
                              ? 'font-semibold text-rose-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {locked
                            ? `Clear L${lvl.levelNumber - 1} to unlock`
                            : lvl.isBossLevel
                            ? 'Boss Battle Level'
                            : 'Speed Stage'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TIME ATTACK LEADERBOARD & 3D GHOST REPLAY TAB */}
            {dockTab === 'time-attack' && (
              <div className="mt-2.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {LEVEL_LIST.map((lvl) => {
                      const unlocked = lvl.levelNumber <= progress.unlockedLevel;
                      const active = lvl.levelNumber === leaderboardLevel;
                      const hasGhost = Boolean(progress.timeAttackGhosts[`L${lvl.levelNumber}`]);
                      return (
                        <button
                          key={lvl.levelNumber}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onSelectLeaderboardLevel(lvl.levelNumber)}
                          title={
                            unlocked
                              ? `Level ${lvl.levelNumber}: ${lvl.name}`
                              : `Locked — Clear L${lvl.levelNumber - 1}`
                          }
                          className={`relative rounded px-2 py-1 font-mono text-[11px] font-bold transition-colors ${
                            !unlocked
                              ? 'cursor-not-allowed bg-slate-950 text-slate-600'
                              : active
                              ? 'bg-cyan-400 text-slate-950'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          L{lvl.levelNumber}
                          {unlocked && hasGhost && !active && (
                            <span className="ml-0.5 text-cyan-400">·</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleGhostEnabled}
                      className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                        ghostEnabled
                          ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                          : 'border-white/10 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <Ghost className="h-3.5 w-3.5" />
                      <span>3D Ghost: {ghostEnabled ? 'ON' : 'OFF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartTimeAttack(leaderboardLevel, localPbForLb)}
                      className="flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-300"
                    >
                      <Timer className="h-3.5 w-3.5" />
                      <span>Race L{leaderboardLevel} Time Attack</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
                  {/* Local / Personal Best Ghost Card */}
                  <div className="lg:col-span-4 rounded-lg border border-white/10 bg-slate-900/80 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-display font-bold text-white">
                        Level {leaderboardLevel} Personal Best
                      </span>
                      <span className="text-[11px] text-slate-400 truncate max-w-[140px]">
                        {LEVEL_LIST[leaderboardLevel - 1]?.name}
                      </span>
                    </div>

                    {localPbForLb ? (
                      <div className="mt-2 space-y-2">
                        <div className="flex items-baseline justify-between">
                          <span className="font-mono text-xl font-bold text-cyan-300 tabular-nums">
                            {formatTimer(localPbForLb.timeMs)}
                          </span>
                          <span className="text-xs font-bold text-amber-300">
                            Rank {localPbForLb.rank} ·{' '}
                            {CHARACTER_ROSTER.find((c) => c.id === localPbForLb.characterId)?.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {Math.floor(localPbForLb.ghostPacked.length / 6)} 3D Ghost keyframes saved
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => onStartTimeAttack(leaderboardLevel, localPbForLb)}
                            className="flex items-center gap-1 rounded bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-400"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>Race Ghost</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onWatchReplay(localPbForLb)}
                            className="flex items-center gap-1 rounded border border-cyan-400/50 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/30"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Watch Replay</span>
                          </button>
                          {user && (
                            <button
                              type="button"
                              onClick={() => onUploadLocalGhost(leaderboardLevel)}
                              className="flex items-center gap-1 rounded border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/30"
                            >
                              <Upload className="h-3 w-3" />
                              <span>Post PB</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-slate-400">
                        No Ghost recorded for Level {leaderboardLevel} yet. Click{' '}
                        <span className="text-cyan-300 font-semibold">Race L{leaderboardLevel} Time Attack</span>{' '}
                        and clear the goal to create your 3D Ghost!
                      </div>
                    )}
                  </div>

                  {/* Global Leaderboard Table */}
                  <div className="lg:col-span-8 rounded-lg border border-white/10 bg-slate-900/80 p-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-xs font-display font-bold text-white">
                        <Trophy className="h-4 w-4 text-amber-300" />
                        <span>Global Leaderboard · Level {leaderboardLevel}</span>
                      </div>
                      {user && (
                        <button
                          type="button"
                          onClick={onRefreshLeaderboard}
                          disabled={leaderboardLoading}
                          className="flex items-center gap-1 rounded border border-white/10 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${leaderboardLoading ? 'animate-spin' : ''}`}
                          />
                          <span>Refresh</span>
                        </button>
                      )}
                    </div>

                    {!user ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-2.5 text-xs">
                        <span className="text-slate-200">
                          Sign in with Google to view Global Time Attack rankings and race other players&apos; 3D Ghosts!
                        </span>
                        <button
                          type="button"
                          onClick={onSignInGoogle}
                          disabled={authLoading}
                          className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-sky-400"
                        >
                          <Cloud className="h-3.5 w-3.5" />
                          <span>Sign in with Google</span>
                        </button>
                      </div>
                    ) : leaderboardError ? (
                      <div className="text-xs text-rose-300">{leaderboardError}</div>
                    ) : leaderboardRows.length === 0 ? (
                      <div className="py-3 text-xs text-slate-400">
                        {leaderboardLoading
                          ? 'Loading leaderboard times...'
                          : `No global runs submitted for Level ${leaderboardLevel} yet. Be the first!`}
                      </div>
                    ) : (
                      <div className="max-h-36 overflow-y-auto pr-1 space-y-1">
                        {leaderboardRows.map((row, idx) => {
                          const ghostObj = handleEntryToGhost(row);
                          const charName =
                            CHARACTER_ROSTER.find((c) => c.id === row.characterId)?.name ??
                            row.characterId;
                          const isMe = row.ownerId === user.uid;
                          return (
                            <div
                              key={row.entryId}
                              className={`flex flex-wrap items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-xs ${
                                isMe
                                  ? 'border-cyan-400/50 bg-cyan-500/10'
                                  : 'border-white/5 bg-slate-950/60'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="w-5 font-mono text-[11px] font-bold text-amber-300">
                                  #{idx + 1}
                                </span>
                                <span className="font-semibold text-white truncate max-w-[120px]">
                                  {row.displayName}
                                </span>
                                <span className="text-[11px] text-slate-400">{charName}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-cyan-300 tabular-nums">
                                  {formatTimer(row.timeMs)}
                                </span>
                                <span className="font-bold text-amber-300">{row.rank}</span>
                                {row.ghostPacked.length >= 6 && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onStartTimeAttack(row.levelNumber, ghostObj)
                                      }
                                      className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-200 hover:bg-sky-500/35"
                                    >
                                      Race
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onWatchReplay(ghostObj)}
                                      className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-200 hover:bg-cyan-500/35"
                                    >
                                      Watch
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* SAVE DATA MODE, MULTI-SLOT & CLOUD SYNC TAB */}
            {dockTab === 'save-data' && (
              <div className="mt-2.5 space-y-2.5">
                {/* Save Mode & Action Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/80 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-300">Save Mode:</span>
                    <button
                      type="button"
                      onClick={() => onSetSaveMode('auto')}
                      className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                        progress.saveMode === 'auto'
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      Auto-Save
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetSaveMode('manual')}
                      className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                        progress.saveMode === 'manual'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      Manual Save Mode
                    </button>
                    <span className="text-[11px] text-slate-400">{saveNotice}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onManualSaveNow}
                      className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Data Now</span>
                    </button>
                    {hasUnsavedChanges && (
                      <button
                        type="button"
                        onClick={onRevertUnsaved}
                        className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/30"
                      >
                        Revert Unsaved
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onExportSave}
                      className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Import JSON</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </div>
                </div>

                {importError && (
                  <div className="rounded border border-rose-400/40 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
                    {importError}
                  </div>
                )}

                {/* 3 Local Save Slots + Slot Rename + Cloud Sync */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(['slot1', 'slot2', 'slot3'] as SaveSlotId[]).map((sid) => {
                    const slotData = sid === activeSlotId ? progress : savedSlots[sid];
                    const cloudMeta = cloudSlots[sid];
                    const active = sid === activeSlotId;
                    const emeralds = Object.values(slotData.records).filter(
                      (r) => r.emeraldEarned
                    ).length;
                    const ghosts = Object.keys(slotData.timeAttackGhosts).length;

                    return (
                      <div
                        key={sid}
                        className={`rounded-lg border p-2.5 text-xs ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/10'
                            : 'border-white/10 bg-slate-900/75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-display font-bold text-white">
                            <HardDrive className="h-3.5 w-3.5 text-emerald-300" />
                            <span>{slotData.slotName}</span>
                          </div>
                          <span className="font-mono text-[10px] text-sky-300">
                            L{slotData.unlockedLevel}/20 · {emeralds}◆ · {ghosts} Ghosts
                          </span>
                        </div>

                        {active && (
                          <div className="mt-1.5 flex items-center gap-1">
                            <input
                              type="text"
                              value={renameDraft}
                              maxLength={40}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              className="w-full rounded border border-white/15 bg-slate-950 px-2 py-1 text-[11px] text-white"
                              placeholder="Slot name"
                            />
                            <button
                              type="button"
                              onClick={() => onRenameSlot(renameDraft)}
                              className="rounded bg-white/10 px-2 py-1 text-[10px] font-bold text-white hover:bg-white/20"
                            >
                              Rename
                            </button>
                          </div>
                        )}

                        <div className="mt-1.5 text-[10px] text-slate-400">
                          Saved: {new Date(slotData.updatedAtMs).toLocaleString()}
                          {cloudMeta && ` · Cloud: L${cloudMeta.unlockedLevel}/20`}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1">
                          {!active ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRenameDraft(slotData.slotName);
                                onSwitchSlot(sid);
                              }}
                              className="rounded bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-400"
                            >
                              Load Slot
                            </button>
                          ) : (
                            <span className="rounded bg-emerald-500/25 px-2 py-1 text-[10px] font-bold text-emerald-200">
                              Active File
                            </span>
                          )}

                          {user && cloudMeta && (
                            <button
                              type="button"
                              onClick={() => onPullCloudSlot(sid)}
                              className="rounded border border-sky-400/40 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200 hover:bg-sky-500/30"
                            >
                              Pull Cloud
                            </button>
                          )}

                          {confirmResetSlot === sid ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onResetSlot(sid);
                                  setConfirmResetSlot(null);
                                }}
                                className="rounded bg-rose-500 px-2 py-1 text-[10px] font-bold text-white"
                              >
                                Confirm Clear
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmResetSlot(null)}
                                className="rounded bg-slate-800 px-2 py-1 text-[10px] text-slate-300"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmResetSlot(sid)}
                              className="ml-auto flex items-center gap-1 rounded border border-white/10 bg-slate-950 px-2 py-1 text-[10px] text-slate-400 hover:text-rose-300"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Clear</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Google Cloud Save Sync Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/80 px-3 py-2 text-xs">
                  {user ? (
                    <>
                      <div className="flex items-center gap-2">
                        <Cloud className="h-4 w-4 text-emerald-300" />
                        <span className="font-semibold text-white">
                          Cloud Account: {user.displayName || user.email}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          (
                          {syncStatus === 'saving'
                            ? 'Syncing...'
                            : syncStatus === 'error'
                            ? 'Sync issue'
                            : 'Cloud Connected'}
                          )
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onPushCloudSlot}
                          className="flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-400"
                        >
                          <Upload className="h-3 w-3" />
                          <span>Push {progress.slotName} to Cloud</span>
                        </button>
                        <button
                          type="button"
                          onClick={onSignOut}
                          className="flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
                        >
                          <LogOut className="h-3 w-3" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-slate-300">
                        <Cloud className="h-4 w-4 text-sky-400" />
                        <span>
                          Sign in with Google to back up your 3 Save Slots & Ghosts across devices.
                        </span>
                        {authError && <span className="text-rose-300">{authError}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        disabled={authLoading}
                        className="rounded-lg bg-sky-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-sky-400"
                      >
                        Sign in with Google
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {dockTab === 'cutscenes' && (
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-5">
                {(Object.keys(CUTSCENES) as CutsceneId[]).map((id) => {
                  const cs = CUTSCENES[id];
                  const unlocked = progress.unlockedCutscenes.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onPlayCutscene(id)}
                      className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                        unlocked
                          ? 'border-white/10 bg-slate-900/80 hover:border-sky-400/60 hover:bg-sky-500/10'
                          : 'cursor-not-allowed border-white/5 bg-slate-950/60 opacity-65'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold text-white line-clamp-1">
                          {cs.title}
                        </span>
                        {!unlocked && <Lock className="h-3 w-3 shrink-0 text-slate-400" />}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400 line-clamp-1">
                        {unlocked ? cs.subtitle : cs.unlockHint}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {dockTab === 'achievements' && (
              <div className="mt-2.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-amber-300">
                      {earnedAchievementPoints} / {totalAchievementPoints} G
                    </span>
                    <span className="text-slate-400">
                      Unlocked: {progress.unlockedAchievements.length} / {ACHIEVEMENT_LIST.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-300">
                    <span>Best Combo: {progress.bestCombo}x</span>
                    <span>Boxes Broken: {progress.totalBoxesBroken}</span>
                  </div>
                </div>
                <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {ACHIEVEMENT_LIST.map((ach) => {
                    const unlocked = progress.unlockedAchievements.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 ${
                          unlocked
                            ? 'border-amber-400/45 bg-amber-500/10'
                            : 'border-white/10 bg-slate-900/65 opacity-75'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {unlocked ? (
                            <CheckCircle2 className="h-4 w-4 text-amber-300" />
                          ) : (
                            <Lock className="h-4 w-4 text-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`font-display text-xs font-bold truncate ${
                                unlocked ? 'text-white' : 'text-slate-300'
                              }`}
                            >
                              {ach.title}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] font-bold text-amber-300">
                              {ach.points}G
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                            {ach.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {dockTab === 'debug' && (
              <div className="mt-2.5">
                {!cheatsUnlocked ? (
                  <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-slate-950/75 px-4 py-3 text-xs text-slate-300">
                    <Lock className="h-5 w-5 shrink-0 text-amber-400" />
                    <div>
                      <div className="font-display font-bold text-white">
                        Debug Mode & Cheats Locked
                      </div>
                      <p className="mt-0.5 text-slate-400">
                        Beat Level 20 Final Boss (CinoS & Dr. Eggman Finale) to unlock Debug Free-Fly Mode, the Item Spawner, and Cheat Toggles. Time Attack automatically disables cheats for fair leaderboards!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { key: 'debugMode', label: 'Debug Free-Fly [G]' },
                          { key: 'infiniteRings', label: 'Infinite Rings (999)' },
                          { key: 'moonGravity', label: 'Moon Gravity' },
                          { key: 'hyperSpeed', label: 'Hyper Mach Speed' },
                          { key: 'godMode', label: 'God Mode' },
                        ] as const
                      ).map((item) => {
                        const on = cheatFlags[item.key];
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => onToggleCheat(item.key)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              on
                                ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                                : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25 hover:text-white'
                            }`}
                          >
                            {item.label}: {on ? 'ON' : 'OFF'}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={onForceTransformSuper}
                        className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/35 whitespace-nowrap"
                      >
                        Instant Super Sonic
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="flex items-center gap-1 font-semibold text-slate-400 pr-1">
                        <Wrench className="h-3.5 w-3.5 text-emerald-400" />
                        Spawner:
                      </span>
                      <button
                        type="button"
                        onClick={() => onDebugSpawn('rings')}
                        className="rounded-md border border-white/10 bg-slate-900 px-2.5 py-1 font-medium text-amber-300 hover:border-amber-400/50 whitespace-nowrap"
                      >
                        +5 Rings [C]
                      </button>
                      {(
                        [
                          { kind: 'super-rings', label: 'Box: Super Rings' },
                          { kind: 'shield', label: 'Box: Shield' },
                          { kind: 'magnet', label: 'Box: Magnet' },
                          { kind: 'speed-shoes', label: 'Box: Speed Shoes' },
                          { kind: 'invincible', label: 'Box: Invincible' },
                        ] as const
                      ).map((box) => (
                        <button
                          key={box.kind}
                          type="button"
                          onClick={() => onDebugSpawn(box.kind)}
                          className="rounded-md border border-white/10 bg-slate-900 px-2.5 py-1 font-medium text-sky-300 hover:border-sky-400/50 whitespace-nowrap"
                        >
                          {box.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {dockTab === 'controls' && (
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs text-slate-300">
                <div className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <Zap className="h-3.5 w-3.5 text-sky-400" />
                    <span>Movement & Combat</span>
                  </div>
                  <p className="mt-1 text-slate-400">
                    Move with WASD/Arrows, Jump & Homing Attack with Space, Boost with Shift, Super Sonic with [F], and Restart run with [R].
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2">
                  <div className="font-semibold text-white">Time Attack & 3D Ghosts</div>
                  <p className="mt-1 text-slate-400">
                    Open Time Attack & Ghosts to race your Personal Best or Global Leaderboard Ghosts on any unlocked level, or watch replays with speed/scrubbing controls.
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-slate-900/70 px-3 py-2">
                  <div className="font-semibold text-white">Save Data & Cloud Sync</div>
                  <p className="mt-1 text-slate-400">
                    Use 3 save files with Auto-Save or Manual Save Mode, JSON export/import backups, plus Google Cloud Save sync across devices.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
