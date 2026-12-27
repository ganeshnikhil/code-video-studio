# Creative Engine & Architecture Reference

This document contains the deeper artistic direction, audio-mastering pipeline, typography specs, and full copy-paste master director prompt used by **Code Video Studio**.

For exact `api.*` function signatures and the bare-body `custom/sXX.js` contract, see [engine/API_REF.md](../engine/API_REF.md). For agent routing rules, see [AGENTS.md](../AGENTS.md).

---

## 1. Philosophy-Driven Art Direction

Detailed rules live in [.agents/skills/atelier-art-director/SKILL.md](../.agents/skills/atelier-art-director/SKILL.md).

- **First-5-Second Visual Hook**: Opens immediately on living `custom-js` visual motion (`scenes[0]`) rather than a static title slide. Chapter cards appear only after the hook (enforced by `npm run validate`).
- **Cliché Rejection (Hegel)**: Bans generic infographic/diagram clichés (bar charts, staggered vertical piers, Venn diagrams, seesaws, bullseye targets, drafting triangles/protractors, mirrored split-heads, pawn figures, unanchored floating props, and explainer labels under drawings).
- **Emotional Rhythm & Color Heat (Van Gogh)**: Maps a chromatic arc (`ochre`/`vermilion` vs `cobalt`, Act `parchment ↔ charcoal` inversion), directional woodblock `api.rhythmField()`, and calm opt-in `6fps` 3-seed print boil (`boil: true`, `api.boilFrame(6)`).
- **Visual Clarity (Nāgārjuna & *Ma*)**: 1 focal silhouette + 1 counter-tension + ≥45% untouched negative space.
- **Cinematography & Print-Native Lighting**:
  - Continuous H.264-safe `api.camera()` drift (`follow`, impact `jolt`), `api.timeWarp()` slow-motion windows, and `api.dustMotes()`.
  - `api.setLight()` driving 2-tone Rembrandt chiaroscuro on `actor()`, unified single-pass directional floor shadows, and automatic `space3d()` Lambert alignment, plus `api.castShadow()`.
  - Organic `api.smoothPath()` (Catmull-Rom → Cubic Bezier `Path2D`), `api.foliage()` (tapered grass tufts with rolling breeze, canopies, feathered cloud shadows), and `api.material()` (`glass`, `ice`, `damaged`).
  - Clause-synced manga panels (`api.panels()` + `api.beat()`), 15 universal `innerState` modes (`spotFocus`, `weather`, `vignette`), and 13 capped organic `api.motion.*` domains (`anticipate()`, `burst()`, `smear()`).
- **Smooth Character Kinematics & Grounding**:
  - Ground-locked 12-pose `api.actor()` with 2-pose acting, hand-anchored props, calm physiological breathing decoupled from syllable spikes, staggered C2 quintic overlapping action, weighted push/carry strides, and physically grounded `sit` poses (`seat: 'floor'` flush on `y`, `seat: 'ledge'` flush on elevated benches/blocks).

---

## 2. YouTube-Ready Bilingual Typography

Configured per theme in `themes/*/tokens.json` and rendered via `engine/captions.mjs` + `engine/stage.html`:

- **Mobile-first sizing**: `52px` (`16:9`), `56px` (`9:16`), `48px` (`1:1`) — borderless high-contrast Georgia `600` English optically matched to bold Devanagari (zero-tracking *shirorekha* protection).
- **Bottom safe zone**: Raised clear of YouTube's bottom `12%` scrubber zone (`bottom: 128px` on `16:9`; custom bottom progress bar off by default, opt-in via `showProgress: true`).
- **Pacing & semantics**: `≤8`-word beats, snappy `120ms` fades, auto-suppressed on `editorial-type` chapter cards, and bilingual English + Hindi/Hinglish stop-word filtering (Devanagari *matra*-safe via `\p{M}`) for clean semantic accenting.

---

## 3. Voice-First Audio Pipeline (`engine/audio_pipeline.py`)

- **Hardware-Adaptive Whisper**: Auto-selects NVIDIA `cuda` (`faster-whisper` `float16`) → Apple Silicon `mlx` (`mlx-whisper` native Metal GPU) → `cpu` (`faster-whisper` `int8`) with automatic CPU fallback, active-audio gap self-healing, and `condition_on_previous_text=False` Hinglish loop guard.
- **Auto Embedded-Music Detection & De-Reverb**: Detects baked-in stereo music via side-channel analysis, applies mid-side vocal focus (`slev=0.32`) + spectral de-reverb (`afftdn`) + room-boxiness EQ (`-3.4dB @ 280Hz`, `-1.8dB @ 650Hz`), transcribes the cleaned vocal, and avoids stacking competing music.
- **Voice-Only & Chapter Chunks**: Cleans room noise (`afftdn` + gate + 2-pass `-14 LUFS`), inserts `--chapter-gap 0.75` before chapter-named chunks, and mixes custom felt-pad music or `input/bgm.*` at `-26 dB` with `2.4 kHz` vocal pocket EQ and `5:1` sidechain ducking.

---

## 4. Full Master Director Prompt

```text
You are directing a gallery-grade, 100% code-generated art video inside this workspace.

1. FIRST, read `AGENTS.md`, `engine/API_REF.md`, `.agents/skills/video-pipeline-director/SKILL.md`, `.agents/skills/atelier-art-director/SKILL.md`, and the active theme skill (`.agents/skills/bauhaus-risograph-philosophy-visuals/SKILL.md`).
2. INPUT: `projects/<my-video>/input/`
   - Format: 16:9 (or 9:16 / 1:1)
   - Language & Captions: English / Hindi / Hinglish (frameless captions: on/off; auto-hidden on chapter cards)
   - Theme: bauhaus-risograph (default), sumi-manga, codex-blueprint, or any custom theme in `themes/`
   - Music: auto (auto-detects baked-in stereo music, uses `input/bgm.*`, or composes subtle -26dB ducked music)
   - Topic / Creative Vibe (optional): <describe mood, emotional arc, or key visual ideas>
3. AUDIO & TRANSCRIPT: Run `npm run audio -- projects/<my-video> --lang auto --music auto --mood contemplative`. Proofread any mixed Hinglish homophones against the audio before timing captions.
4. CREATIVE DIRECTION:
   - Hook Frame 0 (`scenes[0]`) immediately on living `custom-js` motion — never open on a static `editorial-type` title card.
   - Plan the full monologue arc BEFORE coding: chromatic emotion curve, 2–3 topic-native leitmotifs, balanced 15-state `innerState` tags, 30–40% subjective POV framing, and `visualFamily` rotation (zero back-to-back repeats).
   - Apply cliché rejection: no bar charts, Venn diagrams, seesaws, targets, pawn figures, unanchored floating props, or explainer labels under drawings.
   - Author bespoke `projects/<my-video>/custom/sXX.js` files as bare function bodies (never `export default` or `import`) using helpers from `engine/API_REF.md`, and compile-check every edit.
   - Rotate `editorial-type` chapters across all 4 layouts (`monument`, `editorial-split`, `vertical-spine`, `bleed-crop`).
5. VALIDATE & VISUAL QC: Run `npm run validate -- projects/<my-video>` (0 errors, 0 warnings), run `npm run preview -- --project projects/<my-video> --motion`, and visually inspect both `contact_sheet_*.png` and `motion_strip_*.png` before final render.
6. RENDER DELIVERABLES: Export the final MP4 (`npm run final`), thumbnail (`npm run thumbnail`), and GIF highlights (`npm run gif`). Verify A/V sync and inspect extracted frames from the encoded MP4.
```

---

## 5. Adding a New Visual Theme (Zero Engine Changes)

1. Copy `themes/bauhaus-risograph/tokens.json` to `themes/<your-theme>/tokens.json` and customize `palette`, `typography`, `textureContract`, and `formats`.
2. Add `.agents/skills/<your-theme>/SKILL.md` describing its visual rules.
3. Set `"theme": "<your-theme>"` in `storyboard.json` or pass `--theme <your-theme>` at render time.
