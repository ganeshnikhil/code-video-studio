# Atelier Code Video Studio v3.6

A portable, cross-platform (**Windows / macOS / Linux**), hardware-adaptive **code-first art video, animated GIF, and static artwork studio** for **any topic** (science, coding, history, economics, art, explainers, storytelling, philosophy) in **English and Hindi**, across `16:9` (YouTube), `9:16` (Shorts/Reels), and `1:1` (Square).

> **Plug-and-Play for Any AI Agent**: Connect this folder to **any AI coding assistant** (Antigravity, Claude Code, Cursor, Codex, Gemini CLI, Windsurf), drop your audio file into `projects/<name>/input/`, and paste one of the prompts below. The folder ships with complete built-in artistic skills (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/`), deterministic printmaking & cinematography helpers (`engine/API_REF.md`), GPU/MPS/CPU Whisper audio mastering, and automated quality validation.

---

## Sample Showcase (100% Code-Generated)

Every frame, animation, caption, and thumbnail below was generated entirely from code (`Canvas2D` / `SVG` / `Path2D` + Headless Chrome + FFmpeg) inside this studio using the default `bauhaus-risograph` theme from a single Hindi/English voiceover.

### Cover Thumbnail & Full Storyboard Contact Sheet
![Generated YouTube thumbnail: Not The End](samples/thumbnail_1280x720.png)

![Full 19-scene contact sheet (16:9)](samples/contact_sheet_16x9.png)

### Animated Highlights (GIF)
| Opening Hook (`s01`) | Sisyphus Push & Rim Light (`s11`) | Manga Split-Panels (`s12`) |
| :---: | :---: | :---: |
| ![Opening coastal hook GIF](samples/gifs/s01_opening_hook.gif) | ![Sisyphus pushing boulder uphill GIF](samples/gifs/s11_sisyphus_push.gif) | ![Split-panel boulder release GIF](samples/gifs/s12_manga_panels.gif) |

### Key Rendered Frames (`1920×1080` from Final MP4)
| Coastal Hook (`s01`) | Chiaroscuro Mask (`s03`) | Perspective Corridor (`s07`) |
| :---: | :---: | :---: |
| ![Coastal dusk sailboat hook](samples/frames/s01_opening_hook.png) | ![Hooded eye and tilted mask chiaroscuro](samples/frames/s03_mask_chiaroscuro.png) | ![Deep 3D perspective corridor](samples/frames/s07_perspective_corridor.png) |
| **Uphill Sisyphus (`s11`)** | **Split-Panel Release (`s12`)** | **Act III Card (`s15`)** |
| ![Sisyphus uphill rim light and YouTube-safe caption](samples/frames/s11_sisyphus_push.png) | ![Manga split-panel boulder release](samples/frames/s12_manga_panels.png) | ![Warm parchment Act III editorial card](samples/frames/s15_act_card_warm.png) |
| **Sapling & Stone (`s16`)** | **Creator Canvas (`s17`)** | **Horizon Finale (`s19`)** |
| ![Sapling growing from cracked boulder](samples/frames/s16_sapling_stone.png) | ![Creator celebrating beside painted canvas](samples/frames/s17_creator_canvas.png) | ![Horizon finale with grass tufts and boulder](samples/frames/s19_horizon_finale.png) |

### Motion Strip QC (`18% / 55% / 88%` Scene Progression)
![Motion strip checking progression across scenes](samples/motion_strip_16x9.png)

---

## 1. Quickstart: Connect Any AI & Generate a Video

### Step 1 — One-Time Setup (Windows / macOS / Linux)
Requires **Node.js 18+**, **FFmpeg**, **Google Chrome / Chromium / Edge**, and **Python 3.10–3.12** (for local Whisper).

**macOS / Linux:**
```bash
npm install
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
npm run setup
```

**Windows (PowerShell):**
```powershell
npm install
py -3 -m venv .venv
.venv\Scripts\pip install -r requirements.txt
npm run setup
```

> `requirements.txt` uses OS environment markers so **Apple Silicon MacBooks** automatically install `mlx-whisper` (native Metal GPU), while **Windows / Linux / Intel Mac** install only `faster-whisper` + `numpy`. `npm run setup` detects your OS, CPU/RAM tier, FFmpeg hardware encoders, Chrome/Edge path, Python `.venv`, and Whisper accelerator (**NVIDIA `cuda` → Apple Silicon `mlx` Metal GPU → `cpu`**), and bakes the archival paper-grain texture once.

### Step 2 — Add Your Input Audio
Create a project folder (or run `npm run new -- my-video`) and drop files into `projects/my-video/input/`:
- **Voice audio**: 1 file (`audio.mp3`, `.wav`, `.m4a`, etc.) **or** numbered chunks (`01_hook.mp3`, `02_ch1_intro.mp3`, `03_ch2_turn.mp3`, ... — chapter-named chunks automatically receive `0.75s` of musical breathing room via `--chapter-gap`).
- **Optional**: your own music (`bgm.mp3`) and/or transcript (`transcript.srt`, `.vtt`, `.json`, or `.txt`).
  - *If your voice recording already contains background music, the pipeline auto-detects it via stereo side-channel analysis, applies mid-side vocal de-reverb (`slev=0.32`), transcribes the cleaned vocal, and skips stacking competing music.*

### Step 3 — Give This Folder to Any AI & Paste a Prompt

#### Option A — Simple 1-Line Prompt
```text
Read AGENTS.md, engine/API_REF.md, and the skills in .agents/skills/. I dropped my audio in projects/<my-video>/input/. Create a complete 16:9 code-based art video (plus thumbnail and 2 GIF highlights) following the full v3.6 creative pipeline.
```

#### Option B — Elaborated Master Director Prompt (Works With *Any* AI)
```text
You are directing a gallery-grade, 100% code-generated art video inside this workspace.

1. FIRST, read `AGENTS.md`, `engine/API_REF.md`, `.agents/skills/video-pipeline-director/SKILL.md`, `.agents/skills/atelier-art-director/SKILL.md`, and the active theme skill (`.agents/skills/bauhaus-risograph-philosophy-visuals/SKILL.md`).
2. INPUT: `projects/<my-video>/input/`
   - Format: 16:9 (or 9:16 / 1:1)
   - Language & Captions: English / Hindi / Hinglish (frameless captions: on/off; auto-hidden on chapter cards)
   - Theme: bauhaus-risograph (default), sumi-manga (Japanese washi & manga panels), codex-blueprint (Da Vinci sepia & 3D Prussian blueprint), or any custom theme in `themes/`
   - Music: auto (auto-detects baked-in stereo music, uses `input/bgm.*`, or composes subtle -26dB ducked custom felt-pad music)
   - Topic / Creative Vibe (optional): <describe the mood, emotional arc, or key visual ideas here>
3. AUDIO & TRANSCRIPT: Run `npm run audio -- projects/<my-video> --lang auto --music auto --mood contemplative`. Proofread any mixed Hinglish homophones (*consciousness* vs *conscience*) against the audio before timing captions.
4. CREATIVE DIRECTION (STRICT v3.6):
   - Hook Frame 0 (`scenes[0]`) immediately on living `custom-js` motion — never open on a static `editorial-type` title card.
   - Plan the full monologue arc BEFORE coding: Van Gogh chromatic emotion curve, 2–3 Topic-Native Leitmotifs from the subject's own material world, balanced 15-state `innerState` tags (5 Technical + 5 Kinetic + 5 Human), 30–40% Subjective POV framing, and `visualFamily` rotation (zero back-to-back repeats).
   - Apply Hegelian cliché rejection: ZERO bar charts, staggered-height vertical bar piers, Venn diagrams, seesaws, bullseye targets, drafting triangles/protractors, mirrored clipart split-heads, pawn figures, unanchored floating props, or explainer labels under drawings. Show, never label.
   - Author bespoke `projects/<my-video>/custom/sXX.js` files as bare function bodies (NEVER `export default` or `import`) using sculpted `Path2D` (`api.drawPath`, `api.smoothPath`), `api.woodcutShade`, `api.halftoneFill`, `api.paperCut`, `api.inkBrush`, `api.rhythmField`, `api.foliage()` (`grass`, `reeds`, `canopy`, `cloud-shadows`), `api.material()` (`glass`, `ice`, `damaged`), lightweight Painter's 3D (`api.space3d()`), clause-synced manga panels (`api.panels()` + `api.beat()`), print-native scene lighting (`api.setLight()` + `api.castShadow()`), ground-locked `api.actor()` (12 poses + 2-pose acting + hand-anchored props + grounded `floor`/`ledge` sitting), `api.emote()`, `api.signalArc()`, `api.spotFocus()`, `api.weather()`, `api.vignette()`, voice-living curves (`api.energy`, `api.tone`, `api.stillness`, `api.breath()`), `api.dustMotes()`, linear/follow/jolt `api.camera()` + `api.timeWarp()`, choreographed `scene.transition` (`dissolve`, `ink-wipe`, `iris-dive`, `shutter`, `whip-left`, `whip-right`, `cut`), and selective `api.motion.*` (13 domains + `anticipate()`, `burst()`, `smear()`, capped at <=2 scenes each).
   - Rotate `editorial-type` chapters across all 4 layouts (`monument`, `editorial-split`, `vertical-spine`, `bleed-crop`).
5. VALIDATE & VISUAL QC: Run `npm run validate -- projects/<my-video>` (must pass with 0 errors and 0 warnings), run `npm run preview -- --project projects/<my-video> --motion` (outputs both `contact_sheet_*.png` and `motion_strip_*.png`), and visually inspect both before final rendering.
6. RENDER DELIVERABLES: Export the final MP4 (`npm run final`), 3-element cover thumbnail (`npm run thumbnail`), and standalone animated GIF highlights (`npm run gif`). Verify A/V sync and inspect extracted frames from the encoded MP4.
```

#### Option C — Fast Single-Scene Edit Prompt (Seconds via SHA-256 Cache)
```text
Edit only scene s05 in projects/<my-video>/custom/s05_*.js to <describe visual change>, then re-run `npm run final -- --project projects/<my-video> --scene s05` (reusing cached clips for all unchanged scenes).
```

---

## 2. How This Studio Produces Gallery-Grade Art From Code

- **Philosophy-Driven Creative Engine (`.agents/skills/atelier-art-director/SKILL.md`)**:
  - **First-5-Second Visual Hook**: Opens immediately on living art motion rather than a static title slide.
  - **Hegel (*Dialectic Cliché Rejection*)**: Bans first-draft diagrams (bar charts, staggered vertical bar piers, Venn diagrams, seesaws, bullseye targets, protractors, mirrored split-heads, unanchored floating props, and shape labels).
  - **Vincent van Gogh (*Emotional Rhythm & Color Heat*)**: Maps a chromatic arc (`ochre`/`vermilion` vs `cobalt`, Act `parchment ↔ charcoal` inversion), directional woodblock `api.rhythmField()`, and calm opt-in `6fps` 3-seed print boil (`handLine`/`handArc` `{ boil: true }`, `api.boilFrame(6)`).
  - **Nāgārjuna & *Ma* (*Visual Clarity*)**: Strictly 1 focal silhouette + 1 counter-tension + ≥45% untouched paper/charcoal ground.
  - **First-Principles Cinematography & Interactive Actors (*Ozu / Tarkovsky / Hopper / Saul Bass*)**: Continuous H.264-safe `api.camera()` drift (`follow`, impact `jolt`), `api.timeWarp()` slow-motion windows, `api.dustMotes()`, clause-synced `api.beat(idx, dur)`, 15 universal `innerState` modes (`spotFocus`, `weather`, `vignette`, calm physiological `breath()`), **print-native lighting** (`api.setLight()` driving 2-tone Rembrandt chiaroscuro, unified single-pass directional floor shadows, and `space3d()` alignment), organic `api.smoothPath()` & `api.foliage()` (woodblock grass tufts with rolling breeze, dense canopies, feathered cloud shadows), `api.material()` (`glass`, `ice`, `damaged`), ground-locked 12-pose `api.actor()` with staggered C2 overlapping action and physical `floor`/`ledge` sitting, `api.signalArc()`, `matchCut` continuity, smooth `0.20s` Act surface-flip transitions, and 13 capped organic `api.motion.*` domains (`burst()`, `smear()`, `anticipate()`).
- **YouTube-Ready Frameless Bilingual Typography (`themes/*/tokens.json`, `engine/captions.mjs` & `stage.html`)**:
  - Borderless high-contrast captions sized for mobile readability (`52px` on `16:9`, `56px` on `9:16`, `48px` on `1:1`; Georgia `600` English optically weight-matched to bold Kohinoor/Noto Devanagari, zero-tracking *shirorekha* protection), raised clear of YouTube's bottom `12%` scrubber zone (`bottom: 128px` on `16:9`, progress bar off by default), `≤8`-word beats with snappy `120ms` fades, auto-suppressed on `editorial-type` cards, and bilingual English + Hindi/Hinglish stop-word filtering (Devanagari *matra*-safe) for clean semantic accenting.
- **Cross-Platform Voice-First Audio Pipeline (`engine/audio_pipeline.py`)**:
  - **Auto GPU / MLX / CPU Whisper**: Automatically selects NVIDIA `cuda` (`faster-whisper` `float16`) → Apple Silicon `mlx` (`mlx-whisper` native Metal GPU) → `cpu` (`faster-whisper` `int8`) with safe automatic CPU fallback across macOS, Windows, and Linux, plus active-audio gap self-healing and `condition_on_previous_text=False` Hinglish loop guard.
  - **Auto Embedded-Music Detection & De-Reverb**: Detects baked-in stereo music automatically, applies mid-side vocal focus (`slev=0.32`) + spectral vocal de-reverb (`afftdn`) + room-boxiness EQ (`-3.4dB @ 280Hz`, `-1.8dB @ 650Hz`), and feeds the cleaned vocal into Whisper so quiet speech isn't dropped.
  - **Voice-Only & Chunked Chapter Mode**: Cleans room noise (`afftdn` + short-release gate + 2-pass `-14 LUFS`), inserts `--chapter-gap 0.75` before chapter chunks, and mixes custom organic felt-pad music or your `input/bgm.*` at `-26 dB` with `2.4 kHz` vocal pocket EQ and `5:1` sidechain ducking.
- **Hardware-Adaptive & Token-Optimized**:
  - Auto-scales parallel headless Chrome workers and hardware encoders (`VideoToolbox` / `NVENC` / `libx264`) to your machine (`engine/hardware.mjs`).
  - **Pre-Chrome Compile Check + Renderer-Aware SHA-256 Cache**: `npm run validate` compiles every `custom/sXX.js` in `<0.1s`, and unchanged scenes skip re-rendering automatically.

---

## 3. Repository Map

```text
VideoGeneration/
├── AGENTS.md                        # Universal AI routing map (auto-loaded by Antigravity, Codex, etc.)
├── CLAUDE.md                        # Entry-point bridge for Claude Code
├── README.md                        # Cross-platform quickstart & copy-paste director prompts
├── setup.mjs                        # Cross-platform diagnostics (OS, Chrome/Edge, FFmpeg, GPU/MPS)
├── .agents/skills/
│   ├── video-pipeline-director/     # Universal audio -> storyboard -> render orchestrator
│   ├── atelier-art-director/        # Philosophy-driven creative & cinematography engine
│   ├── youtube-thumbnail/           # Psychology-first, 100% code-based high-CTR thumbnail designer (+ 320px mobile check)
│   ├── bauhaus-risograph-philosophy-visuals/   # Default Tactile Bauhaus x Risograph theme rules
│   ├── sumi-manga/                  # Sumi-e calligraphy x Manga Washi print theme rules
│   ├── codex-blueprint/             # Da Vinci sepia vellum x 3D Prussian blueprint theme rules
│   └── classical-painting-philosophy-visuals/  # Optional Baroque/Romantic 2.5D hook mode
├── themes/
│   ├── bauhaus-risograph/tokens.json # Default Tactile Bauhaus x Risograph print theme
│   ├── sumi-manga/tokens.json        # Sumi-e calligraphy x Manga Washi print theme
│   └── codex-blueprint/tokens.json   # Da Vinci vellum sepia x 3D Prussian blueprint theme
├── samples/                         # Curated showcase outputs (contact sheet, motion strip, thumbnail, frames & GIFs)
│   ├── contact_sheet_16x9.png
│   ├── motion_strip_16x9.png
│   ├── thumbnail_1280x720.png
│   ├── frames/                      # 9 key 1920x1080 frames extracted from rendered MP4
│   └── gifs/                        # 3 animated scene highlight GIFs
├── design/                          # Storyboard JSON schema, baked archival grain & golden smoke-test baseline
│   ├── grain/
│   ├── smoke_golden.png
│   └── storyboard.schema.json
├── engine/                          # Reusable studio machinery (read engine/API_REF.md for exact api.* signatures)
│   ├── API_REF.md                   # Whitelisted cheat sheet + bare-body custom/sXX.js contract
│   ├── run_audio.mjs                # Cross-platform Python venv launcher for `npm run audio`
│   ├── audio_pipeline.py            # Auto CUDA/MPS/CPU Whisper, de-reverb, auto-music detect, -14 LUFS
│   ├── render.mjs                   # Parallel Chrome renderer, SHA-256 cache, single-pass dual preview, grain mux
│   ├── validate_storyboard.mjs      # Schema, customJs compile check, Frame-0 hook, motion-cap & A/V sync lint
│   ├── stage.html & renderers/      # custom-js (printcraft + camera + dustMotes), motion-kit (13 domains), editorial-type
│   └── hardware.mjs & bake_grain.mjs
└── projects/<name>/                 # Each video lives cleanly in its own folder
    ├── input/                       # Drop audio file(s), optional bgm.*, optional transcript.*
    ├── custom/                      # Bespoke scene art (sXX.js bare body / sXX.svg)
    ├── storyboard.json              # Scene timing, visualFamily, beats & synced captions
    ├── build/                       # Cached scene clips, master_audio.wav, transcript_compact.txt & timeline.json
    └── output/                      # Final MP4, thumbnail PNG, animated GIFs, contact sheet & motion strip
```

---

## 4. Exact Cross-Platform CLI Commands (Windows / macOS / Linux)

```bash
# 0. Hardware diagnostics, Whisper GPU/MPS check, installed themes & grain bake
npm run setup

# 1. Create a new empty project scaffold
npm run new -- my-video

# 2. Ingest single or numbered audio chunks (auto CUDA/MPS/CPU Whisper + de-reverb + BGM)
npm run audio -- projects/<name> --lang auto --music auto --mood contemplative

# 3. Validate schema, customJs compile check, Frame-0 hook, motion caps & A/V sync
npm run validate -- projects/<name>

# 4. Single-pass visual QC (outputs BOTH contact_sheet_*.png and 18%/55%/88% motion_strip_*.png)
npm run preview -- --project projects/<name> --format 16:9 --motion

# 5. Render draft or final MP4 (override format or theme anytime)
npm run draft -- --project projects/<name>
npm run final -- --project projects/<name> --format 16:9
npm run final -- --project projects/<name> --format 9:16
npm run final -- --project projects/<name> --format 1:1

# 6. Re-render ONLY one edited scene (reuses cache for all other scenes)
npm run final -- --project projects/<name> --scene s05

# 7. Export code-generated animated GIF, static artwork PNG, or 3-element cover thumbnail
npm run gif -- --project projects/<name> --scene s01_hook
npm run still -- --project projects/<name> --scene s10_canopy
npm run thumbnail -- --project projects/<name>

# 8. Run visual regression golden-frame smoke test
npm run test:smoke
```

---

## 5. Adding a New Visual Theme (Zero Engine Changes)

1. Copy `themes/bauhaus-risograph/tokens.json` to `themes/<your-theme>/tokens.json` and customize its `palette`, `typography`, `textureContract`, and `formats`.
2. Add `.agents/skills/<your-theme>/SKILL.md` describing its visual rules.
3. Set `"theme": "<your-theme>"` in `storyboard.json` or pass `--theme <your-theme>` at render time.
