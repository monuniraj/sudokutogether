---
trigger: model_decision
description: Load ONLY when modifying Authentication, Google Login, Logout, Cloud Sync, Firestore reads/writes, Guest/User Vaults, or Presence
---

# Mo Logic Auth, Sync & Evergreen Room Invariants

- **Cloud-First SSOT:** Cloud Firestore (`/users/{uid}`) is the Single Source of Truth for authenticated accounts; LocalStorage acts solely as a fast offline/instant-hydration cache. Never overwrite LocalStorage or Firestore blindly—compare timestamps/progress before merging.
- **Strict Vault Isolation:** Keep guest and authenticated storage physically isolated across every game using each game's existing vault pattern (`sudoku_vault_${uid}` / `sudoku_guest_vault`, `blocks_vault_${uid}` / `blocks_guest_vault`, `memory_user_${uid}_vault` / `memory_guest_vault`). Zero cross-contamination between guest and user spaces.
- **Safe Auth Transitions & Guarded Writes:** Execute Login and Logout purely in-memory (zero `window.location.reload()` and zero `<StudioSplash>` re-mount). Preserve `isExplicitLogoutRef` to suppress auto-anonymous sign-in loops after logout, `isHydrationWriteLocked` to block premature writes/cold-boot guest leaks, guest Firestore write guards (skip `/users/{uid}` writes for guest/unauthenticated IDs), and bounded `3.5s` safety/hydration timeouts (`!isAppReady` Pastel Sync Loading Wall).
- **Evergreen Multiplayer Paradigm:** Rooms (`/rooms/{roomCode}`) and invites (`/invites/{inviteId}`) are 100% evergreen (`expiresAt: 0`, never expire) and remain `status: "active"` after individual players finish—each participant's timer, progress, and submission stay decoupled.
