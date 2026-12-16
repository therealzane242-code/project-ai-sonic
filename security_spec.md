# Security Specification: Sonic Chronos Aftermath 2026

## 1. Data Invariants
1. **Save Slots (`/users/{userId}/saves/{slotId}`)**:
   - Only the authenticated, verified owner (`request.auth.uid == userId`) can read, create, update, or delete their save slots (`slot1`, `slot2`, `slot3`).
   - `ownerId` and `slotId` and `createdAt` are immutable after creation; `updatedAt` must equal `request.time`.
   - `unlockedLevel` is bounded to integers `1..20`; `lastLevel` is bounded to `1..20`; `unlockedCutscenes` <= 10 items; `unlockedAchievements` <= 20 items; `records` map <= 25 entries.
2. **Personal Ghost Replays (`/users/{userId}/ghosts/{levelKey}`)**:
   - Only the authenticated, verified owner (`request.auth.uid == userId`) can read or write their private Time Attack ghost replays.
   - `ghostPacked` is bounded to `<= 2700` integers, `timeMs` is bounded to `1000..3600000`, `levelNumber` is `1..20`.
3. **Global Time Attack Leaderboard (`/leaderboards/{entryId}`)**:
   - Deterministic ID invariant: `entryId == request.auth.uid + '_L' + string(levelNumber)` prevents duplicate spam entries per level per player.
   - Contains zero PII (only `displayName`, `characterId`, `levelNumber`, `timeMs`, `score`, `rank`, `isPublic`, `ghostPacked`).
   - Only the record's verified owner can create, update (only improving or matching `timeMs`), or delete their own entry.
   - Public list queries explicitly require `isSignedIn()` and `resource.data.isPublic == true`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Cross-User Save Hijack**: User A attempts `setDoc` on `/users/USER_B/saves/slot1`.
2. **OwnerId Spoofing on Create**: User A writes `/users/USER_A/saves/slot1` with `ownerId: "USER_B"`.
3. **Shadow Field Injection (Ghost Field)**: User A includes `isAdmin: true` in a save slot or leaderboard write.
4. **Invalid Slot ID Poisoning**: User A attempts to write `/users/USER_A/saves/slot999`.
5. **Path ID Poisoning**: User A attempts to write `/leaderboards/invalid$id@with!chars`.
6. **Out-of-Range Level Tamper**: User A submits `unlockedLevel: 999` or `levelNumber: 0`.
7. **Unbounded Array Exhaustion (Denial of Wallet)**: User A submits `ghostPacked` with `3000+` elements or `unlockedAchievements` with `50` elements.
8. **Type Poisoning on Update**: User A updates leaderboard `timeMs` to a string `"00:01.00"`.
9. **Client Timestamp Forgery**: User A sets `createdAt` or `updatedAt` to a client-chosen past/future date instead of `request.time`.
10. **Immutable Field Mutation**: User A attempts to change `levelNumber` or `createdAt` on an existing `/leaderboards` document.
11. **Time Regression / Grief Update**: User A updates their `/leaderboards` entry to a slower `timeMs` or attempts to overwrite User B's `/leaderboards/{entryId}`.
12. **Unverified / Unauthenticated Write**: Unauthenticated request attempts to write to `/leaderboards` or read `/users/{userId}/saves/slot1`.
