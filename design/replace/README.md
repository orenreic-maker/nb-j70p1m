# BreathAnew: במקום סיגריה (replacement actions)

Approved mockups for the craving-replacement flow. The screens are built on the app's tokens, Fredoka, and the existing SOS, settings, and journal chrome.

- **Review sheet:** `overview.png`
- **390×844 @2x:** `mockup/`
- **320×568 @2x:** `check320/`
- **Screens this was drawn on:** `current/`
- **Preset library:** `src/presets.json` (30 actions, 6 categories)
- **Prototype:** `proto/mock/` plus `src/build.py` (HTML overlay used to shoot the mockups)

## Screens

1. **SOS with actions** (`01-sos`, `01b-sos-5`). A 196px breath circle, then the personal pills. "הסיבה שלי" and the tip are hidden. One tap logs the craving as beaten.
2. **SOS empty** (`07-sos-empty`). Dashed empty state until 3–5 actions are chosen.
3. **Confirmation** (`02-confirm`). Tally for that action, progress toward 15 then 30, "חזרה להיום", and undo.
4. **Settings row** (`03b-settings`). Directly under "תרגיל הנשימה".
5. **List** (`03-settings-list`). The 3–5 actions, reorder, remove, and a preview of the SOS pills.
6. **Library** (`04-library`). The 30 presets, plus a custom action (name up to 28 characters, one of 16 emoji).
7. **Custom** (`05-custom`).
8. **Journal** (`06-journal`, `08-journal-empty`). The section sits after מעידות. Empty until something is logged, or until actions are chosen.

## Build notes

Two things in the mockups are fixed in the app:

- The library "סיום" bar is a solid footer in its own row, so the next preset does not peek through above it.
- The list intro keeps "שהחשק עבר" together, so "עבר." is not left alone on the last line.

Dark mode uses the app tokens (`--c-bg`, `--c-surface`, `--c-mist`, `--c-hill`, `--c-apricot`), not the light-only hex values in `proto/mock/replace.css`.
