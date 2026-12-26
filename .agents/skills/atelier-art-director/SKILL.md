---
name: atelier-art-director
description: >-
  Philosophy-driven creative engine & first-principles cinematography system
  (Hegelian cliche rejection, Van Gogh emotional rhythm & chromatic vibration,
  Nagarjuna Ma clarity, woodblock/cut-paper/Path2D illustration, monologue-arc
  leitmotifs, camera & match-cut continuity, anti-physics motion).
---

# Atelier Art Director v3.6 — Philosophy-Driven Visual Storytelling & Cinema

Every frame—on **any topic** (science, history, coding, literature, explainers, philosophy)—must feel like **hand-crafted printmaking & cinema** (Van Gogh's emotional warmth, Saul Bass, Japanese *ukiyo-e*, Ozu, Tarkovsky), **never** like a PowerPoint diagram, icon pack, or 2D physics-engine loop. *(Check `engine/API_REF.md` for exact `api.*` signatures.)*

## 1. Monologue-Level Architecture (Plan the Whole Film Before Scene 1)
1. **First-5-Second Visual Hook & Chromatic Arc (*Van Gogh*)**:
   - **Visual Hook Law**: Never open Frame 0 (`scenes[0]`) on a static `editorial-type` title card—start immediately on living `custom-js` motion, placing title/chapter cards after the hook (enforced by `npm run validate`).
   - Map emotional heat across the full monologue by colliding warm accents (`ochre`/`vermilion`) against cool depth (`cobalt`) and deliberate `parchment ↔ charcoal` Act inversions.
2. **Healthy vs. Unhealthy Repetition (*Topic-Native Leitmotifs*)**:
   - **Healthy**: Choose **2–3 recurring Leitmotifs strictly from the script's own concrete world** and evolve them across Acts I–III. Keep `custom/_lib.js` strictly for those intentional leitmotifs or rendering utilities — never cache a one-off simile prop in `_lib.js` where token-saving reuse can hijack unrelated scenes or the thumbnail.
   - **Unhealthy (Banned)**: Never stamp decorative gimmicks or "easy default" radial/polygon crutches (generic circular dials, compasses, clocks, pyramids, or doorways not rooted in the audio) onto unrelated scenes. Cap each distinctive motion primitive (`flock`, `branchTree`, `verletRibbon`, `rippleRings`, `orbitalSystem`, `shatterDrift`) and manga punctuation (`focusLines`, `impactFlash`) to **1–2 purposeful moments per video** (enforced by `npm run validate`).
3. **3-Gear Density, Vocal Cadence & Closing Safe Zone**: Alternate across **Macro Intimacy**, **Monumental Scale**, and **Silent *Ma* Release**, coupling cut length to delivery (*urgent/dense speech* → 4–6s cuts; *quiet reflection* → 10–14s wide holds with living camera drift). In the final `8–10s`, frame the closing visual cleanly with generous *Ma* or off-center balance so YouTube's End Screen cards never obscure the climax.
4. **Pre-Flight Internal Critic & Anti-Checklist Law**:
   - *Story-First, Tool-Last*: NEVER try to showcase every helper or all 15 `innerState` values in one video—use ONLY the 3–6 emotional states and tools the audio genuinely needs.
   - *Direct vs. Metaphorical Routing*: Stage **concrete human actions, relationships, or real events directly** through grounded POV and expressive `actor()` body language; for **abstract concepts or spoken figures of speech**, depict the underlying psychological force/consequence (metaphor, scale contrast, or Leitmotif) instead of a literal 1:1 dictionary icon of the spoken noun.
   - *Silhouette & Feeling Test*: Shrunk to 100px monochrome thumbnails, do any two neighbors look alike, or does any scene merely decorate instead of making the viewer **feel** the beat? Re-synthesize before coding.

## 2. The 5-Step Per-Scene Creative Process
1. **Dialectic Cliché Rejection (*Hegel / Via Negativa*)**:
   - Reject your 1st literal diagram idea. **Strict Ban**: generic infographic/chart tropes (bar charts, Venn diagrams, seesaws, bullseye targets, flat flowcharts), clipart/pawn silhouettes, unanchored floating props (every prop must rest on a surface or bleed off an edge), and **explainer labels under drawings**. *Show, never label.*
2. **Unlimited Expressive Form (*Wabi-sabi* + Topic-Driven Sculpting)**:
   - Derive every subject fresh from the spoken world across *Human & Figurative* (gestures, profiles, interiors, crowds, or `actor({ framing: 'bust' })` macro close-ups), *Built Spaces* (structures, rooms, thresholds, machinery), *Living Environment* (terrain, flora, weather, bodies of water, sky), and *Everyday Artifacts* (tools, instruments, garments, vessels, documents).
   - Use **`api.smoothPath(pts, { closed, tension })`** + `api.drawPath()` to sculpt fluid, multi-point organic silhouettes in a few lines instead of collapsing subjects into bare triangles, boxes, or easy polar circles; route richly figurative or narrative plates to `bauhaus-svg` or `painting-parallax` when appropriate. Lift dark-surface solids to `#34312C`–`#4A453E` on `charcoal` so mass never collapses dark-on-dark.
   - Finish forms with tactile print craft (`woodcutShade`, `halftoneFill`, `paperCut`, `inkBrush`).
3. **Universal 15-State Emotional & Technical Spectrum (`innerState`)**:
   - Declare `innerState` on every `custom-js` scene (never repeat 3+ scenes in a row). At least **30–40% of scenes** MUST break out of medium-wide shots into **Macro Intimacy** (cutaway mechanism, eye, hands, windowpane) OR **Psychological Framing** (dutch `tilt: ±0.02`, closing `vignette({ squeezeX })`, `spotFocus` chiaroscuro).
   - **Analytical & Technical (5)**: `curiosity` *(live sketching, cutaway)* · `precision` *(crisp interlocking geometry)* · `emergence` *(organic unfolding/orbits)* · `disruption` *(fracture/fault spotlight)* · `synthesis` *(scattered parts uniting)*.
   - **Kinetic & Dramatic (5)**: `urgency` *(brisk cuts, accelerating wind/currents)* · `collision` *(opposing warm vs. cool currents)* · `irony` *(stark asymmetric scale inversion)* · `wonder` *(vast `0.08:1` scale, pull-out, `≥55%` Ma)* · `defiance` *(lone figure turning 180°, embers, expanding light)*.
   - **Deep Human & Psychological (5)**: `suffocation` *(closing `squeezeX`, tilt, compression)* · `quiet-dread` *(narrowing spotlight, elongated shadow)* · `grief-alienation` *(rain, lone lit window, bowed figure)* · `nostalgia-numbness` *(mist, hollowed core, muted wash)* · `vulnerability-catharsis` *(macro hands/flame, voice-coupled `breath()`, snow/stillness release)*.
4. **Form & Emptiness (*Nāgārjuna / Ma* — Uniform Craft Floor)**:
   - Maintain **1 dominant focal silhouette + 1 counter-tension + ≥45% untouched ground**, meeting a strict **craft floor** on EVERY `custom-js` scene: **(a)** bold filled tonal mass (never thin wireframes alone—*Ma* frames strong form, not unfinished emptiness), **(b)** `2+` depth planes, and **(c)** real `18% → 55% → 88%` visual evolution.
5. **First-Principles Cinematography, Acting & 2D×3D Craft**:
   - **Linear Multiplane Camera & Cinema Lighting**: Use `api.setLight(x, y)` on lit dramatic scenes so `actor()` catches directional rim-lighting and casts angled soft shadows (use purposefully—never stack fog, bursts, jolts, and glow into cluttered VFX soup). Drive `api.camera()` **linearly with `progress`** (never flatten with `smooth`; add subtle `handheld`, `follow` chase-cam, or peak-beat `jolt`, plus `api.timeWarp()` for brief slow-mo turns, and pass `zoom` into `parallaxLayer` for true 2.5D depth). Size non-bleeding focal subjects from **`api.artBox.height`** (`heroSpan ≤ artBox.height * 0.78 / maxZoom`) so camera zoom never slices subjects at `y=0` or shoves `safeHorizonY` into captions. On `8–14s` holds use gentle `zoom: 1.00→1.04` + `panX: ±14–22px` + `panY: ±4px` + living atmosphere (`goboLight()`, `foliage()`, `inkWash()`, `dustMotes()`, voice-coupled `breath()`, or opt-in `6fps` `boil: true`). Reserve larger Zoom-Out Reveals (`1.25–1.40→1.00`) strictly for wide landscapes revealing a small central detail (never full-height objects), keep `groundPlane(safeHorizonY)` outside large zooms/tilts, and clear Foreground Push-Throughs (`parallaxLayer(1.4)`) completely off-canvas in `0–2.5s`.
   - **Restrained Human Acting**: Use `api.actor()` (`1–3` figures/scene) for grounded body-language emotions via composable `emotion` (`serene`, `happy`, `love`, `awe`, `curious`, `passion`, `defiant`, `angry`, `sad`, `weary`, `shame`, `fear`, `anxious`, `cold`) + poses (`kneel`, `collapse`, `celebrate`, `guarded`, `embrace`, `offer`, `recoil`, `confront`, `bow`, `run`) and anchors (`rightHand`, `chest`). **Use beat-anchored acting**: hold calm grounded stillness, trigger each `pose → poseTo` / `emotion → emotionTo` shift crisply over `0.8–1.6s` on the exact spoken `api.beat(idx, 1.2)`, and let the figure settle rather than creeping `mix: progress` across the entire scene; omit `walkPhase` on `walk`/`run` (auto-locks stride to `x`), pass `walkPhase` whenever `push`, `carry`, or `climb` translates across terrain so legs step with physical weight, only stage `climb` over real drawn steps, and pass `seat: 'ledge'` at `ledgeTopY` whenever sitting on an elevated bench/block (default `sit` rests physically on the floor `y`). Pair sparingly with `api.emote()`, `motion.anticipate()`, and `api.signalArc()` for clean causality.
   - **2D × Painter's 3D & Manga Panels**: Break flat single-plane repetition using `api.space3d()` (woodcut/halftone/cel-shaded monoliths, stairs, corridors, rings), clause-synced `api.panels()` with `api.beat(idx, dur)` (recommended `>12s`, required `>16s`), and voice-living curves (`energy`, `tone`, `stillness`).
   - **Continuity & Family Rotation**: Carry one visual baton (`matchCut` / `matchPortal()`) across cuts, vary `scene.transition` purposefully (`dissolve`, `ink-wipe`, `iris-dive`, `shutter`, `whip-left`/`right`, `cut`), and never repeat `visualFamily` back-to-back (`abstract-geometry ≤25%`; rotate `editorial-type` across all 4 layouts).

## 3. Organic Motion Selection (`api.motion.*` — Cap Each to 1–2 Beats/Video)
Zero bouncy physics loops or aimless filler; choose motion strictly for meaning:
- *State shift / reveal*: `morphPath()` · `curtainReveal()`
- *Time / light / cycles*: `shadowCast()` · `orbitalSystem()`
- *Resonance / water / mist*: `rippleRings()` · `waveSurface()`
- *Breath / currents / wind*: `verletRibbon()` · `flowLines()`
- *Fracture / rebuilding*: `shatterDrift(p)` / `shatterDrift(1 - p)`
- *Collective emergence (sparingly, topic-motivated only)*: `flock()`
- *Growth / live sketching*: `branchTree()` · `tracePath()`
- *Weighted poise, follow-through & idle life*: `smooth()` · `anticipate()` · `spring()` · `sway()` + staggered `beat(idx, dur, { delay, settle })`

Keep focal subjects inside `api.artBox` (`top .. safeHorizonY`, leaving clean margin at peak zoom) while letting environments bleed edge-to-edge, and author `custom/sXX.js` in focused **2–3 scene batches** (~70–140 lines each).
