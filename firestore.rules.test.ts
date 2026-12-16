/**
 * Phase 0 Dirty Dozen Security Test Specification for Sonic: Chronos Aftermath 2026.
 * Self-contained TypeScript payload definitions verified against DRAFT_firestore.rules / firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-User Save Hijack',
    targetPath: '/users/user_victim/saves/slot1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_attacker', slotId: 'slot1', unlockedLevel: 1 },
  },
  {
    id: 2,
    name: 'OwnerId Spoofing on Create',
    targetPath: '/users/user_attacker/saves/slot1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_victim', slotId: 'slot1', unlockedLevel: 5 },
  },
  {
    id: 3,
    name: 'Shadow Field Injection',
    targetPath: '/users/user_attacker/saves/slot1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_attacker', slotId: 'slot1', isAdmin: true },
  },
  {
    id: 4,
    name: 'Invalid Slot ID Poisoning',
    targetPath: '/users/user_attacker/saves/slot999',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_attacker', slotId: 'slot999', unlockedLevel: 1 },
  },
  {
    id: 5,
    name: 'Path ID Poisoning',
    targetPath: '/leaderboards/bad$id!',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_attacker', levelNumber: 1, timeMs: 25000 },
  },
  {
    id: 6,
    name: 'Out-of-Range Level Tamper',
    targetPath: '/users/user_attacker/saves/slot1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { unlockedLevel: 999 },
  },
  {
    id: 7,
    name: 'Unbounded Ghost Array Exhaustion',
    targetPath: '/leaderboards/user_attacker_L1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      ownerId: 'user_attacker',
      levelNumber: 1,
      timeMs: 12000,
      ghostPacked: new Array(3000).fill(0),
    },
  },
  {
    id: 8,
    name: 'Type Poisoning on Update',
    targetPath: '/leaderboards/user_attacker_L1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { timeMs: '00:01.00' },
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    targetPath: '/leaderboards/user_attacker_L1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { ownerId: 'user_attacker', createdAt: '1999-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Immutable Field Mutation',
    targetPath: '/leaderboards/user_attacker_L1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { levelNumber: 20 },
  },
  {
    id: 11,
    name: 'Time Regression / Foreign Entry Overwrite',
    targetPath: '/leaderboards/user_victim_L1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { timeMs: 999999 },
  },
  {
    id: 12,
    name: 'Unauthenticated Save Read',
    targetPath: '/users/user_victim/saves/slot1',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {},
  },
];
