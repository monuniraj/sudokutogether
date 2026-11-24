---
trigger: model_decision
description: Load ONLY when creating or polishing UI screens, game boards, modals, toasts, celebrations, keyboard shortcuts, or new Mo Logic games
---

# Mo Logic UI & Interaction Craft Locks

- **Shared-Shell-First:** Reuse `GAME_THEME_REGISTRY`, shared multiplayer modals (`MultiplayerForkModal`, `CreateChallengeModal`, `JoinRoomModal`), 2-Tier `GameSettingsShell` (Tier 1: Profile + Global Ghost Mode strip + compact game rows; Tier 2: shared Account & Legal with scoped game Reset vs. multi-game Delete Account), and decoupled global `MoFriendsModal`.
- **Light + Dark Parity & Dual-Coding:** Every surface, toast, and badge must have calibrated Light + Dark contrast (borderless pastel cards, soft shadows, smooth rounded corners), zero focus-ring clipping, `z-[10000]` header clearance, and shape + color dual-coding.
- **Vector Icons Only:** Always use crisp custom SVG/Lucide vector icons—never use bare Unicode emojis or unstyled placeholders in UI surfaces.
- **HUD & Finale Standards:** Centered HUD `[ Left Stat ] [ 👥 ] [ ? ] [ Right Stat ]` morphing `👥 -> 🏆` on game end; End-Game `[×]` Board-Peek; 3-Act Board Spotlight Finale (`~2.6s`, Tap-to-Skip, zero instant-snap) with 3D Crystal-Pastel Rain (`z-[10050]`).
- **Keyboard & Audio Locks:** Enforce topmost-only modal keyboard stack (`useTopmostModalKeyboardLayer`, with Toasts non-blocking), Modal Mutual Exclusion, Single-Audio-Owner, Audio Tail Protection, and 9-language `src/i18n/translations.ts` parity (zero hardcoded English UI strings).
