---
name: video-pipeline-director
description: >-
  Universal, topic-agnostic orchestrator for creating gallery-grade code-based
  art videos (16:9, 9:16, 1:1), animated GIFs, and static artwork from single
  or numbered audio files on any topic. Philosophy-driven creative direction,
  voice-first audio mastering, theme-pluggable, and token-optimized.
---

# Universal Code-Art Video Pipeline Director v3.6

Works identically on **Windows, macOS, and Linux** for **any topic** and **any pluggable theme** (`themes/<theme>/tokens.json`). The pipeline is standard; only the visual theme skill and bespoke creative choices change.

## 1. Input Contract & Voice-First Audio Mastering (`projects/<name>/input/`)
- **Voice**: 1 audio file OR numbered chunks (`01_hook.m4a`, `02_ch1_intro.mp3`, ...) in any FFmpeg format (chapter-named chunks automatically get `--chapter-gap 0.75` musical breathing room).
- **Whisper Accelerator**: Auto-routes **`mlx-whisper` (Apple Silicon Metal GPU)** or **`faster-whisper` (`cuda` `float16` → `cpu` `int8`)** with automatic CPU fallback, live timestamp progress, and cleaned vocal transcription on embedded-music tracks.
- **Music Modes**:
  - `--music auto` (no BGM in voice): cleans voice (de-reverb + short-release gate + `-14 LUFS`) + composes organic felt-pad music at a gentle **voice-first `-26 dB`** with `2.4 kHz` vocal pocket EQ and strong sidechain ducking.
  - `--music none --embedded-music` (auto-detected when input audio *already* contains baked-in stereo music): preserves the original soundtrack without adding competing music, and applies **mid-side stereo vocal focus** (`slev=0.32`) + gentle spectral vocal de-reverb (`afftdn`) + room-boxiness EQ (`280Hz`/`650Hz` dip).
  - Drop `bgm.<ext>` to use your own track (automatically looped, pocket-EQ'd, and ducked).
- **Transcript (optional)**: Drop `transcript.srt`, `.vtt`, or `.json` to skip Whisper (reuses cached `voice_clean.wav` in `<1s`), or `transcript.txt` to guide spelling. For Hindi/Hinglish audio, prefer `--lang hi` (avoid long mixed-script `--prompt` strings on Whisper `small`) and always proofread homophones against the audio before final render.

## 2. Creative Direction & Preview QC Gate
Always load `.agents/skills/atelier-art-director/SKILL.md` (art & cinema laws) and `engine/API_REF.md` (exact `api.*` signatures) before authoring `storyboard.json` and `custom/sXX.js`:
- **Pacing & Multi-Beat Evolution**: Cut every `5–10s`, or stage longer scenes with spoken-clause `beats: [...]` (recommended `>12s`, required by `npm run validate` on `>16s`).
- **Batch Discipline**: Author `custom/sXX.js` in focused **2–3 scene batches** (never rush 6+ files in one turn) so every scene sustains uniform craft.
- **Mandatory Preview QC & Weakest-3 Upgrade Pass**: Run `npm run preview -- --project projects/<name> --motion` and inspect BOTH `contact_sheet_*.png` and `motion_strip_*.png` before `npm run final`:
  - *Resonance*: Does every frame (metaphorical, abstract, or POV—never literal clipart) unmistakably evoke the force and feeling of its spoken beat?
  - *4-Edge Framing & Craft Floor*: Audit all 4 frame borders (`top=0`, `left=0`, `right=W`, `safeHorizonY`) at `18% / 55% / 88%` for zero unintended subject clipping or caption overlap, plus bold tonal mass, `2+` depth planes, `≥45%` *Ma*, and real `18% → 88%` evolution.
  - *Weakest-3 Pass*: Even with zero compile errors, identify the **3 dullest or weakest-resonating frames**, upgrade them, and re-verify ONLY those scenes with `npm run preview -- --project projects/<name> --motion --scene s02,s05,s16` before encoding the final MP4.

## 3. Dynamic Scene Routing Table
| Creative Intent (Any Topic) | `renderer` | When to Use |
| --- | --- | --- |
| Expressive Woodblock / Cut-Paper / Path2D / 3D / Manga Art | `custom-js` | Primary storytelling canvas (`custom/sXX.js` — bare function body receiving `api`). |
| Tactile Print Metaphor / Custom Vector Illustration | `bauhaus-svg` | Flat multiply-overprint posters or bespoke `custom/sXX.svg`. |
| Swarms / Harmonic Waves / Generative Fields | `canvas-procedural` | Sparingly (`0–2` scenes max) for genuine crowd/system emergence. |
| Typographic Poster Spreads / Chapter Turns | `editorial-type` | Rotate `props.layout`: `monument`, `editorial-split`, `vertical-spine`, `bleed-crop`. |
| Rare Historical / Classical Painting Hook | `painting-parallax` | 2.5D parallax on a supplied/generated painting (`0–2` beats max; see companion skill). |
| External / Remotion Sub-Render | `external-clip` | Drop-in `.mp4` clip normalized automatically into the concat pipeline. |

## 4. Standard Cross-Platform Execution Workflow
1. **Ingest & Master Audio** *(pick `--mood` from the topic's energy — do not default blindly to `contemplative`)*:
   ```bash
   npm run audio -- projects/<name> --lang auto --music auto --mood <contemplative|warm|curious|cinematic|minimal>
   # Optional: --device auto|cuda|mps|cpu --model small|base --chapter-gap 0.75
   ```
2. **Choose Theme & Author `storyboard.json` + `custom/sXX.js`**: Read `build/transcript_compact.txt` + `engine/API_REF.md` first, **then select the theme that genuinely fits the subject** (`bauhaus-risograph` art/essays, `sumi-manga` stories/history, `codex-blueprint` mechanics/3D physics, `crimson-notebook` science/ML/math explainers, `obsidian-signal` system design/backend/DevOps). Hook Frame 0 on living motion, vary spatial framing beyond flat horizons/arches when the subject warrants it, and use only the `innerState` emotions & helpers the audio genuinely calls for.
3. **Validate & Single-Pass Visual QC**:
   ```bash
   npm run validate -- projects/<name>
   npm run preview -- --project projects/<name> --motion
   ```
4. **Render Outputs (Video, Animated GIF, Static Art, Thumbnail)**:
   ```bash
   npm run final -- --project projects/<name> --format 16:9
   npm run final -- --project projects/<name> --format 9:16
   npm run gif -- --project projects/<name> --scene <id>
   npm run still -- --project projects/<name> --scene <id>
   npm run thumbnail -- --project projects/<name>
   ```
5. **Single-Scene Revision**: Edit only the target scene (or `custom/sXX.*`) and re-run `npm run final -- --project projects/<name> --scene <id>` — SHA-256 caching skips all unchanged scenes automatically.
