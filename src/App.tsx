import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Film, Gem, HardDrive, Lock, Play, Sparkles, Timer } from 'lucide-react';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameHud } from './components/GameHud';
import { SonicEngine, type VirtualInputs } from './game/SonicEngine';
import { dreamAudio } from './game/audio';
import {
  auth,
  deleteCloudSlot,
  fetchLevelLeaderboard,
  loadCloudSaveSlots,
  loadUserGhostsCloud,
  onAuthStateChanged,
  saveCloudSlot,
  saveUserGhostCloud,
  signInWithGoogle,
  signOutUser,
  submitLeaderboardRun,
  type CloudSaveSummary,
  type User,
} from './firebase';
import {
  createBlankSlot,
  exportSlotJson,
  importSlotJson,
  loadActiveSlotId,
  loadAllSlotsLocal,
  readSlotsFromIdb,
  sanitizeProgress,
  saveActiveSlotId,
  saveAllSlotsLocally,
  saveSlotLocally,
} from './game/saveSystem';
import {
  ACHIEVEMENT_LIST,
  CHARACTER_ROSTER,
  CUTSCENES,
  LEVEL_LIST,
  type AchievementDef,
  type AchievementId,
  type CharacterId,
  type CheatFlags,
  type CutsceneId,
  type GhostReplayData,
  type HudSnapshot,
  type LeaderboardEntryRecord,
  type PlayMode,
  type PowerUpType,
  type SaveMode,
  type SaveProgress,
  type SaveSlotId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  state: 'playing',
  playMode: 'story',
  rings: 0,
  dreamOrbs: 0,
  totalOrbs: 5,
  pinkOrbFound: false,
  bigRingUnlocked: false,
  enteredBigRing: false,
  speedKmh: 0,
  elapsedMs: 0,
  specialTimeLeftMs: 0,
  score: 0,
  combo: 0,
  comboLabel: '',
  comboTimeRatio: 0,
  maxComboInRun: 0,
  boxesBrokenInRun: 0,
  lastPowerUpLabel: '',
  powerUps: {
    hasShield: false,
    magnetMs: 0,
    speedShoesMs: 0,
    invincibleMs: 0,
  },
  debug: {
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    grounded: true,
  },
  ghostActive: false,
  ghostRunnerName: '',
  ghostTargetTimeMs: 0,
  ghostDeltaMs: null,
  replayPaused: false,
  replaySpeed: 1,
  replayProgressRatio: 0,
  replayCurrentMs: 0,
  replayDurationMs: 0,
  stamina: 100,
  isBoosting: false,
  isGrinding: false,
  isAirSkillActive: false,
  isSuperActive: false,
  boss: { active: false, name: '', hp: 0, maxHp: 0, defeated: true },
  lockOn: { visible: false, x: 50, y: 50, label: '' },
  rank: 'C',
  enemiesDefeated: 0,
};

function GameApp() {
  const initialData = useMemo(() => {
    const slotId = loadActiveSlotId();
    const allSlots = loadAllSlotsLocal();
    return { slotId, allSlots, active: allSlots[slotId] };
  }, []);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SonicEngine | null>(null);

  const [savedSlots, setSavedSlots] = useState<Record<SaveSlotId, SaveProgress>>(
    initialData.allSlots
  );
  const [activeSlotId, setActiveSlotId] = useState<SaveSlotId>(initialData.slotId);
  const [progress, setProgress] = useState<SaveProgress>(initialData.active);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string>('Save Data Ready');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const [activeLevel, setActiveLevel] = useState<number>(initialData.active.lastLevel);
  const [activeChar, setActiveChar] = useState<CharacterId>(initialData.active.lastChar);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [started, setStarted] = useState(false);

  // Auth & Cloud Save state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string>('');
  const [cloudSlots, setCloudSlots] = useState<Partial<Record<SaveSlotId, CloudSaveSummary>>>({});
  const [cloudGhosts, setCloudGhosts] = useState<Record<string, GhostReplayData>>({});

  // Time Attack & Ghost Replay state
  const [playMode, setPlayMode] = useState<PlayMode>('story');
  const [ghostEnabled, setGhostEnabled] = useState(true);
  const [activeGhost, setActiveGhost] = useState<GhostReplayData | null>(null);
  const [leaderboardLevel, setLeaderboardLevel] = useState<number>(initialData.active.lastLevel);
  const [leaderboardRows, setLeaderboardRows] = useState<LeaderboardEntryRecord[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string>('');
  const [submissionNotice, setSubmissionNotice] = useState<string>('');

  const [activeCutscene, setActiveCutscene] = useState<CutsceneId | null>(null);
  const [cutsceneBeatIdx, setCutsceneBeatIdx] = useState(0);
  const [recentAchievement, setRecentAchievement] = useState<AchievementDef | null>(null);
  const [cheatFlags, setCheatFlags] = useState<CheatFlags>({
    debugMode: false,
    infiniteRings: false,
    moonGravity: false,
    hyperSpeed: false,
    godMode: false,
  });

  const activeLevelRef = useRef(activeLevel);
  const activeCharRef = useRef(activeChar);
  const playModeRef = useRef(playMode);
  const userRef = useRef(user);
  const progressRef = useRef(progress);
  const handledStageClearRef = useRef(false);
  const handledSpecialClearRef = useRef(false);
  const prevBoxesInRunRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const cloudDebounceRef = useRef<number | null>(null);

  activeLevelRef.current = activeLevel;
  activeCharRef.current = activeChar;
  playModeRef.current = playMode;
  userRef.current = user;
  progressRef.current = progress;

  const totalEmeralds = useMemo(
    () => Object.values(progress.records).filter((r) => r.emeraldEarned).length,
    [progress.records]
  );
  const superUnlocked = totalEmeralds >= 5;
  const cheatsUnlocked = Boolean(progress.gameBeaten || progress.records['L20']?.cleared);

  const persistProgress = useCallback(
    (next: SaveProgress, forceSave = false) => {
      const sanitized = sanitizeProgress(
        { ...next, updatedAtMs: Date.now() },
        next.slotId
      );
      setProgress(sanitized);

      if (sanitized.saveMode === 'manual' && !forceSave) {
        setHasUnsavedChanges(true);
        setSaveNotice('Manual Mode · Unsaved changes');
        return;
      }

      const res = saveSlotLocally(sanitized);
      setSavedSlots(res.slots);
      setHasUnsavedChanges(false);
      setSaveNotice(
        res.ok
          ? `Saved ${sanitized.slotName} locally at ${new Date().toLocaleTimeString()}`
          : `Saved to IndexedDB (${res.error || 'local backup'})`
      );

      const currentUser = userRef.current;
      if (currentUser && currentUser.emailVerified) {
        if (cloudDebounceRef.current !== null) {
          clearTimeout(cloudDebounceRef.current);
        }
        setSyncStatus('saving');
        cloudDebounceRef.current = window.setTimeout(async () => {
          try {
            await saveCloudSlot(currentUser.uid, sanitized);
            setSyncStatus('saved');
            setCloudSlots((prev) => ({
              ...prev,
              [sanitized.slotId]: {
                slotId: sanitized.slotId,
                slotName: sanitized.slotName,
                saveMode: sanitized.saveMode,
                unlockedLevel: sanitized.unlockedLevel,
                lastLevel: sanitized.lastLevel,
                lastChar: sanitized.lastChar,
                gameBeaten: sanitized.gameBeaten,
                totalBoxesBroken: sanitized.totalBoxesBroken,
                bestCombo: sanitized.bestCombo,
                unlockedCutscenes: sanitized.unlockedCutscenes,
                unlockedAchievements: sanitized.unlockedAchievements,
                records: sanitized.records,
                updatedAtMs: Date.now(),
              },
            }));
          } catch (err) {
            console.error(err);
            setSyncStatus('error');
          }
        }, forceSave ? 50 : 1200);
      }
    },
    []
  );

  // Hydrate newer backups from IndexedDB on initial mount
  useEffect(() => {
    let active = true;
    void readSlotsFromIdb().then((idbSlots) => {
      if (!active || !idbSlots) return;
      setSavedSlots((prev) => {
        const merged: Record<SaveSlotId, SaveProgress> = { ...prev };
        let changed = false;
        for (const id of ['slot1', 'slot2', 'slot3'] as SaveSlotId[]) {
          if (idbSlots[id].updatedAtMs > prev[id].updatedAtMs) {
            merged[id] = idbSlots[id];
            changed = true;
          }
        }
        if (changed) {
          saveAllSlotsLocally(merged);
          const cur = merged[activeSlotId];
          setProgress(cur);
          setActiveLevel(cur.lastLevel);
          setActiveChar(cur.lastChar);
          engineRef.current?.loadLevel(cur.lastLevel);
          engineRef.current?.loadCharacter(cur.lastChar);
        }
        return changed ? merged : prev;
      });
    });
    return () => {
      active = false;
    };
  }, [activeSlotId]);

  // Listen for Firebase Auth state and load Cloud Saves + Cloud Personal Ghosts
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) {
        setCloudSlots({});
        setCloudGhosts({});
        setLeaderboardRows([]);
        setSyncStatus('idle');
        return;
      }

      try {
        const [cSlots, cGhosts] = await Promise.all([
          loadCloudSaveSlots(u.uid),
          loadUserGhostsCloud(u.uid, u.displayName || 'You (Cloud PB)'),
        ]);
        setCloudSlots(cSlots);
        setCloudGhosts(cGhosts);
        setSyncStatus('saved');

        // Merge any faster cloud PB ghosts into current slot's ghost cache cleanly
        if (Object.keys(cGhosts).length > 0) {
          setProgress((prev) => {
            const nextGhosts = { ...prev.timeAttackGhosts };
            let updatedAny = false;
            for (const [k, g] of Object.entries(cGhosts)) {
              const localG = nextGhosts[k];
              if (!localG || g.timeMs < localG.timeMs) {
                nextGhosts[k] = g;
                updatedAny = true;
              }
            }
            if (!updatedAny) return prev;
            const merged = { ...prev, timeAttackGhosts: nextGhosts };
            if (merged.saveMode === 'auto') {
              saveSlotLocally(merged);
            }
            return merged;
          });
        }
      } catch (err) {
        console.error('Cloud load error:', err);
        setSyncStatus('error');
      }
    });
    return unsub;
  }, []);

  const refreshLeaderboard = useCallback(async (lvl: number) => {
    const currentUser = userRef.current;
    if (!currentUser) {
      setLeaderboardRows([]);
      setLeaderboardError('');
      return;
    }
    setLeaderboardLoading(true);
    setLeaderboardError('');
    try {
      const rows = await fetchLevelLeaderboard(lvl);
      setLeaderboardRows(rows);
    } catch (err) {
      console.error(err);
      setLeaderboardError('Could not load Global Leaderboard right now.');
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void refreshLeaderboard(leaderboardLevel);
    }
  }, [user, leaderboardLevel, refreshLeaderboard]);

  useEffect(() => {
    engineRef.current?.setSuperUnlocked(superUnlocked);
  }, [superUnlocked]);

  useEffect(() => {
    engineRef.current?.setCheatsUnlocked(cheatsUnlocked);
  }, [cheatsUnlocked]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      if (cloudDebounceRef.current !== null) clearTimeout(cloudDebounceRef.current);
    };
  }, []);

  const showAchievementToast = useCallback((id: AchievementId) => {
    const def = ACHIEVEMENT_LIST.find((a) => a.id === id);
    if (!def) return;
    setRecentAchievement(def);
    dreamAudio.playAchievement();
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setRecentAchievement(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  const grantAchievements = useCallback(
    (ids: AchievementId[]) => {
      if (ids.length === 0) return;
      const prev = progressRef.current;
      const existing = new Set(prev.unlockedAchievements);
      const newlyAdded: AchievementId[] = [];
      for (const id of ids) {
        if (!existing.has(id)) {
          existing.add(id);
          newlyAdded.push(id);
        }
      }
      if (newlyAdded.length === 0) return;
      persistProgress({
        ...prev,
        unlockedAchievements: Array.from(existing),
      });
      showAchievementToast(newlyAdded[0]);
    },
    [persistProgress, showAchievementToast]
  );

  const triggerCutscene = useCallback((id: CutsceneId) => {
    setActiveCutscene(id);
    setCutsceneBeatIdx(0);
    const script = CUTSCENES[id];
    engineRef.current?.setCutsceneState(true, id, script.beats[0]);
  }, []);

  const handlePlayCutscene = useCallback(
    (id: CutsceneId) => {
      if (!progress.unlockedCutscenes.includes(id)) return;
      dreamAudio.playUiConfirm();
      triggerCutscene(id);
    },
    [progress.unlockedCutscenes, triggerCutscene]
  );

  const handleCutsceneNext = useCallback(() => {
    if (!activeCutscene) return;
    const script = CUTSCENES[activeCutscene];
    const nextIdx = cutsceneBeatIdx + 1;
    if (nextIdx >= script.beats.length) {
      setActiveCutscene(null);
      engineRef.current?.setCutsceneState(false, null, null);
      return;
    }
    setCutsceneBeatIdx(nextIdx);
    engineRef.current?.setCutsceneState(true, activeCutscene, script.beats[nextIdx]);
  }, [activeCutscene, cutsceneBeatIdx]);

  const handleCutsceneClose = useCallback(() => {
    setActiveCutscene(null);
    engineRef.current?.setCutsceneState(false, null, null);
  }, []);

  // Save records, unlock next level & cutscenes, Big Ring Special Stage, AND Time Attack Ghost / Leaderboard
  useEffect(() => {
    if (hud.state === 'playing') {
      handledStageClearRef.current = false;
      handledSpecialClearRef.current = false;
      return;
    }
    if (hud.state === 'special-stage') {
      handledSpecialClearRef.current = false;
      return;
    }

    const justClearedStage = hud.state === 'cleared' && !handledStageClearRef.current;
    const justClearedSpecial = hud.state === 'special-cleared' && !handledSpecialClearRef.current;
    if (!justClearedStage && !justClearedSpecial) return;

    if (justClearedStage) handledStageClearRef.current = true;
    if (justClearedSpecial) handledSpecialClearRef.current = true;

    const lvl = activeLevelRef.current;
    const char = activeCharRef.current;
    const mode = playModeRef.current;
    const key = `L${lvl}`;
    const rankOrder: Record<string, number> = { S: 4, A: 3, B: 2, C: 1 };

    let earnedCutscene: CutsceneId | null = null;
    if (justClearedStage) {
      if (char === 'sonica' && hud.pinkOrbFound) {
        earnedCutscene = 'sonica-secret';
      } else if (lvl === 5) {
        earnedCutscene = 'metal-cinos';
      } else if (lvl === 10) {
        earnedCutscene = 'shadow-knuckles';
      } else if (lvl === 20) {
        earnedCutscene = 'eggman-finale';
      }
    }

    const earnedAchievements: AchievementId[] = [];
    if (justClearedStage) {
      if (char === 'sonica' && hud.pinkOrbFound) earnedAchievements.push('pink-orb-sonica');
      if (lvl === 5) earnedAchievements.push('boss-cinos');
      if (lvl === 10) earnedAchievements.push('boss-titan');
      if (lvl === 15) earnedAchievements.push('boss-overcharged');
      if (lvl === 20) earnedAchievements.push('game-beaten');
    }

    const prev = progressRef.current;
    const existing = prev.records[key];
    const nextRecords = { ...prev.records };

    let newPbGhost: GhostReplayData | null = null;
    const nextGhosts = { ...prev.timeAttackGhosts };

    if (justClearedStage) {
      const betterRank =
        !existing || rankOrder[hud.rank] > rankOrder[existing.bestRank]
          ? hud.rank
          : existing.bestRank;
      const betterTime = !existing
        ? hud.elapsedMs
        : Math.min(existing.bestTimeMs, hud.elapsedMs);
      const betterScore = !existing ? hud.score : Math.max(existing.bestScore, hud.score);
      nextRecords[key] = {
        bestTimeMs: betterTime,
        bestRank: betterRank,
        bestScore: betterScore,
        pinkOrbFound: Boolean(existing?.pinkOrbFound || hud.pinkOrbFound),
        emeraldEarned: Boolean(existing?.emeraldEarned),
        cleared: true,
      };

      const packed = engineRef.current?.getLastCompletedGhostPacked() ?? [];
      if (packed.length >= 6) {
        const existingGhost = nextGhosts[key];
        const runnerName = userRef.current?.displayName || 'You (PB)';
        const candidateGhost: GhostReplayData = {
          id: `local-pb-${key}`,
          levelNumber: lvl,
          characterId: char,
          runnerName,
          timeMs: Math.round(hud.elapsedMs),
          score: Math.round(hud.score),
          rank: hud.rank,
          ghostPacked: packed,
          source: 'local-pb',
          updatedAtMs: Date.now(),
        };
        if (!existingGhost || candidateGhost.timeMs < existingGhost.timeMs) {
          nextGhosts[key] = candidateGhost;
          newPbGhost = candidateGhost;
          // Auto-load faster PB ghost if racing Time Attack with no external ghost selected
          if (mode === 'time-attack' && (!activeGhost || activeGhost.source === 'local-pb')) {
            setActiveGhost(candidateGhost);
            engineRef.current?.setGhostReplay(candidateGhost, ghostEnabled);
          }
        }
      }
    } else if (justClearedSpecial) {
      nextRecords[key] = {
        bestTimeMs: existing?.bestTimeMs ?? 65000,
        bestRank: existing?.bestRank ?? 'A',
        bestScore: Math.max(existing?.bestScore ?? 0, hud.score),
        pinkOrbFound: Boolean(existing?.pinkOrbFound),
        emeraldEarned: true,
        cleared: Boolean(existing?.cleared),
      };
    }

    const unlockedSet = new Set<CutsceneId>(prev.unlockedCutscenes);
    if (earnedCutscene) unlockedSet.add(earnedCutscene);

    let firstNewClearAch: AchievementId | null = null;
    const achSet = new Set<AchievementId>(prev.unlockedAchievements);
    for (const aId of earnedAchievements) {
      if (!achSet.has(aId)) {
        achSet.add(aId);
        if (!firstNewClearAch) firstNewClearAch = aId;
      }
    }

    const nextUnlockedLevel = justClearedStage
      ? Math.max(prev.unlockedLevel, Math.min(20, lvl + 1))
      : prev.unlockedLevel;

    persistProgress({
      ...prev,
      lastLevel: lvl,
      lastChar: char,
      unlockedLevel: nextUnlockedLevel,
      unlockedCutscenes: Array.from(unlockedSet),
      unlockedAchievements: Array.from(achSet),
      gameBeaten: Boolean(prev.gameBeaten || (justClearedStage && lvl === 20)),
      bestCombo: Math.max(prev.bestCombo, hud.maxComboInRun),
      records: nextRecords,
      timeAttackGhosts: nextGhosts,
    });

    if (firstNewClearAch) {
      showAchievementToast(firstNewClearAch);
    }

    // Submit Time Attack run + ghost to Firebase if signed in
    if (justClearedStage && mode === 'time-attack') {
      const currentUser = userRef.current;
      const packed = engineRef.current?.getLastCompletedGhostPacked() ?? [];
      if (currentUser && currentUser.emailVerified && packed.length >= 6) {
        const ghostToUpload: GhostReplayData = newPbGhost ?? {
          id: `ta-${key}`,
          levelNumber: lvl,
          characterId: char,
          runnerName: currentUser.displayName || 'Speedster',
          timeMs: Math.round(hud.elapsedMs),
          score: Math.round(hud.score),
          rank: hud.rank,
          ghostPacked: packed,
          source: 'cloud-pb',
          updatedAtMs: Date.now(),
        };
        setSubmissionNotice('Submitting Time Attack & Ghost to Global Leaderboard...');
        void Promise.all([
          saveUserGhostCloud(currentUser.uid, ghostToUpload),
          submitLeaderboardRun(
            currentUser.uid,
            currentUser.displayName || 'Speedster',
            ghostToUpload
          ),
        ])
          .then(([, status]) => {
            setSubmissionNotice(
              status === 'created'
                ? 'Posted to Global Leaderboard!'
                : status === 'improved'
                ? 'New Global Personal Best uploaded!'
                : 'Completed! Existing faster Global PB kept.'
            );
            setCloudGhosts((prevG) => {
              const ex = prevG[key];
              if (!ex || ghostToUpload.timeMs <= ex.timeMs) {
                return { ...prevG, [key]: { ...ghostToUpload, source: 'cloud-pb' } };
              }
              return prevG;
            });
            setLeaderboardLevel(lvl);
            void refreshLeaderboard(lvl);
          })
          .catch((err) => {
            console.error(err);
            setSubmissionNotice('Saved locally; cloud leaderboard upload failed.');
          });
      } else if (!currentUser) {
        setSubmissionNotice('Ghost saved locally! Sign in with Google to post to Global Leaderboard.');
      }
    }

    if (justClearedStage && hud.enteredBigRing && mode === 'story') {
      engineRef.current?.startSpecialStage(lvl);
    } else if (earnedCutscene && mode === 'story') {
      triggerCutscene(earnedCutscene);
    }
  }, [
    hud.state,
    hud.rank,
    hud.elapsedMs,
    hud.score,
    hud.pinkOrbFound,
    hud.enteredBigRing,
    hud.maxComboInRun,
    activeGhost,
    ghostEnabled,
    persistProgress,
    refreshLeaderboard,
    showAchievementToast,
    triggerCutscene,
  ]);

  // Live Achievement & Run Stats Tracking (Unlocks anytime, WITHOUT beating the game!)
  useEffect(() => {
    if (hud.playMode === 'ghost-replay') return;

    if (hud.boxesBrokenInRun < prevBoxesInRunRef.current) {
      prevBoxesInRunRef.current = hud.boxesBrokenInRun;
    } else if (hud.boxesBrokenInRun > prevBoxesInRunRef.current) {
      const delta = hud.boxesBrokenInRun - prevBoxesInRunRef.current;
      prevBoxesInRunRef.current = hud.boxesBrokenInRun;
      const prev = progressRef.current;
      persistProgress({ ...prev, totalBoxesBroken: prev.totalBoxesBroken + delta });
    }

    if (hud.maxComboInRun > progress.bestCombo) {
      const prev = progressRef.current;
      if (hud.maxComboInRun > prev.bestCombo) {
        persistProgress({ ...prev, bestCombo: hud.maxComboInRun });
      }
    }

    const candidates: AchievementId[] = [];
    if (hud.rings >= 10) candidates.push('first-rings');
    if (hud.combo >= 10) candidates.push('combo-10');
    if (hud.combo >= 25) candidates.push('combo-25');
    if (progress.totalBoxesBroken >= 3 || hud.boxesBrokenInRun >= 3) candidates.push('power-box');
    if (hud.dreamOrbs >= 5) candidates.push('orb-hunter');
    if (hud.state === 'special-stage') candidates.push('big-ring');
    if (totalEmeralds >= 5) candidates.push('super-unlock');

    const missing = candidates.filter((id) => !progress.unlockedAchievements.includes(id));
    if (missing.length > 0) {
      grantAchievements(missing);
    }
  }, [
    hud.playMode,
    hud.rings,
    hud.combo,
    hud.maxComboInRun,
    hud.boxesBrokenInRun,
    hud.dreamOrbs,
    hud.state,
    totalEmeralds,
    progress.bestCombo,
    progress.totalBoxesBroken,
    progress.unlockedAchievements,
    grantAchievements,
    persistProgress,
  ]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new SonicEngine(
      mount,
      activeLevelRef.current,
      activeCharRef.current,
      (snapshot) => setHud(snapshot),
      (lost) => setContextLost(lost)
    );
    engineRef.current = engine;
    engine.setSuperUnlocked(superUnlocked);
    engine.setCheatsUnlocked(cheatsUnlocked);

    return () => {
      dreamAudio.stopMusic();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStartGame = useCallback(
    (withIntroCutscene = false, mode: PlayMode = 'story') => {
      dreamAudio.unlock();
      dreamAudio.playUiConfirm();
      const spec = LEVEL_LIST[Math.max(0, Math.min(19, activeLevelRef.current - 1))];
      dreamAudio.startMusic(spec.era, spec.isBossLevel ? 'boss' : 'normal');
      handledStageClearRef.current = false;
      handledSpecialClearRef.current = false;
      setSubmissionNotice('');
      setStarted(true);

      if (mode === 'time-attack') {
        setPlayMode('time-attack');
        const defaultGhost =
          activeGhost?.levelNumber === activeLevelRef.current
            ? activeGhost
            : progressRef.current.timeAttackGhosts[`L${activeLevelRef.current}`] ?? null;
        setActiveGhost(defaultGhost);
        engineRef.current?.startTimeAttack(
          activeLevelRef.current,
          activeCharRef.current,
          ghostEnabled ? defaultGhost : null
        );
      } else {
        setPlayMode('story');
        engineRef.current?.startStoryMode(activeLevelRef.current);
        if (withIntroCutscene) {
          triggerCutscene('intro');
        }
      }
    },
    [activeGhost, ghostEnabled, triggerCutscene]
  );

  const handleSelectLevel = useCallback(
    (levelNum: number) => {
      if (levelNum > progress.unlockedLevel) return;
      dreamAudio.playUiSelect();
      handledStageClearRef.current = false;
      handledSpecialClearRef.current = false;
      setActiveLevel(levelNum);
      setLeaderboardLevel(levelNum);
      setSubmissionNotice('');
      persistProgress({ ...progressRef.current, lastLevel: levelNum });
      if (playModeRef.current === 'time-attack') {
        const pbGhost = progressRef.current.timeAttackGhosts[`L${levelNum}`] ?? null;
        setActiveGhost(pbGhost);
        engineRef.current?.startTimeAttack(
          levelNum,
          activeCharRef.current,
          ghostEnabled ? pbGhost : null
        );
      } else {
        setPlayMode('story');
        engineRef.current?.startStoryMode(levelNum);
      }
    },
    [ghostEnabled, persistProgress, progress.unlockedLevel]
  );

  const handleSelectChar = useCallback(
    (charId: CharacterId) => {
      if (charId === 'super-sonic' && !superUnlocked) return;
      dreamAudio.playUiSelect();
      setActiveChar(charId);
      persistProgress({ ...progressRef.current, lastChar: charId });
      engineRef.current?.loadCharacter(charId);
    },
    [persistProgress, superUnlocked]
  );

  const handleResetRun = useCallback(() => {
    dreamAudio.playUiSelect();
    handledStageClearRef.current = false;
    handledSpecialClearRef.current = false;
    setSubmissionNotice('');
    engineRef.current?.resetRun();
  }, []);

  const handleEnterSpecialStage = useCallback(() => {
    dreamAudio.playUiConfirm();
    handledSpecialClearRef.current = false;
    engineRef.current?.startSpecialStage(activeLevelRef.current);
  }, []);

  const handleExitSpecialStage = useCallback(() => {
    dreamAudio.playUiSelect();
    handledStageClearRef.current = false;
    engineRef.current?.exitSpecialStage();
  }, []);

  const handleTransformSuper = useCallback(() => {
    engineRef.current?.activateSuperSonic();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      dreamAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleVirtualInput = useCallback((partial: Partial<VirtualInputs>) => {
    dreamAudio.unlock();
    engineRef.current?.setVirtualInput(partial);
  }, []);

  const handleToggleCheat = useCallback(
    (key: keyof CheatFlags) => {
      if (!cheatsUnlocked) return;
      dreamAudio.playCheatToggle();
      setCheatFlags((prev) => {
        const nextVal = !prev[key];
        const next = { ...prev, [key]: nextVal };
        engineRef.current?.setCheatFlags({ [key]: nextVal });
        return next;
      });
    },
    [cheatsUnlocked]
  );

  const handleDebugSpawn = useCallback(
    (kind: 'rings' | PowerUpType) => {
      if (!cheatsUnlocked) return;
      engineRef.current?.debugSpawn(kind);
    },
    [cheatsUnlocked]
  );

  const handleForceTransformSuper = useCallback(() => {
    if (!cheatsUnlocked) return;
    engineRef.current?.forceTransformSuper();
  }, [cheatsUnlocked]);

  // --- Time Attack & Ghost Replay Handlers ---
  const handleStartTimeAttack = useCallback(
    (levelNum: number, customGhost?: GhostReplayData | null) => {
      if (levelNum > progressRef.current.unlockedLevel) return;
      dreamAudio.unlock();
      dreamAudio.playUiConfirm();
      handledStageClearRef.current = false;
      handledSpecialClearRef.current = false;
      setSubmissionNotice('');
      setStarted(true);
      setPlayMode('time-attack');
      setActiveLevel(levelNum);
      setLeaderboardLevel(levelNum);

      const chosenGhost =
        customGhost !== undefined
          ? customGhost
          : progressRef.current.timeAttackGhosts[`L${levelNum}`] ?? null;
      setActiveGhost(chosenGhost);

      const spec = LEVEL_LIST[Math.max(0, Math.min(19, levelNum - 1))];
      dreamAudio.startMusic(spec.era, spec.isBossLevel ? 'boss' : 'normal');
      engineRef.current?.startTimeAttack(
        levelNum,
        activeCharRef.current,
        ghostEnabled ? chosenGhost : null
      );
    },
    [ghostEnabled]
  );

  const handleReturnToStory = useCallback(() => {
    dreamAudio.playUiSelect();
    setPlayMode('story');
    setSubmissionNotice('');
    engineRef.current?.startStoryMode(activeLevelRef.current);
  }, []);

  const handleToggleGhostEnabled = useCallback(() => {
    setGhostEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setGhostEnabled(next);
      return next;
    });
  }, []);

  const handleWatchReplay = useCallback((ghost: GhostReplayData) => {
    if (ghost.levelNumber > progressRef.current.unlockedLevel) return;
    dreamAudio.unlock();
    dreamAudio.playUiConfirm();
    setStarted(true);
    setPlayMode('ghost-replay');
    setActiveLevel(ghost.levelNumber);
    setActiveGhost(ghost);
    const spec = LEVEL_LIST[Math.max(0, Math.min(19, ghost.levelNumber - 1))];
    dreamAudio.startMusic(spec.era, spec.isBossLevel ? 'boss' : 'normal');
    engineRef.current?.startWatchReplay(ghost);
  }, []);

  const handleExitReplay = useCallback(() => {
    dreamAudio.playUiSelect();
    setPlayMode('time-attack');
    engineRef.current?.exitReplay();
  }, []);

  const handleReplayControl = useCallback(
    (opts: { paused?: boolean; speed?: number; progressRatio?: number }) => {
      engineRef.current?.setReplayControls(opts);
    },
    []
  );

  const handleUploadLocalGhost = useCallback(
    async (lvl: number) => {
      const currentUser = userRef.current;
      const ghost = progressRef.current.timeAttackGhosts[`L${lvl}`];
      if (!currentUser || !ghost) return;
      setSubmissionNotice('Uploading Personal Best & Ghost...');
      try {
        const [, status] = await Promise.all([
          saveUserGhostCloud(currentUser.uid, ghost),
          submitLeaderboardRun(
            currentUser.uid,
            currentUser.displayName || 'Speedster',
            ghost
          ),
        ]);
        setSubmissionNotice(
          status === 'kept-faster'
            ? 'Cloud already has a faster time from your account.'
            : 'Personal Best & Ghost uploaded to Global Leaderboard!'
        );
        void refreshLeaderboard(lvl);
      } catch (err) {
        console.error(err);
        setSubmissionNotice('Failed to upload PB Ghost.');
      }
    },
    [refreshLeaderboard]
  );

  // --- Save Data Management Handlers ---
  const handleManualSaveNow = useCallback(() => {
    dreamAudio.playUiConfirm();
    persistProgress(progressRef.current, true);
  }, [persistProgress]);

  const handleRevertUnsaved = useCallback(() => {
    dreamAudio.playUiSelect();
    const clean = savedSlots[activeSlotId] ?? createBlankSlot(activeSlotId);
    setProgress(clean);
    setActiveLevel(clean.lastLevel);
    setActiveChar(clean.lastChar);
    setHasUnsavedChanges(false);
    setSaveNotice(`Reverted ${clean.slotName} to last saved state`);
    engineRef.current?.loadLevel(clean.lastLevel);
    engineRef.current?.loadCharacter(clean.lastChar);
  }, [activeSlotId, savedSlots]);

  const handleSetSaveMode = useCallback(
    (mode: SaveMode) => {
      dreamAudio.playUiSelect();
      const updated = { ...progressRef.current, saveMode: mode };
      persistProgress(updated, mode === 'auto');
    },
    [persistProgress]
  );

  const handleRenameSlot = useCallback(
    (name: string) => {
      const updated = { ...progressRef.current, slotName: name.slice(0, 40) };
      persistProgress(updated, true);
    },
    [persistProgress]
  );

  const handleSwitchSlot = useCallback(
    (slotId: SaveSlotId) => {
      if (slotId === activeSlotId) return;
      dreamAudio.playUiSelect();
      // Save current auto slot before switching
      if (progressRef.current.saveMode === 'auto') {
        const res = saveSlotLocally(progressRef.current);
        setSavedSlots(res.slots);
      }
      saveActiveSlotId(slotId);
      setActiveSlotId(slotId);
      const next = savedSlots[slotId] ?? createBlankSlot(slotId);
      setProgress(next);
      setActiveLevel(next.lastLevel);
      setActiveChar(next.lastChar);
      setLeaderboardLevel(next.lastLevel);
      setHasUnsavedChanges(false);
      setSaveNotice(`Loaded ${next.slotName}`);
      engineRef.current?.loadLevel(next.lastLevel);
      engineRef.current?.loadCharacter(next.lastChar);
    },
    [activeSlotId, savedSlots]
  );

  const handleResetSlot = useCallback(
    async (slotId: SaveSlotId) => {
      dreamAudio.playUiSelect();
      const blank = createBlankSlot(slotId);
      const res = saveSlotLocally(blank);
      setSavedSlots(res.slots);
      if (slotId === activeSlotId) {
        setProgress(blank);
        setActiveLevel(1);
        setActiveChar('sonic');
        setLeaderboardLevel(1);
        setHasUnsavedChanges(false);
        engineRef.current?.loadLevel(1);
        engineRef.current?.loadCharacter('sonic');
      }
      setSaveNotice(`Cleared ${blank.slotName}`);
      if (userRef.current) {
        try {
          await deleteCloudSlot(userRef.current.uid, slotId);
          setCloudSlots((prev) => {
            const copy = { ...prev };
            delete copy[slotId];
            return copy;
          });
        } catch (err) {
          console.error(err);
        }
      }
    },
    [activeSlotId]
  );

  const handleExportSave = useCallback(() => {
    const json = exportSlotJson(progressRef.current);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sonic-chronos-2026-${progressRef.current.slotId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSaveNotice(`Exported ${progressRef.current.slotName} JSON backup`);
  }, []);

  const handleImportSave = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const imported = importSlotJson(jsonText, activeSlotId);
        persistProgress(imported, true);
        setActiveLevel(imported.lastLevel);
        setActiveChar(imported.lastChar);
        engineRef.current?.loadLevel(imported.lastLevel);
        engineRef.current?.loadCharacter(imported.lastChar);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Invalid save file JSON',
        };
      }
    },
    [activeSlotId, persistProgress]
  );

  const handlePushCloudSlot = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser) return;
    setSyncStatus('saving');
    try {
      await saveCloudSlot(currentUser.uid, progressRef.current);
      const refreshed = await loadCloudSaveSlots(currentUser.uid);
      setCloudSlots(refreshed);
      setSyncStatus('saved');
      setSaveNotice(`Synced ${progressRef.current.slotName} to Cloud`);
    } catch (err) {
      console.error(err);
      setSyncStatus('error');
      setSaveNotice('Cloud upload failed');
    }
  }, []);

  const handlePullCloudSlot = useCallback(
    (slotId: SaveSlotId) => {
      const summary = cloudSlots[slotId];
      if (!summary) return;
      const currentGhosts = savedSlots[slotId]?.timeAttackGhosts ?? {};
      const mergedGhosts = { ...currentGhosts };
      for (const [k, g] of Object.entries(cloudGhosts)) {
        if (!mergedGhosts[k] || g.timeMs < mergedGhosts[k].timeMs) {
          mergedGhosts[k] = g;
        }
      }
      const restored = sanitizeProgress(
        {
          slotId,
          slotName: summary.slotName,
          saveMode: summary.saveMode,
          lastLevel: summary.lastLevel,
          lastChar: summary.lastChar,
          unlockedLevel: summary.unlockedLevel,
          gameBeaten: summary.gameBeaten,
          totalBoxesBroken: summary.totalBoxesBroken,
          bestCombo: summary.bestCombo,
          unlockedCutscenes: summary.unlockedCutscenes as CutsceneId[],
          unlockedAchievements: summary.unlockedAchievements as AchievementId[],
          records: summary.records,
          timeAttackGhosts: mergedGhosts,
          updatedAtMs: summary.updatedAtMs,
        },
        slotId
      );
      const res = saveSlotLocally(restored);
      setSavedSlots(res.slots);
      saveActiveSlotId(slotId);
      setActiveSlotId(slotId);
      setProgress(restored);
      setActiveLevel(restored.lastLevel);
      setActiveChar(restored.lastChar);
      setHasUnsavedChanges(false);
      setSaveNotice(`Downloaded ${restored.slotName} from Cloud`);
      engineRef.current?.loadLevel(restored.lastLevel);
      engineRef.current?.loadCharacter(restored.lastChar);
    },
    [cloudGhosts, cloudSlots, savedSlots]
  );

  const handleSignInGoogle = useCallback(async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or blocked.'
      );
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070B16]">
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      <GameHud
        hud={hud}
        activeLevel={activeLevel}
        activeChar={activeChar}
        muted={muted}
        progress={progress}
        savedSlots={savedSlots}
        activeSlotId={activeSlotId}
        hasUnsavedChanges={hasUnsavedChanges}
        saveNotice={saveNotice}
        syncStatus={syncStatus}
        user={user}
        authLoading={authLoading}
        authError={authError}
        cloudSlots={cloudSlots}
        superUnlocked={superUnlocked}
        cheatsUnlocked={cheatsUnlocked}
        cheatFlags={cheatFlags}
        recentAchievement={recentAchievement}
        contextLost={contextLost}
        playMode={playMode}
        ghostEnabled={ghostEnabled}
        activeGhost={activeGhost}
        leaderboardLevel={leaderboardLevel}
        leaderboardRows={leaderboardRows}
        leaderboardLoading={leaderboardLoading}
        leaderboardError={leaderboardError}
        submissionNotice={submissionNotice}
        onSelectLevel={handleSelectLevel}
        onSelectChar={handleSelectChar}
        onPlayCutscene={handlePlayCutscene}
        onResetRun={handleResetRun}
        onToggleMute={handleToggleMute}
        onEnterSpecialStage={handleEnterSpecialStage}
        onExitSpecialStage={handleExitSpecialStage}
        onTransformSuper={handleTransformSuper}
        onVirtualInput={handleVirtualInput}
        onToggleCheat={handleToggleCheat}
        onDebugSpawn={handleDebugSpawn}
        onForceTransformSuper={handleForceTransformSuper}
        onStartTimeAttack={handleStartTimeAttack}
        onReturnToStory={handleReturnToStory}
        onToggleGhostEnabled={handleToggleGhostEnabled}
        onWatchReplay={handleWatchReplay}
        onExitReplay={handleExitReplay}
        onReplayControl={handleReplayControl}
        onSelectLeaderboardLevel={setLeaderboardLevel}
        onRefreshLeaderboard={() => refreshLeaderboard(leaderboardLevel)}
        onUploadLocalGhost={handleUploadLocalGhost}
        onManualSaveNow={handleManualSaveNow}
        onRevertUnsaved={handleRevertUnsaved}
        onSetSaveMode={handleSetSaveMode}
        onRenameSlot={handleRenameSlot}
        onSwitchSlot={handleSwitchSlot}
        onResetSlot={handleResetSlot}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onPushCloudSlot={handlePushCloudSlot}
        onPullCloudSlot={handlePullCloudSlot}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
      />

      {activeCutscene && (
        <CutsceneOverlay
          script={CUTSCENES[activeCutscene]}
          beatIndex={cutsceneBeatIdx}
          onNext={handleCutsceneNext}
          onClose={handleCutsceneClose}
        />
      )}

      {!started && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070B16]/78 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl border border-white/15 bg-[#0A1124]/96 p-6 sm:p-7 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-300">
              <span className="font-medium">Post-Movie 3 & 2026 Timeline Saga</span>
              <span className="text-slate-400">
                20 Levels · Time Attack & 3D Ghosts · Multi-Slot Cloud Save
              </span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Sonic: Chronos Aftermath 2026
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              Set after all 3 Sonic movies and every game through 2026. Unlock levels one by one, defeat{' '}
              <span className="font-semibold text-rose-400">CinoS</span> and{' '}
              <span className="font-semibold text-amber-300">Dr. Eggman</span> across 4 Boss Battle Levels, race{' '}
              <span className="font-semibold text-cyan-300">3D Ghost Replays</span> in Time Attack, and save across 3 local & Google Cloud save files!
            </p>

            {/* Quick Save Slot & Cloud Auth Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/70 p-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['slot1', 'slot2', 'slot3'] as SaveSlotId[]).map((sid) => {
                  const s = savedSlots[sid];
                  const active = sid === activeSlotId;
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => handleSwitchSlot(sid)}
                      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <HardDrive className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                      <span className="font-semibold">{s.slotName}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        L{s.unlockedLevel}/20
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs">
                {user ? (
                  <span className="flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                    <Cloud className="h-3.5 w-3.5" />
                    <span>{user.displayName || 'Cloud Active'}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleSignInGoogle}
                    disabled={authLoading}
                    className="flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-200 hover:bg-sky-500/25"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    <span>Sign in with Google (Cloud & Leaderboard)</span>
                  </button>
                )}
              </div>
            </div>

            {/* 8-Character Roster Picker */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Choose Your Runner (Saved: {CHARACTER_ROSTER.find((c) => c.id === activeChar)?.name})</span>
                <span className="flex items-center gap-1 text-emerald-300">
                  <Gem className="h-3.5 w-3.5" />
                  Emeralds: {totalEmeralds} / 20
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                {CHARACTER_ROSTER.map((c) => {
                  const locked = Boolean(c.requiresSuperUnlock && !superUnlocked);
                  const selected = c.id === activeChar;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={locked}
                      onClick={() => handleSelectChar(c.id)}
                      className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        locked
                          ? 'cursor-not-allowed border-white/5 bg-slate-950/70 text-slate-500 opacity-70'
                          : selected
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold truncate">{c.name}</span>
                        {locked ? (
                          <Lock className="h-3 w-3 shrink-0 text-amber-400" />
                        ) : (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: c.primaryColor }}
                          />
                        )}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400 truncate">
                        {locked ? '5 Emeralds' : c.abilityClass}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section Milestones */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-400">
                Campaign Milestones (Unlocked: {progress.unlockedLevel} / 20 Levels)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[1, 5, 10, 20].map((num) => {
                  const lvl = LEVEL_LIST[num - 1];
                  const locked = num > progress.unlockedLevel;
                  const selected = activeLevel === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={locked}
                      onClick={() => handleSelectLevel(num)}
                      className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                        locked
                          ? 'cursor-not-allowed border-white/5 bg-slate-950/70 text-slate-500 opacity-65'
                          : selected
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-sky-300">
                        <span>Level {num}</span>
                        {locked && <Lock className="h-3 w-3 text-slate-500" />}
                      </div>
                      <div className="font-display text-xs font-bold truncate">{lvl.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Sparkles className="h-4 w-4 text-sky-400 shrink-0" />
                <span>WASD/Arrows · Space Jump & Homing · Shift Boost</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStartGame(true, 'story')}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2.5 font-display text-sm font-bold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  <Film className="h-4 w-4 text-amber-300" />
                  <span>Story Intro</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartGame(false, 'time-attack')}
                  className="flex items-center gap-1.5 rounded-xl border border-cyan-400/45 bg-cyan-500/20 px-3.5 py-2.5 font-display text-sm font-bold text-cyan-200 transition-colors hover:bg-cyan-500/35 whitespace-nowrap"
                >
                  <Timer className="h-4 w-4" />
                  <span>Time Attack L{activeLevel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartGame(false, 'story')}
                  className="flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 font-display text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play Level {activeLevel}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GameApp />
    </ErrorBoundary>
  );
}
