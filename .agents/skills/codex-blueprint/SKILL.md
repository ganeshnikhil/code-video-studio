---
name: codex-blueprint
description: >-
  Pluggable Renaissance Codex x Neo-Blueprint 3D theme (themes/codex-blueprint)
  combining Da Vinci vellum sepia schematics with deep Prussian blueprint slate,
  Painter's 3D architecture (api.space3d), and luminous signal arcs for coding,
  science, AI, engineering, finance, and historical invention videos.
---

# Renaissance Codex × Neo-Blueprint 3D Theme (`themes/codex-blueprint`)

Set `"theme": "codex-blueprint"` in `storyboard.json` (or `--theme codex-blueprint` at render time).

## 1. Visual Signature
- **Light (`parchment`)**: Aged Da Vinci Vellum `#EFE6D2` + Iron-Gall Sepia `#2A2118` + Vermilion Diagram `#B8422C` + Prussian Draft Blue `#1D4B73`.
- **Dark (`charcoal`)**: Deep Prussian Blueprint `#0E1A26` + Chalk Ivory `#EDF2F7` + Luminous Amber `#EAB65D` + Draft Cyan `#6FB3E0`.
- **Texture Contract**: Crisp drafting lines (`boil: false` on schematics/3D blueprints) with subtle warm luminous glow (`allowSoftGlow: true`) for energy, light shafts, and data signals.

## 2. 2.5D / 3D & Technical Storytelling Laws
- **Painter's 3D Worlds**: Use `api.space3d({ ortho: true | false, yaw, pitch })` with `box`, `prism`, `stairs`, `ring`, `grid`, and `corridor` shaded with `shade: 'woodcut' | 'cel' | 'halftone'` for rotating systems, architectures, optical paths, and Monument-Valley spaces.
- **Zero PowerPoint Clichés**: Connect nodes via curved engraved `api.signalArc()` and staged `api.beat(idx, dur)` reveals — never box-and-arrow flowcharts or bar charts.
- **Transitions**: Pair `transition: "shutter"`, `"iris-dive"`, and `"dissolve"` for clean architectural reveals.
