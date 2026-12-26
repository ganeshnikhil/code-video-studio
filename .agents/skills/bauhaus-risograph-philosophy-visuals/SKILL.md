---
name: bauhaus-risograph-philosophy-visuals
description: >-
  Pluggable Tactile Bauhaus and Risograph Print theme (themes/bauhaus-risograph)
  for code-generated art videos, animated GIFs, and static posters on ANY topic
  (science, coding, history, art, explainers, philosophy). Enforces warm aged
  parchment & matte ink overprinting, existential scale contrast, tactile print
  textures, and English + Devanagari typography.
---

# Tactile Bauhaus & Risograph Print Theme (`themes/bauhaus-risograph`)

Apply this theme to **any subject**—a compiler explainer, quantum mechanics, ancient history, biography, or philosophical essay. Every frame should look like a hand-printed modernist art book on uncoated cotton stock—never a sterile digital slide.

## 1. Locked 60–30–10 Print Palette (`themes/bauhaus-risograph/tokens.json`)
- **60% Substrate**: Aged Parchment `#EAE0CC` (edge `#DED0B4`) for sunlit clarity, or Deep Matte Charcoal `#1A1917` for dramatic night/fracture beats. Never raw `#FFFFFF` or `#000000`.
- **30% Structural Ink**: Matte Charcoal `#1A1917` (on parchment) / Warm Ivory `#F3ECE0` (on charcoal) + Muted Ink `#595248`.
- **10% Matte Risograph Soy Inks** (`mix-blend-mode: multiply` on parchment, `±1.5–2.5px` drum misregistration):
  - Muted Ochre `#C49241` — warmth, energy, discovery, order.
  - Burnt Vermilion `#C84B31` — focal tension, signal, turning point, highlight.
  - Prussian Cobalt `#1E4D78` — structure, intellect, depth, cool contrast, void.
  - Physical overprints: Ochre + Cobalt → Bauhaus Olive; Ochre + Vermilion → Burnt Sienna.

## 2. Print Craft & Composition Signature
- **Scale Contrast (`1.0 : 0.42 : 0.08`)**: Pair one monumental form with crisp structural geometry and small human/detail anchors while preserving `≥45%` open substrate (*Ma*).
- **Tactile Print Over Glossy Digital Fill**: Prefer angled halftones (`#ht-ochre` 15°, `#ht-vermilion` 45°, `#ht-cobalt` 75° / `api.halftoneFill`), woodcut hatching (`api.woodcutShade`), and matte chiaroscuro over shiny digital gradients.
- **Unified Paper Grain**: Do NOT add live SVG `feTurbulence` filters—the engine's final FFmpeg pass applies a unified 12 fps archival cotton-paper grain + soft vignette automatically.

## 3. Typography & Bilingual Script Rules (English + Hindi)
- **Display**: `Futura` / `Avenir Next` bold (`-0.025em` monumental headlines; `0.24em` uppercase ONLY for Latin chapter kickers—always `letter-spacing: 0` on Devanagari so *shirorekha* bars never split).
- **Editorial / Quotes**: `Baskerville` / `Georgia` (italic for epigraphs & citations).
- **Devanagari / Hindi**: `Kohinoor Devanagari` / `Noto Sans Devanagari` (`font-weight: 600`, `line-height: 1.42`, `letter-spacing: 0`).
- **Frameless Captions**: Borderless typography with high-contrast inactive luminance (`0.78` on parchment, `0.84` on charcoal), auto-hidden on `editorial-type` cards; max 2 balanced lines (`≤78` chars) via `"breakAfter": true` inside `api.safeBox`.

## 4. Custom Print Assets & Thumbnails
- **Static SVG (`custom/sXX.svg`)**: Omit outer `<svg>` tag; design in `1920x1080` or `1080x1920`; apply `mix-blend-mode:multiply` with subtle `±2px` ink offsets and `#EAE0CC` knockouts beneath dark strokes.
- **Custom Canvas (`custom/sXX.js`)**: Pull colors from `api.shared` / `api.surface` and follow `engine/API_REF.md` + `atelier-art-director/SKILL.md`.
- **YouTube Thumbnails**: Always follow `.agents/skills/youtube-thumbnail/SKILL.md` using this theme's palette and tactile halftone/woodcut print finish.
