# Atelier Code Video Studio v3.6 — Agent Routing Map

Cross-platform (**Windows / macOS / Linux**), topic-agnostic, theme-pluggable, hardware-adaptive **code-first art video, animated GIF, and static artwork** engine for **any subject** (science, coding, history, economics, art, explainers, storytelling, philosophy) in English and Hindi, across `16:9`, `9:16`, and `1:1`.

## Artistic Philosophy & Quality Laws (Gallery Printmaking & Cinema — Zero AI Slop)
- **First-5-Second Visual Hook**: Never open Frame 0 (`scenes[0]`) on a static `editorial-type` title card—start immediately on living `custom-js` visual motion, placing chapter cards after the hook (enforced by `npm run validate`).
- **Philosophy-Driven Storytelling & Cliché Ban**: Apply Hegelian *cliché rejection* (ban generic infographic/chart clichés, clipart/pawn icons, unanchored floating props, and explainer labels under drawings), *Nāgārjuna / Ma* clarity (≥45% untouched negative space), and *Topic-Native Leitmotifs* drawn strictly from the subject's own material world.
- **Unlimited Expressive Form, 2D×3D Hybrid Craft, Manga Panels & 15-State Cinema**: Sculpt full **SVG `Path2D` illustrations** (`api.drawPath`), clipped **woodcut cross-hatching** (`api.woodcutShade`), **Risograph halftones** (`api.halftoneFill`), **cut-paper depth** (`api.paperCut`), **calligraphic brushwork** (`api.inkBrush`), **Van Gogh rhythm fields** (`api.rhythmField`), **lightweight Painter's 3D-in-2D** (`api.space3d()` — woodcut/halftone/cel-shaded `box`, `prism`, `stairs`, `ring`, `grid`, `corridor`), **clause-synced manga split-panels** (`api.panels()` + `api.beat()`), restrained **anime punctuation** (`api.focusLines()`, `api.impactFlash()` capped `≤2` scenes), ground-locked articulated print figures (`api.actor()` with 12 poses + 2-pose `pose→poseTo` acting + hand-anchored props, `api.emote()`), and curved engraved causality arcs (`api.signalArc()`). Deliver both technical clarity and visceral emotion across a **15-state universal `innerState` spectrum** via Subjective POV (30–40% Macro Intimacy / Dutch `tilt`), dynamic **chiaroscuro** (`api.spotFocus`), **psychological pressure** (`api.vignette({ squeezeX })`), **inner weather** (`api.weather('rain' | 'embers' | 'mist' | 'snow')`), **voice-living curves** (`api.energy`, `api.tone`, `api.stillness`, `api.breath()`), calm opt-in `6fps` 3-seed print boil (`boil: true`), and quiet **sunlit dust motes** (`api.dustMotes`). Pair linear `api.camera()` holds/zoom-out reveals + `scene.transition` (`dissolve`, `cut`, `ink-wipe`, `iris-dive`, `whip-left`, `whip-right`, `shutter`) with `api.motion.*` (13 frame-locked domains + `anticipate()`, capped at ≤2 scenes each by `npm run validate`), `matchCut` continuity, and `visualFamily` rotation.
- **Frameless High-Contrast Typography & Voice-First Audio**: Borderless high-contrast captions (Georgia `600` English optically matched to bold Devanagari, auto-hidden on `editorial-type` cards, raised `0.63×H` horizon). Hardware-adaptive Whisper (`cuda → mps → cpu`) transcribes vocal-focused audio with live progress; supports auto embedded-music mid-side de-reverb (`slev=0.32`), `-26 dB` vocal-pocket BGM, and `--chapter-gap 0.75` for chunked chapter breathing room.

## Strict Token-Optimization Rules
1. **Never roam** `node_modules/`, `.venv/`, or `engine/` unless fixing an engine bug (only `engine/API_REF.md` is whitelisted for exact `api.*` signatures and the bare-body `custom/sXX.js` contract).
2. **Only read/write project files** (plus read-only `engine/API_REF.md` and `themes/<theme>/tokens.json`): read `projects/<name>/build/transcript_compact.txt` first (never raw-read multi-thousand-line `build/timeline.json` — query it via a short script only when exact word timestamps are needed), then write `projects/<name>/storyboard.json` and `projects/<name>/custom/sXX.(svg|js)`.
3. **`custom/sXX.js` Contract**: Bare function body receiving `api` (`new Function('api', code)`) — **never** wrap in `export default` or `import` (compile-checked in `<0.1s` by `npm run validate`).
4. **Incremental edits only**: Edit *only* the target scene in `storyboard.json` (or its `custom/sXX.*`) and re-run render — SHA-256 scene caching skips all unchanged scenes automatically.
5. **Always preview & upgrade the weakest scenes before full render**: Author `custom/sXX.js` in focused **2–3 scene batches** (never rush 6+ scenes in one turn), run `npm run preview -- --project projects/<name> --motion` (single pass generates **both** `contact_sheet_*.png` and `motion_strip_*.png`), audit all 4 frame edges (`top=0`, `left=0`, `right=W`, `safeHorizonY` at `18%/55%/88%`) for zero unintended subject clipping, and upgrade the **3 dullest or weakest-resonating frames** before encoding the final MP4.

## Exact Cross-Platform Pipeline Commands (Windows / macOS / Linux)
```bash
# 0. Machine diagnostics, Whisper GPU/MPS check, installed themes & grain bake
npm run setup

# 1. Ingest single or numbered audio chunks (pick --mood from the audio's actual tone: contemplative|warm|curious|cinematic|minimal)
npm run audio -- projects/<name> --lang auto --music auto --mood <mood>

# 2. Validate schema, customJs compile check, Frame-0 hook, motion caps & A/V sync
npm run validate -- projects/<name>

# 3. Single-pass visual QC (outputs BOTH contact_sheet_*.png and 18%/55%/88% motion_strip_*.png)
npm run preview -- --project projects/<name> --motion

# 4. Render draft / final MP4 (override format or theme anytime)
npm run draft -- --project projects/<name>
npm run final -- --project projects/<name> --format 16:9
npm run final -- --project projects/<name> --format 9:16
npm run final -- --project projects/<name> --format 1:1

# 5. Re-render ONLY one edited scene (re-uses SHA-256 cache for all others)
npm run final -- --project projects/<name> --scene s03

# 6. Export code-generated animated GIF, static artwork PNG, or psychology-driven thumbnail (+ 320px mobile check)
npm run gif -- --project projects/<name> --scene s02
npm run still -- --project projects/<name> --scene s03
npm run thumbnail -- --project projects/<name>
```

## Pluggable Skills (Load On-Demand Only)
- **Standard Pipeline**: `.agents/skills/video-pipeline-director/SKILL.md` — Universal audio/transcript ingest, creative scene routing (`custom-js`, `bauhaus-svg`, `canvas-procedural`, `editorial-type`, `painting-parallax`, `external-clip`), GIF/still exports, and single-scene edits.
- **Art & Cinema Direction**: `.agents/skills/atelier-art-director/SKILL.md` — Philosophy-driven creative engine (First-5s visual hook, Hegelian cliché & floating-prop ban, Van Gogh chromatic curve & `rhythmField()`, Nāgārjuna *Ma* `≥45%`, Topic-Native Leitmotifs, 13 motion domains, H.264-safe `camera()` + `dustMotes()`, `visualFamily` rotation).
- **High-CTR YouTube Thumbnails**: `.agents/skills/youtube-thumbnail/SKILL.md` — Psychology-first, 100% code-generated thumbnail designer (`custom/thumb.js` + `npm run thumbnail` → YouTube-native `1280x720` `<2 MB` + `build/thumb_320px.png` mobile squint test; image-first `85–95%` dominance, anti-repetition 5-family subject rotation with zero face-centric bias, subtle `0–3` word typography, zero clutter).
- **Exact `api.*` Signatures (Whitelisted)**: `engine/API_REF.md` — Bare-body `custom/sXX.js` contract, exact parameter order & defaults for all custom scene helpers and `storyboard.json` keys.
- **Built-In Pluggable Themes (Swappable via `storyboard.json` or `--theme <id>`)**:
  - `bauhaus-risograph` (default): `.agents/skills/bauhaus-risograph-philosophy-visuals/SKILL.md` (`themes/bauhaus-risograph/tokens.json`) — Warm parchment & matte Risograph print.
  - `sumi-manga`: `.agents/skills/sumi-manga/SKILL.md` (`themes/sumi-manga/tokens.json`) — Japanese Washi × Sumi-e calligraphy & manga screentone print.
  - `codex-blueprint`: `.agents/skills/codex-blueprint/SKILL.md` (`themes/codex-blueprint/tokens.json`) — Da Vinci vellum sepia × Prussian 3D blueprint slate.
  - `crimson-notebook`: `.agents/skills/crimson-notebook/SKILL.md` (`themes/crimson-notebook/tokens.json`) — Editorial science-magazine cream/charcoal × burgundy dot-grid notebook.
  - `obsidian-signal`: `.agents/skills/obsidian-signal/SKILL.md` (`themes/obsidian-signal/tokens.json`) — Dark-mode IDE obsidian × electric amber/violet/cyan system-architecture theme.
- **Companion Hook Theme**: `.agents/skills/classical-painting-philosophy-visuals/SKILL.md` — Dark-ground Baroque/Romantic 2.5D parallax mode for rare narrative hooks.
- **Adding New Themes**: Drop `themes/<new-theme>/tokens.json` + `.agents/skills/<new-theme>/SKILL.md`, then set `"theme": "<new-theme>"` in `storyboard.json` — zero engine changes needed.
