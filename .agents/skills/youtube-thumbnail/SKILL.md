---
name: youtube-thumbnail
description: >-
  Psychology-driven, 100% code-generated high-CTR YouTube thumbnail designer
  for ANY topic (coding, science, finance, history, storytelling, philosophy)
  in English, Hindi, or Hinglish. Applies Kahneman System-1 pre-attentive
  contrast, Loewenstein curiosity-gap synergy, anti-repetition subject
  rotation (architecture, objects, crowds, paradoxes, or portraits — never
  face-centric bias), image-first subtle typography, and mandatory 320px
  mobile-feed verification using the studio's own Canvas2D/3D print engine
  (`custom/thumb.js` + `npm run thumbnail`) so packaging stays 100% honest
  to the 2D art video.
---

# YouTube Thumbnail — Psychology-First Code-Art Packaging Skill

Generate **100% code-based, honest-to-video, high-CTR YouTube thumbnails (authored on `1920x1080` canvas → Lanczos-exported at YouTube-native `1280x720` `<2 MB` + verified at `320px` mobile width)** on **any topic**. Never use photoreal AI selfies or styles that betray a 2D code-animated video; use the active theme (`themes/<theme>/tokens.json`) and Canvas2D/3D print craft (`custom/thumb.js`) for instant channel identity.

---

## 1. First-Principles Click Psychology (`0.3s` System-1 Capture)

1. **Pre-Attentive Capture (*Kahneman*)**: Scrolling thumbs lock onto **3 instant signals** before reading a word:
   - **Extreme Luminance Contrast (`≥70%` value jump)**: Blazing light or dark mass carving out of clean matte void.
   - **Pattern Interrupt / Anomaly**: Something outnumbered, split, broken, or physically impossible.
   - **Directional Visual Pull**: A bold silhouette, architectural leading line, cast shadow, or gaze pulling the eye straight to the tension.
2. **Curiosity Loop (*Loewenstein*) — Title × Thumbnail Synergy**:
   - The title states the hook or question; the thumbnail delivers the **visual stakes, paradox, or emotional tension**—never turn it into a wordy restatement of the title, and never recycle a single-scene simile prop from `custom/_lib.js` just for convenience.
   - Match the visual conflict strictly to the video's thesis (e.g., an architectural paradox for a systems breakdown, a severed artifact for a historical turning point, a stark scale threat for an asymmetric risk, or a 99-vs-1 silhouette split for a social essay — with `0–3` restrained words or **0 words** when the image speaks alone).
3. **5 Dramatic Archetypes (Pick 1)**:
   - **99-vs-1 Anomaly** *(uniform mass vs. 1 pattern-breaking hero)* · **Split Polarity** *(chaos/decay vs. clarity/order)* · **Scale Threat** *(tiny anchor vs. colossal looming mass)* · **Broken Mechanism** *(object/system cracked to reveal a lit core)* · **Impossible Paradox** *(one surreal visual contradiction)*.

---

## 2. Image-First Composition, Anti-Repetition & Subtle Typography

**THE IMAGE IS 85–95% OF THE CLICK. TEXT IS SUBTLE AND SECONDARY.**

1. **5 Visual Subject Families (Rotate Across Videos — ZERO Face-Centric or Prop-Menu Bias!)**:
   Invent fresh subjects strictly from the script's own world (never default to generic doorways, compasses, clocks, or mountains unless central to the thesis); a portrait/bust is **only 1 of 5 options** and never repeated back-to-back:
   - **Architectural & Environmental Scale** *(wide/low-angle tension between human scale and built or natural environment)*
   - **Symbolic Object / Broken Mechanism** *(zero faces: one tangible, script-native artifact cracked, halted, or illuminated from within)*
   - **Crowd / Relational / Silhouette Interaction** *(99-vs-1 tide, two silhouettes in profile, expressive hands, contradicting shadow)*
   - **Abstract / 3D Spatial Paradox** *(impossible perspective, fractured tonal plane, structural contradiction)*
   - **Sculptural Portrait / Bust / Mask** *(sparingly — vary angle/pose: 3/4 slumped, side profile, masked gesture rather than frontal stares)*
2. **Hard 3-Element Ceiling (*Hick's Law* — Zero Clutter)**:
   - **(1) One Dominant Visual Conflict** (`60–85%` of frame) + `≥35%` breathing negative void.
   - **(2) Strict 2-Value Chiaroscuro + 1 Accent**: Matte obsidian/charcoal (or luminous parchment/washi) + sculpted tonal mass + **ONE** accent color (vermilion, gold, or draft cyan).
   - **(3) Optional Subtle `0–3` Word Title/Tension** (never louder than the art).
   - **STRICTLY BANNED**: kickers, series numbers, subtitles, epigraphs, sentences, thick underline bars, yellow clickbait banners, text boxes, tiny ink swatches, registration crosshairs, or YouTube UI icons.
3. **3 Subtle Typography Treatments (Pick 1 — Never Shout!)**:
   - **A. Whisper Wide-Tracked Strip** *(`48–66px`, `12–20px` tracking, ivory + 1 accent word, `<6%` frame height — e.g. `A L O N E  ≠  L O N E L Y`)*
   - **B. Depth-Occluded Architectural Backdrop** *(1 short muted tonal word tucked **behind** the hero subject so foreground overlaps it in depth — e.g. `G O D`)*
   - **C. Quiet Compact Void Confession** *(`2–4` crisp words at `72–115px` tucked into empty negative space opposite an asymmetric subject — e.g. `THE / LIE`)*
   - **Truthfulness & Full-Thesis Visual Synthesis**: Both the **visual metaphor** and the **copy** must distill the **full video's central conflict and stakes**—never default to copying Scene 1's opening prop or narrow intro buzzwords like `TRAP`. Minimal crisp English works across both English and Hindi/Hinglish essay audiences; use bold Devanagari (`"Kohinoor Devanagari"`, `"Noto Sans Devanagari"`, `700`, **strict `letter-spacing: 0`**) whenever Hindi lands deeper emotionally.
4. **YouTube Safe Zones**: Keep bottom-right dead zone (`x > 0.80 * W`, `y > 0.82 * H`) **100% clear** of text and focal anchors (timestamp pill); keep outer padding `≥96px`.

---

## 3. Execution Workflow

1. **Intake**: Read `build/transcript_compact.txt` (or `storyboard.json`) + active `themes/<theme>/tokens.json` to extract the true thesis, tone, and working title (propose 3 titles if none supplied).
2. **Pitch 2–3 Diverse Concepts (Before Coding)**: Always draw options from **different Visual Subject Families** (never pitch 2 portrait concepts together):
   ```text
   OPTION A — [Archetype · Visual Subject Family]
   - Synergy: "[Working Title]" -> Thumbnail adds "[visual/emotional tension]"
   - Visual (85%+): [1 bold conflict + framing + chiaroscuro lighting]
   - Text (subtle 0–3 words): "[HOOK]" (or NONE) | Treatment: [Whisper Strip / Occluded Backdrop / Compact Void]
   ```
   Wait for user approval (or proceed directly when asked for autonomous generation).
3. **Code `projects/<name>/custom/thumb.js` & Render**:
   - Set `"thumbnail": { "surface": "charcoal" | "parchment", "customJs": "custom/thumb.js" }` in `storyboard.json` (bare function body receiving `api`, owning the full `1920x1080` canvas).
   - Use `api.setLight` (volumetric actor lighting + coherent `castShadow(..., { height })`), `api.smoothPath`, `api.drawPath`, `api.paperCut`, `api.woodcutShade`, `api.halftoneFill`, `api.material` (`glass` / `ice` / `damaged`), `api.foliage`, `api.space3d`, `api.spotFocus`, `api.vignette`, `api.actor` *(prefer over crude hand-coded human blobs)*, `api.inkBrush`, and restrained `ctx.fillText`.
   - Run `npm run thumbnail -- --project projects/<name>` *(outputs YouTube-ready `1280x720` `<2 MB` `output/<project>_thumbnail.png` + `build/thumb_320px.png`)*.
4. **Mandatory Dual-Scale Visual Inspection (`1920px` + `320px` Squint Test)**:
   Inspect **BOTH** images via `read_file` and verify:
   1. **0.3s Mobile Pop (`thumb_320px.png`)**: Instant figure-ground clarity and emotional pull at tiny phone size?
   2. **Subtle Typography & Truthfulness**: `0–3` restrained words (zero clutter/underlines/boxes), crisp *shirorekha* if Devanagari, faithful to the full video?
   3. **Contrast & Dead Zone**: High luminance separation and completely clear bottom-right timestamp corner (`x > 80%`, `y > 82%`)?
   4. **Craft & Honesty**: Clean silhouettes, anatomy, and gradients (zero missing limbs, box seams, or artifacts), 100% honest to this 2D code-art studio?
   If any check fails, refine `custom/thumb.js`, re-render, and re-inspect both sizes.
