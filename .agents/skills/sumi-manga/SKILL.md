---
name: sumi-manga
description: >-
  Pluggable Sumi-e x Manga Washi Print theme (themes/sumi-manga) combining
  Japanese calligraphy brushwork, screentone halftones, hanko-red accents,
  living manga split-panels, and calm 6fps ink boil for storytelling, history,
  biographies, drama, and essays.
---

# Sumi-e × Manga Washi Print Theme (`themes/sumi-manga`)

Set `"theme": "sumi-manga"` in `storyboard.json` (or `--theme sumi-manga` at render time).

## 1. Visual Signature
- **Light (`parchment`)**: Warm Washi `#F4EFE6` + deep Sumi Charcoal `#141413` + Hanko Vermilion `#C9362B` + Indigo Wash `#2B4360`.
- **Dark (`charcoal`)**: Sumi Night `#121316` + Rice Ivory `#EFECE6` + Moon Gold `#E4C47C` + Crimson Seal `#D84A3A`.
- **Ink Weight & Screentone**: Favor variable-width `api.inkBrush()`, manga screentone `api.halftoneFill()` (`spacing: 7–9`), `api.actor(..., { style: 'ink' | 'woodblock' })`, and calm `boil: true` (`6fps`) on organic holds.

## 2. Manga & Anime Craft Laws
- **Sequential Panels**: Use `api.panels('manga-3' | 'triptych' | 'inset', [...], { reveals: [api.beat(0), api.beat(1), api.beat(2)] })` on multi-clause dramatic sequences (e.g., wide establishing left + close-up eyes/hands right).
- **Restrained Punctuation**: Reserve `api.focusLines()` and `api.impactFlash()` for **1–2 peak emotional turns** per video — preserve `≥45%` untouched washi *Ma* everywhere else.
- **Transitions**: Pair `transition: "ink-wipe"`, `"whip-left"`, and `"cut"` with high-contrast beats; keep reflective scenes on `"dissolve"`.
