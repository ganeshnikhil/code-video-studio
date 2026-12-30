# 🎬 Code Video Studio

**Turn a voiceover into a complete animated video with an AI coding agent.**

`Voiceover → AI Agent → Code → Animation → Captions → Thumbnail → MP4`

Works with **Claude Code, Codex, Cursor, Gemini CLI, Windsurf, and Antigravity**.  
**No image or video generation model required.** Every frame is drawn and animated with code (`Canvas2D` / `SVG` / `Path2D`).

![Code Video Studio — five visual worlds from one voiceover](samples/hero_demo.gif)

---

## One Engine. Five Visual Worlds.

Swap `"theme"` in `storyboard.json` (or pass `--theme <id>`) to match any subject — zero engine changes:

| System Design & Backend (`obsidian-signal`) | AI, Science & Math (`crimson-notebook`) |
| :---: | :---: |
| ![Obsidian Signal system architecture sample](samples/themes/obsidian_signal_arch.png) | ![Crimson Notebook token flow sample](samples/themes/crimson_notebook_light.png) |
| **Semantic Vector Plots (`crimson-notebook` Dark)** | **Engineering & 3D Blueprints (`codex-blueprint`)** |
| ![Crimson Notebook coordinate plot sample](samples/themes/crimson_notebook_dark.png) | ![Codex Blueprint 3D optics sample](samples/themes/codex_blueprint_3d.png) |
| **History & Storytelling (`sumi-manga`)** | **Philosophy & Essays (`bauhaus-risograph`)** |
| ![Sumi Manga storytelling panels sample](samples/themes/sumi_manga_story.png) | ![Bauhaus Risograph Sisyphus sample](samples/frames/s11_sisyphus_push.png) |

| Use Case | Theme | Visual Toolkit |
| :--- | :--- | :--- |
| System design, APIs, DevOps, AI infra | `obsidian-signal` | Dark IDE canvas, `archGraph()`, `kineticTag()`, `motion.snap()`, glowing packets |
| AI / ML, math, economics, explainers | `crimson-notebook` | Dot-grid stock, burgundy *serif italic*, `tokenFlow()`, `coordPlot()`, die-cut stickers |
| Physics, mechanics, inventions, optics | `codex-blueprint` | Vellum sepia ↔ Prussian slate, `space3d()`, `signalArc()`, drafting grids |
| History, biographies, drama, stories | `sumi-manga` | Washi paper, `inkBrush()`, screentones, `panels()`, `focusLines()`, calm `6fps` boil |
| Philosophy, essays, culture, cinema | `bauhaus-risograph` | Parchment ↔ charcoal, halftones, woodcut hatching, `setLight()`, grounded `actor()` |

Add your own theme anytime — see [docs/CREATIVE_ENGINE.md](docs/CREATIVE_ENGINE.md#5-adding-a-new-visual-theme-zero-engine-changes).

---

## How It Works

```text
Voiceover (MP3 / WAV / M4A)
        │
        ▼
  Local Whisper          ──▶  Word-synced transcript + clean audio
        │
        ▼
  AI Coding Agent        ──▶  Storyboard + bespoke scene code (custom/sXX.js)
        │
        ▼
  Canvas2D / SVG / 3D    ──▶  Rendered in parallel via Headless Chrome
        │
        ▼
     FFmpeg              ──▶  MP4 (16:9 / 9:16 / 1:1) · Captions · Thumbnail · GIF
```

## Why Code-Generated Video?

| Capability | Code Video Studio | Typical AI Video Models |
| :--- | :---: | :---: |
| Visual generation | Deterministic code | Diffusion / video model |
| Edit a single scene | Instant (SHA-256 cached) | Regenerate whole clip |
| Local rendering | Yes | Usually cloud / heavy GPU |
| Multi-genre visual range | 5 pluggable themes + custom | Prompt-dependent drift |
| Auto captions (EN / HI / Hinglish) | Built-in | Varies |
| Cover thumbnail + GIFs | Built-in | Separate tools |
| `16:9` / `9:16` / `1:1` formats | Same project | Re-prompt per ratio |
| Works with your coding agent | Yes | — |

---

## Quickstart

Requires **Node.js 18+**, **FFmpeg**, **Google Chrome / Chromium / Edge**, and **Python 3.10–3.12** (for local Whisper).

**macOS / Linux:**
```bash
git clone https://github.com/ganeshnikhil/code-video-studio.git
cd code-video-studio
npm install
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
npm run setup
```

**Windows (PowerShell):**
```powershell
git clone https://github.com/ganeshnikhil/code-video-studio.git
cd code-video-studio
npm install
py -3 -m venv .venv
.venv\Scripts\pip install -r requirements.txt
npm run setup
```

> `requirements.txt` installs `mlx-whisper` (Metal GPU) automatically on Apple Silicon and `faster-whisper` (CUDA/CPU) on Windows, Linux, and Intel Macs.

### Make Your First Video

1. Run `npm run new -- my-video` and drop your audio into `projects/my-video/input/` (single file or numbered chunks like `01_hook.mp3`, `02_chapter.mp3`).
2. Open this folder in your AI coding agent and paste:

```text
Read AGENTS.md, engine/API_REF.md, and .agents/skills/. I dropped my audio in projects/my-video/input/. Choose the best-fitting theme and create a complete 16:9 code-based video, thumbnail, and 2 GIF highlights.
```

To tweak just one scene later:
```text
Edit only scene s05 in projects/my-video/custom/s05.js to <change>, then run `npm run final -- --project projects/my-video --scene s05`.
```

For the full master director prompt and creative engine details, see [docs/CREATIVE_ENGINE.md](docs/CREATIVE_ENGINE.md).

---

## Full End-to-End Example

### Nihilism — Animated Essay (`bauhaus-risograph`, 19 scenes, Hindi / English)

![Generated YouTube thumbnail](samples/thumbnail_1280x720.png)

![Full 19-scene contact sheet](samples/contact_sheet_16x9.png)

| Opening Hook (`s01`) | Sisyphus Push (`s11`) | Manga Split-Panels (`s12`) |
| :---: | :---: | :---: |
| ![Opening coastal hook GIF](samples/gifs/s01_opening_hook.gif) | ![Sisyphus pushing boulder uphill GIF](samples/gifs/s11_sisyphus_push.gif) | ![Split-panel boulder release GIF](samples/gifs/s12_manga_panels.gif) |

Browse all 9 full-resolution `1920×1080` frames in [samples/frames/](samples/frames/) and progression QC in [samples/motion_strip_16x9.png](samples/motion_strip_16x9.png).

---

## CLI Commands

```bash
npm run setup                                                                # Hardware check & grain bake
npm run new -- my-video                                                      # Create project scaffold
npm run audio -- projects/<name> --lang auto --music auto --mood <mood>      # contemplative|warm|curious|cinematic|minimal
npm run validate -- projects/<name>                                          # Schema, JS compile & sync checks
npm run preview -- --project projects/<name> --format 16:9 --motion          # Contact sheet + motion strip
npm run draft -- --project projects/<name>                                   # Fast draft MP4
npm run final -- --project projects/<name> --format 16:9                     # Final MP4 (16:9 / 9:16 / 1:1)
npm run final -- --project projects/<name> --scene s05                       # Re-render one scene only
npm run gif -- --project projects/<name> --scene s01                         # Export animated GIF
npm run still -- --project projects/<name> --scene s03                       # Export static PNG
npm run thumbnail -- --project projects/<name>                               # Export 1280x720 thumbnail
npm run test:smoke                                                           # Visual regression check
```

---

## Repository Map

```text
code-video-studio/
├── AGENTS.md / CLAUDE.md   # Agent routing & rules
├── .agents/skills/         # Pipeline, art-direction, thumbnail & theme skills
├── themes/                 # bauhaus-risograph, sumi-manga, codex-blueprint, crimson-notebook, obsidian-signal
├── engine/                 # Renderer, audio pipeline, validator & API_REF.md
├── design/                 # Storyboard schema, archival grain & smoke baseline
├── docs/CREATIVE_ENGINE.md # Deep creative engine, audio & master prompt docs
├── samples/                # Multi-theme renders, hero GIF, contact sheet, frames & GIFs
└── projects/<name>/        # Your audio, scene code, storyboard & outputs
```

## Documentation

- [docs/CREATIVE_ENGINE.md](docs/CREATIVE_ENGINE.md) — Art direction, lighting, typography, audio mastering & custom themes
- [engine/API_REF.md](engine/API_REF.md) — Exact `api.*` drawing & animation signatures
- [AGENTS.md](AGENTS.md) — Routing map and rules loaded by AI coding agents
