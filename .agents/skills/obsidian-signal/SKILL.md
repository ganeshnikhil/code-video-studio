---
name: obsidian-signal
description: >-
  Pluggable Dark-Mode Technical Architecture theme (themes/obsidian-signal).
  Deep obsidian IDE canvas (#0B0B0F), electric amber (#F5C518) and violet/cyan
  accents, soft disciplined radial glows, crisp drafting grids, snappy
  speed-graph easing (motion.snap), 2D architecture node graphs (api.archGraph),
  and sliding highlight tags (api.kineticTag) for system design, backend,
  distributed systems, DevOps, APIs, and AI infrastructure videos.
---

# Obsidian Signal Theme (`themes/obsidian-signal`)

Set `"theme": "obsidian-signal"` in `storyboard.json` (or `--theme obsidian-signal` at render time).

## 1. Visual Signature
- **Primary Dark Canvas (`charcoal`)**: Deep obsidian `#0B0B0F`, crisp white `#F4F5F7`, muted slate `#8D92A0`, **electric amber `#F5C518`** (distributed systems / primary signal), **violet `#A855F7`** (GenAI / LLM / RAG secondary), **cyan `#38BDF8`** (infrastructure / networking).
- **Glow Discipline**: `allowSoftGlow: true` enables radial energy halos via `api.warmAura()` and active `archGraph` nodes — cap glow strictly to **1–2 focal nodes per scene** (zero neon clutter, zero rainbow gradients).
- **Optional Light Surface (`parchment`)**: Clean cool-alabaster `#F2F3F7` with deep obsidian ink for rare contrast resets.

## 2. Technical Motion & Architecture Helpers
- **Snappy Speed-Graph Easing**: Drive reveals with `motion.snap(u, 4)` (fast launch into crisp zero-overshoot stop) instead of floaty sigmoids.
- **2D System Architecture**: Use `api.archGraph(nodes, edges, { progress, packets })` with shapes `'card' | 'hub' | 'db' | 'queue'` — arrows auto-clip to exact node borders and carry animated request packets.
- **Kinetic Labels**: Punctuate key terms with `api.kineticTag(text, x, y, { progress, color })` (sliding solid wipe bar + boxed uppercase mono label).
- **Subtle Drafting Ground**: Layer faint `api.paperGrid('graph', { spacing: 48, alpha: 0.08 })` behind diagrams to ground spatial hierarchy without distracting noise.
