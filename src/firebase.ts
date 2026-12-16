import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  CharacterId,
  GhostReplayData,
  LeaderboardEntryRecord,
  LevelBestRecord,
  RankGrade,
  SaveMode,
  SaveProgress,
  SaveSlotId,
} from './game/types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export { onAuthStateChanged, type User };

export async function signInWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeRecordsForFirestore(
  records: Record<string, LevelBestRecord>
): Record<string, LevelBestRecord> {
  const out: Record<string, LevelBestRecord> = {};
  const entries = Object.entries(records).slice(0, 25);
  for (const [key, rec] of entries) {
    if (!/^L([1-9]|1[0-9]|20)$/.test(key) || !rec || typeof rec !== 'object') continue;
    out[key] = {
      bestTimeMs: Math.max(0, Math.round(Number(rec.bestTimeMs) || 0)),
      bestRank: (['S', 'A', 'B', 'C'].includes(rec.bestRank) ? rec.bestRank : 'C') as RankGrade,
      bestScore: Math.max(0, Math.round(Number(rec.bestScore) || 0)),
      pinkOrbFound: Boolean(rec.pinkOrbFound),
      emeraldEarned: Boolean(rec.emeraldEarned),
      cleared: Boolean(rec.cleared),
    };
  }
  return out;
}

export interface CloudSaveSummary {
  slotId: SaveSlotId;
  slotName: string;
  saveMode: SaveMode;
  unlockedLevel: number;
  lastLevel: number;
  lastChar: CharacterId;
  gameBeaten: boolean;
  totalBoxesBroken: number;
  bestCombo: number;
  unlockedCutscenes: string[];
  unlockedAchievements: string[];
  records: Record<string, LevelBestRecord>;
  updatedAtMs: number;
}

export async function loadCloudSaveSlots(uid: string): Promise<Partial<Record<SaveSlotId, CloudSaveSummary>>> {
  const path = `users/${uid}/saves`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(10));
    const snap = await getDocs(q);
    const result: Partial<Record<SaveSlotId, CloudSaveSummary>> = {};
    snap.forEach((d) => {
      const data = d.data();
      const slotId = data.slotId as SaveSlotId;
      if (slotId !== 'slot1' && slotId !== 'slot2' && slotId !== 'slot3') return;
      const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
      result[slotId] = {
        slotId,
        slotName: String(data.slotName || `Slot ${slotId.slice(-1)}`).slice(0, 40),
        saveMode: data.saveMode === 'manual' ? 'manual' : 'auto',
        unlockedLevel: Math.max(1, Math.min(20, Math.floor(Number(data.unlockedLevel) || 1))),
        lastLevel: Math.max(1, Math.min(20, Math.floor(Number(data.lastLevel) || 1))),
        lastChar: (data.lastChar || 'sonic') as CharacterId,
        gameBeaten: Boolean(data.gameBeaten),
        totalBoxesBroken: Math.max(0, Math.floor(Number(data.totalBoxesBroken) || 0)),
        bestCombo: Math.max(0, Math.floor(Number(data.bestCombo) || 0)),
        unlockedCutscenes: Array.isArray(data.unlockedCutscenes) ? data.unlockedCutscenes : ['intro'],
        unlockedAchievements: Array.isArray(data.unlockedAchievements) ? data.unlockedAchievements : [],
        records: sanitizeRecordsForFirestore((data.records || {}) as Record<string, LevelBestRecord>),
        updatedAtMs: updatedTs,
      };
    });
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudSlot(uid: string, progress: SaveProgress): Promise<number> {
  const path = `users/${uid}/saves/${progress.slotId}`;
  const docRef = doc(db, 'users', uid, 'saves', progress.slotId);
  const safeName = (progress.slotName || `Save ${progress.slotId.slice(-1)}`).trim().slice(0, 40) || 'Save Slot';
  const safeCutscenes = Array.from(new Set(['intro', ...progress.unlockedCutscenes])).slice(0, 10);
  const safeAchievements = Array.from(new Set(progress.unlockedAchievements)).slice(0, 20);
  const safeRecords = sanitizeRecordsForFirestore(progress.records);

  const mutableFields = {
    slotName: safeName,
    saveMode: progress.saveMode,
    unlockedLevel: Math.max(1, Math.min(20, Math.floor(progress.unlockedLevel))),
    lastLevel: Math.max(1, Math.min(20, Math.floor(progress.lastLevel))),
    lastChar: progress.lastChar,
    gameBeaten: Boolean(progress.gameBeaten),
    totalBoxesBroken: Math.max(0, Math.min(1000000, Math.floor(progress.totalBoxesBroken))),
    bestCombo: Math.max(0, Math.min(100000, Math.floor(progress.bestCombo))),
    unlockedCutscenes: safeCutscenes,
    unlockedAchievements: safeAchievements,
    records: safeRecords,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        slotId: progress.slotId,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, mutableFields);
    }
    return Date.now();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudSlot(uid: string, slotId: SaveSlotId): Promise<void> {
  const path = `users/${uid}/saves/${slotId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'saves', slotId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function clampGhostPacked(raw: number[]): number[] {
  const ints = raw.slice(0, 2700).map((n) => Math.round(Number(n) || 0));
  const alignedLen = Math.floor(ints.length / 6) * 6;
  return ints.slice(0, alignedLen);
}

export async function saveUserGhostCloud(uid: string, ghost: GhostReplayData): Promise<void> {
  const packed = clampGhostPacked(ghost.ghostPacked);
  if (packed.length < 6) return;
  const levelKey = `L${ghost.levelNumber}`;
  const path = `users/${uid}/ghosts/${levelKey}`;
  const docRef = doc(db, 'users', uid, 'ghosts', levelKey);
  const safeTime = Math.max(1000, Math.min(3600000, Math.round(ghost.timeMs)));
  const safeScore = Math.max(0, Math.min(100000000, Math.round(ghost.score)));

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        levelNumber: ghost.levelNumber,
        characterId: ghost.characterId,
        timeMs: safeTime,
        score: safeScore,
        rank: ghost.rank,
        ghostPacked: packed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const prevTime = Number(existingSnap.data().timeMs || Infinity);
      if (safeTime <= prevTime) {
        await updateDoc(docRef, {
          characterId: ghost.characterId,
          timeMs: safeTime,
          score: safeScore,
          rank: ghost.rank,
          ghostPacked: packed,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserGhostsCloud(
  uid: string,
  runnerName: string
): Promise<Record<string, GhostReplayData>> {
  const path = `users/${uid}/ghosts`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    const out: Record<string, GhostReplayData> = {};
    snap.forEach((d) => {
      const data = d.data();
      const lvl = Math.max(1, Math.min(20, Math.floor(Number(data.levelNumber) || 1)));
      const packed = Array.isArray(data.ghostPacked)
        ? clampGhostPacked(data.ghostPacked as number[])
        : [];
      if (packed.length < 6) return;
      const updatedMs =
        data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
      out[`L${lvl}`] = {
        id: `cloud-pb-L${lvl}`,
        levelNumber: lvl,
        characterId: (data.characterId || 'sonic') as CharacterId,
        runnerName,
        timeMs: Math.round(Number(data.timeMs) || 60000),
        score: Math.round(Number(data.score) || 0),
        rank: (['S', 'A', 'B', 'C'].includes(data.rank) ? data.rank : 'A') as RankGrade,
        ghostPacked: packed,
        source: 'cloud-pb',
        updatedAtMs: updatedMs,
      };
    });
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitLeaderboardRun(
  uid: string,
  displayName: string,
  ghost: GhostReplayData
): Promise<'created' | 'improved' | 'kept-faster'> {
  const packed = clampGhostPacked(ghost.ghostPacked);
  if (packed.length < 6) return 'kept-faster';
  const entryId = `${uid}_L${ghost.levelNumber}`;
  const path = `leaderboards/${entryId}`;
  const docRef = doc(db, 'leaderboards', entryId);
  const safeName = (displayName || 'Speedster').trim().slice(0, 32) || 'Speedster';
  const safeTime = Math.max(1000, Math.min(3600000, Math.round(ghost.timeMs)));
  const safeScore = Math.max(0, Math.min(100000000, Math.round(ghost.score)));

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        displayName: safeName,
        levelNumber: ghost.levelNumber,
        characterId: ghost.characterId,
        timeMs: safeTime,
        score: safeScore,
        rank: ghost.rank,
        isPublic: true,
        ghostPacked: packed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return 'created';
    }
    const prevTime = Number(existingSnap.data().timeMs || Infinity);
    if (safeTime <= prevTime) {
      await updateDoc(docRef, {
        displayName: safeName,
        characterId: ghost.characterId,
        timeMs: safeTime,
        score: safeScore,
        rank: ghost.rank,
        isPublic: true,
        ghostPacked: packed,
        updatedAt: serverTimestamp(),
      });
      return 'improved';
    }
    return 'kept-faster';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLevelLeaderboard(levelNumber: number): Promise<LeaderboardEntryRecord[]> {
  const path = 'leaderboards';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      where('levelNumber', '==', levelNumber),
      limit(60)
    );
    const snap = await getDocs(q);
    const list: LeaderboardEntryRecord[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const packed = Array.isArray(data.ghostPacked)
        ? clampGhostPacked(data.ghostPacked as number[])
        : [];
      const updatedAtMs =
        data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
      list.push({
        entryId: d.id,
        ownerId: String(data.ownerId || ''),
        displayName: String(data.displayName || 'Speedster').slice(0, 32),
        levelNumber: Math.max(1, Math.min(20, Math.floor(Number(data.levelNumber) || levelNumber))),
        characterId: (data.characterId || 'sonic') as CharacterId,
        timeMs: Math.round(Number(data.timeMs) || 999999),
        score: Math.round(Number(data.score) || 0),
        rank: (['S', 'A', 'B', 'C'].includes(data.rank) ? data.rank : 'C') as RankGrade,
        ghostPacked: packed,
        updatedAtMs,
      });
    });
    list.sort((a, b) => a.timeMs - b.timeMs || b.score - a.score);
    return list.slice(0, 15);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
