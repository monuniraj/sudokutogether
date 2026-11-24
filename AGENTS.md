# Mo Logic Engineering Guardrails (Always-On)

Follow these lean project-wide locks for every session (see `.agents/rules/` for domain-specific rules):

1. **Read `ARCHITECTURE.md` First:** Always consult `ARCHITECTURE.md` before diagnosing or editing any cross-game, auth, modal, or routing flow (and use `grep`/line windows for `src/App.tsx`).
2. **Zero Guessing:** Never say "might be" or "probably". Prove every root cause with exact file paths, line numbers, or git history before proposing changes.
3. **Two-Step Safe Execution:** Before editing multi-file or `src/App.tsx` flows, output a concise Plan + Ripple Effect Map and wait for user approval unless the user explicitly says `"execute now"`.
4. **Bite-Sized File Scope (2–4 Files Max):** Never propose or execute sprawling 6–10 file edits in one turn (especially when touching `src/App.tsx`). Split larger work into clean sequential steps.
5. **Sudoku Sync Zero-Touch Lock:** NEVER break or rewrite working Sudoku Sync gameplay, `SudokuBoard.tsx`, `SettingsModal.tsx` working flows, timers, vaults, or offline handlers when building or fixing other games.
6. **Modular Multi-Game & One Mo Logic ID:** Keep game logic inside `src/games/<game>/`, isolate the 4 UID vaults following each game's established key prefix (`sudoku_vault_${uid}`, `blocks_vault_${uid}`, `memory_user_${uid}_vault` — never rename existing keys), never use `window.location.reload()` for auth transitions, and reuse shared modals/shells (`MultiplayerForkModal`, `CreateChallengeModal`, `GAME_THEME_REGISTRY`).
7. **Atomic Identity Binding & Two-Word Brand:** Derive active game theme (Light + Dark), logo, title, and rules from one `activeGame` / `selectedGameId` via `GAME_THEME_REGISTRY`. Always write `Mo Logic` / `MO LOGIC` (two words) in all visible UI and copy (never rename package IDs or storage keys).
8. **Mandatory Verification & Living Docs:** After every code change, run `npx tsc --noEmit` and `npm run build` (must exit `0`), keep `ARCHITECTURE.md` updated for structural changes, and return a crisp Implementation Report (files, line ranges, build status).
