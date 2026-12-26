---
name: classical-painting-philosophy-visuals
description: >-
  Companion visual skill for rare emotional/narrative hook scenes using
  Romanticism or Baroque chiaroscuro paintings with 2.5D parallax
  (renderer=painting-parallax), unified with the active theme tokens and
  final FFmpeg archival grain pass.
---

# Classical Painting & 2.5D Parallax Companion System

Use sparingly (**0–2 beats per video**, only when a narrative hook genuinely benefits from classical fine-art depth or the user explicitly asks for painting visuals). For normal scenes, use `custom-js` (primary renderer) instead of generating images.

## 1. Zero-Whiplash Anchors
To cut seamlessly between `painting-parallax` and code-rendered scenes without visual shock:
- Always set `"surface": "charcoal"` (`#1A1917` deep matte umber-obsidian ground).
- Match image prompts to the shared chiaroscuro palette: **60% deep obsidian-umber shadow**, **30% smoky pewter mist**, **10% warm antique gold (`#D9A85B`) / muted ochre (`#C49241`) rim light**.
- Reserve generous dark negative space in the lower third (`y > 0.63 * H` in `16:9`) so frameless subtitles read cleanly over the painting.
- Let the final FFmpeg archival grain + vignette pass unify the painting onto the exact same physical substrate as the rest of the film.

## 2. Storyboard Configuration (v3.6 Schema)
```json
{
  "id": "s01",
  "start": 0.0,
  "end": 5.2,
  "renderer": "painting-parallax",
  "surface": "charcoal",
  "transition": "dissolve",
  "visualFamily": "surreal-collage",
  "innerState": "quiet-dread",
  "intent": "Baroque chiaroscuro opening hook with glacial push-in",
  "props": {
    "image": "input/hook_painting.jpg",
    "scaleStart": 1.03,
    "scaleEnd": 1.11,
    "panXStart": 0,
    "panXEnd": -14,
    "panYStart": 12,
    "panYEnd": -12
  },
  "captions": []
}
```
Keep motion glacially slow and contemplative (`scale` delta `≤ 0.08`, linear drift, no bounce).
