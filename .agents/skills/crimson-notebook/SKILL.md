---
name: crimson-notebook
description: >-
  Pluggable Editorial Science Magazine & Engineering Notebook theme
  (themes/crimson-notebook). Warm cream dotted-grid stock alternating with deep
  charcoal, disciplined burgundy/crimson highlights, italic serif key concepts,
  die-cut sticker silhouettes, token attention arcs, and 2D vector plots for
  AI, coding, math, science, economics, and structured explainers.
---

# Crimson Notebook Theme (`themes/crimson-notebook`)

Set `"theme": "crimson-notebook"` in `storyboard.json` (or `--theme crimson-notebook` at render time).

## 1. Visual Signature
- **Light (`parchment`)**: Warm notebook cream `#F5F0E6`, charcoal ink `#181619`, muted slate `#645E66`, **burgundy `#8C1D35`** highlight, bronze `#B37E38`, drafting blue `#2D4C6B`.
- **Dark (`charcoal`)**: Deep editorial obsidian `#121113`, warm ivory ink `#F3EDE2`, cool-gray `#9B959C`, **luminous crimson `#D9415D`** highlight, warm bronze `#DFB26A`, slate cyan `#7CA9CC`.
- **Discipline**: Reserve burgundy/crimson strictly for the **single most important concept** on screen — key term, active token pill, peak attention arc, or hero vector shift. Leave secondary nodes in muted grays.

## 2. Magazine & Notebook Craft Helpers
- **Notebook Ground**: Pair `api.paperGrid('dots')` (research-notebook dots) or `api.paperGrid('graph')` with optional `api.paperGrid('pcb-border')` strictly framing outer edges so center *Ma* stays clean.
- **Die-Cut Sticker Pop**: Pass `{ borderW: 6, borderColor: '#FAF6EE' }` to `api.paperCut()` so ink/crosshatch illustrations lift off the canvas like crisp paper cutouts.
- **Weighted Relations**: Use `api.tokenFlow(tokens, { links, progress })` for attention arcs, causal chains, etymology, grammar, or execution flow — active concepts automatically render in burgundy *serif italic*.
- **Meaning & Vector Motion**: Use `api.coordPlot({ points, xLabel, yLabel, progress })` to physically slide labeled pills across a clean dotted 2D plane (`from → to`) so motion itself explains the math.
- **Typography Pairing**: Use `serif` *italic* for conceptual anchor words (`attention`, `entropy`, `equilibrium`) and `mono` tabular digits for IDs, weights, and coordinates.
