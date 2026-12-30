// ============================================================================
// ATELIER ORGANIC CINEMA MOTION & ARTISTIC PHYSICS KIT (v3.3 — Zero Dependencies)
// Lightweight, 100% deterministic, frame-locked motion primitives for ANY topic:
//   - smooth / thereAndBack / spring (Manim-inspired poise & weighted inertia)
//   - tracePath (live master-draftsman progressive sketching along arc length)
//   - morphPath (poetic silhouette-to-silhouette metamorphosis)
//   - verletRibbon (pre-baked fixed-dt soft cloth/cloak/reed/lantern physics)
//   - flowLines (silky RK2 vector-field streamlines for wind/water/currents)
//   - flock (pre-baked deterministic Boids murmuration — use sparingly!)
//   - branchTree (organic recursive growth for trees/roots/deltas/lineages)
//   - rippleRings (concentric acoustic/water/raindrop resonance waves)
//   - shadowCast (Expressionist moving-light dynamic shadow projection)
//   - curtainReveal (theatrical iris/page/blinds/horizon/ink-wipe unmasking)
//   - orbitalSystem (elliptical celestial/astrolabe/harmonic orbits with trails)
//   - waveSurface (Hokusai multi-harmonic sea/dune/mist terrain silhouette)
//   - shatterDrift (deterministic fracture apart OR reverse-assembly into unity)
// ============================================================================

(function () {
  const simCache = new Map();
  function cacheGetOrBuild(key, builder) {
    let v = simCache.get(key);
    if (!v) {
      v = builder();
      if (simCache.size > 48) {
        const firstKey = simCache.keys().next().value;
        simCache.delete(firstKey);
      }
      simCache.set(key, v);
    }
    return v;
  }

  function mulberry32(seed) {
    let a = seed | 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  // Resample a polyline to N evenly-spaced points by cumulative arc length
  function resamplePolyline(pts, n = 64, closed = false) {
    if (!pts || pts.length < 2) return pts || [];
    const src = closed ? [...pts, pts[0]] : pts;
    const cum = [0];
    for (let i = 1; i < src.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]));
    }
    const total = cum[cum.length - 1] || 1;
    const out = [];
    const denom = closed ? n : Math.max(1, n - 1);
    let seg = 0;
    for (let k = 0; k < n; k++) {
      const target = (k / denom) * total;
      while (seg < cum.length - 2 && cum[seg + 1] < target) seg++;
      const d0 = cum[seg];
      const d1 = cum[seg + 1];
      const u = d1 > d0 ? (target - d0) / (d1 - d0) : 0;
      out.push([
        src[seg][0] + (src[seg + 1][0] - src[seg][0]) * u,
        src[seg][1] + (src[seg + 1][1] - src[seg][1]) * u,
      ]);
    }
    return out;
  }

  function createMotionHelpers(ctx, W, H, rand, inkBrush, sceneId, sceneT, sceneDuration) {
    let verletCallIdx = 0;
    let flockCallIdx = 0;
    // 1. Manim-style smooth sigmoid inflection & weighted spring (zero cartoon bounce)
    function smooth(u, inflection = 10) {
      const x = clamp01(u);
      const err = 1 / (1 + Math.exp(inflection * 0.5));
      const s = 1 / (1 + Math.exp(-inflection * (x - 0.5)));
      return clamp01((s - err) / (1 - 2 * err));
    }

    // Snappy After-Effects speed-graph exponential ease-out (zero overshoot, engineered stop)
    function snap(u, power = 4) {
      const x = clamp01(u);
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      return clamp01(1 - Math.pow(2, -Math.max(1, power) * 2.5 * x));
    }

    function thereAndBack(u) {
      const x = clamp01(u);
      return smooth(x < 0.5 ? x * 2 : (1 - x) * 2);
    }

    // Weighted Anticipation -> Action -> Settle curve (zero rubbery cartoon bounce)
    function anticipate(u, pullback = 0.08) {
      const x = clamp01(u);
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      const pb = Math.max(0, Math.min(0.22, pullback));
      if (x < 0.24) {
        const k = x / 0.24;
        return -pb * Math.sin(k * Math.PI);
      }
      const k = (x - 0.24) / 0.76;
      return smooth(k, 8.5);
    }

    function spring(u, { damping = 0.88, stiffness = 10 } = {}) {
      const x = clamp01(u);
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      const w = stiffness;
      const z = Math.max(0.55, Math.min(1.4, damping));
      const env = Math.exp(-z * w * x);
      if (z >= 1) {
        return clamp01(1 - env * (1 + w * x));
      }
      const wd = w * Math.sqrt(1 - z * z);
      const val = 1 - env * (Math.cos(wd * x) + (z * w / wd) * Math.sin(wd * x));
      // Blend smoothly into exact 1.0 near end so holds never jump
      const endBlend = x > 0.85 ? (x - 0.85) / 0.15 : 0;
      return val * (1 - endBlend) + endBlend;
    }

    // Non-repeating multi-harmonic organic sway in [-amp, +amp] for living idle drift (lanterns, mist, branches, boats)
    function sway(seed = 1, amp = 1, speed = 1, t = sceneT) {
      const p = (Number(seed) || 1) * 1.73205;
      const tt = (Number(t) || 0) * (Number(speed) || 1);
      return (
        Math.sin(tt * 0.618 + p) * 0.52 +
        Math.sin(tt * 1.131 + p * 1.9) * 0.31 +
        Math.sin(tt * 1.877 + p * 0.6) * 0.17
      ) * (Number(amp) || 1);
    }

    // 2. Live Master-Draftsman Progressive Sketching along exact arc length
    function tracePath(pts, progress = 1, {
      color = '#1A1917', width = 2.6, maxW = 7, minW = 1.4, taper = false, alpha = 1, closed = false,
    } = {}) {
      const p = clamp01(progress);
      if (!pts || pts.length < 2 || p <= 0.002) return [];
      const src = closed ? [...pts, pts[0]] : pts;
      const cum = [0];
      for (let i = 1; i < src.length; i++) {
        cum.push(cum[i - 1] + Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]));
      }
      const total = cum[cum.length - 1] || 1;
      const maxDist = total * p;
      const sub = [src[0]];
      for (let i = 1; i < src.length; i++) {
        if (cum[i] <= maxDist) {
          sub.push(src[i]);
        } else {
          const prev = cum[i - 1];
          const u = (maxDist - prev) / Math.max(1e-6, cum[i] - prev);
          sub.push([
            src[i - 1][0] + (src[i][0] - src[i - 1][0]) * u,
            src[i - 1][1] + (src[i][1] - src[i - 1][1]) * u,
          ]);
          break;
        }
      }
      if (sub.length < 2) return sub;
      if (taper && typeof inkBrush === 'function') {
        inkBrush(sub, { color, maxW, minW, alpha });
      } else {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(sub[0][0], sub[0][1]);
        for (let i = 1; i < sub.length; i++) ctx.lineTo(sub[i][0], sub[i][1]);
        ctx.stroke();
        ctx.restore();
      }
      return sub;
    }

    // 3. Poetic Silhouette-to-Silhouette Metamorphosis (returns interpolated pts for clipping too!)
    function morphPath(ptsA, ptsB, progress = 0.5, {
      samples = 64, fill = null, stroke = null, strokeW = 2.2, alpha = 1, closed = true, blend = null, draw = true,
    } = {}) {
      const k = smooth(clamp01(progress));
      const a = resamplePolyline(ptsA, samples, closed);
      const b = resamplePolyline(ptsB, samples, closed);
      const out = new Array(samples);
      for (let i = 0; i < samples; i++) {
        out[i] = [
          a[i][0] + (b[i][0] - a[i][0]) * k,
          a[i][1] + (b[i][1] - a[i][1]) * k,
        ];
      }
      if (draw && out.length >= 2) {
        ctx.save();
        if (blend) ctx.globalCompositeOperation = blend;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(out[0][0], out[0][1]);
        for (let i = 1; i < out.length; i++) ctx.lineTo(out[i][0], out[i][1]);
        if (closed) ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.lineJoin = 'round'; ctx.stroke(); }
        ctx.restore();
      }
      return out;
    }

    // 4. Deterministic Pre-Baked Verlet Ribbon / Cloak / Reed / Lantern Cord (O(1) lookup at any t!)
    function verletRibbon(anchorFn, {
      nodes = 12, segLen = 18, gravity = 0.40, windFn = null, stiffness = 4,
      t = sceneT, duration = sceneDuration, color = '#1A1917', width = 3.0, maxW = 7, minW = 1.4,
      taper = false, alpha = 0.9, draw = true, key = 'default',
    } = {}) {
      const simFps = 30;
      const totalSteps = Math.max(2, Math.ceil((Math.max(1, duration) + 0.5) * simFps));
      const callKey = key === 'default' ? `default#${verletCallIdx++}` : key;
      const cacheKey = `verlet:${sceneId}:${W}x${H}:${callKey}:${nodes}:${segLen}:${gravity}:${totalSteps}`;
      const frames = cacheGetOrBuild(cacheKey, () => {
        const toV2 = (v) => Array.isArray(v) ? [v[0], v[1]] : [v?.x ?? v?.vx ?? 0, v?.y ?? v?.vy ?? 0];
        const [ax0, ay0] = toV2(anchorFn(0));
        const pos = [];
        const old = [];
        for (let i = 0; i < nodes; i++) {
          pos.push([ax0, ay0 + i * segLen]);
          old.push([ax0, ay0 + i * segLen]);
        }
        const history = new Array(totalSteps);
        for (let step = 0; step < totalSteps; step++) {
          const st = step / simFps;
          const [ax, ay] = toV2(anchorFn(st));
          pos[0][0] = ax; pos[0][1] = ay;
          const drag = windFn ? 0.91 : 0.96;
          for (let i = 1; i < nodes; i++) {
            const vx = (pos[i][0] - old[i][0]) * drag;
            const vy = (pos[i][1] - old[i][1]) * drag;
            old[i][0] = pos[i][0];
            old[i][1] = pos[i][1];
            if (windFn) {
              const rawW = toV2(windFn(st, i / nodes));
              // Natural aerodynamic cloth billow: prevents raw wind from turning scarves/banners into stiff horizontal rods!
              const wave = 0.65 + 0.35 * Math.sin(st * 5.2 - i * 0.82);
              const lift = Math.sin(st * 4.4 - i * 0.95) * Math.min(0.45, Math.abs(rawW[0]) * 0.16);
              pos[i][0] += vx + rawW[0] * 0.38 * wave;
              pos[i][1] += vy + gravity + (rawW[1] || 0) * 0.38 + lift;
            } else {
              const wv = Math.sin(st * 1.4 + i * 0.35) * 0.28;
              pos[i][0] += vx + wv;
              pos[i][1] += vy + gravity;
            }
          }
          for (let iter = 0; iter < stiffness; iter++) {
            pos[0][0] = ax; pos[0][1] = ay;
            for (let i = 0; i < nodes - 1; i++) {
              const dx = pos[i + 1][0] - pos[i][0];
              const dy = pos[i + 1][1] - pos[i][1];
              const d = Math.hypot(dx, dy) || 0.001;
              const diff = (d - segLen) / d;
              if (i === 0) {
                pos[i + 1][0] -= dx * diff;
                pos[i + 1][1] -= dy * diff;
              } else {
                pos[i][0] += dx * diff * 0.5;
                pos[i][1] += dy * diff * 0.5;
                pos[i + 1][0] -= dx * diff * 0.5;
                pos[i + 1][1] -= dy * diff * 0.5;
              }
            }
          }
          history[step] = pos.map((p) => [p[0], p[1]]);
        }
        return history;
      });

      const idx = Math.max(0, Math.min(frames.length - 1, Math.floor(Math.max(0, t) * simFps)));
      const pts = frames[idx];
      if (draw && pts.length >= 2) {
        tracePath(pts, 1, { color, width, maxW, minW, taper, alpha });
      }
      return pts;
    }

    // 5. Silky RK2 Vector-Field Streamlines (wind valleys, river currents, parting flow)
    function flowLines(fieldFn, seeds, {
      steps = 28, stepLen = 11, progress = 1, color = '#1E4D78', width = 1.6, alpha = 0.40, taper = false, maxW = 4.2, minW = 0.8,
    } = {}) {
      const p = clamp01(progress);
      if (p <= 0.002 || !seeds || !seeds.length) return [];
      const toV2 = (v) => Array.isArray(v) ? [v[0], v[1]] : [v?.vx ?? v?.x ?? 0, v?.vy ?? v?.y ?? 0];
      const paths = [];
      for (let s = 0; s < seeds.length; s++) {
        let [x, y] = toV2(seeds[s]);
        const pts = [[x, y]];
        for (let k = 0; k < steps; k++) {
          const [vx1, vy1] = toV2(fieldFn(x, y, sceneT));
          const l1 = Math.hypot(vx1, vy1) || 1;
          const mx = x + (vx1 / l1) * stepLen * 0.5;
          const my = y + (vy1 / l1) * stepLen * 0.5;
          const [vx2, vy2] = toV2(fieldFn(mx, my, sceneT));
          const l2 = Math.hypot(vx2, vy2) || 1;
          x += (vx2 / l2) * stepLen;
          y += (vy2 / l2) * stepLen;
          pts.push([x, y]);
        }
        tracePath(pts, p, { color, width, maxW, minW, taper, alpha });
        paths.push(pts);
      }
      return paths;
    }

    // 6. Deterministic Pre-Baked Organic Flock / Boids (birds, autumn leaves, crowds — O(1) lookup!)
    function flock({
      count = 36, bounds = { x: 0, y: 0, w: W, h: H * 0.72 },
      attract = null, avoid = null, speed = 3.2, sepDist = 30, aliDist = 66, cohDist = 82,
      t = sceneT, duration = sceneDuration, seed = 17, key = 'default',
    } = {}) {
      const simFps = 30;
      const totalSteps = Math.max(2, Math.ceil((Math.max(1, duration) + 0.5) * simFps));
      const callKey = key === 'default' ? `default#${flockCallIdx++}` : key;
      const cacheKey = `flock:${sceneId}:${W}x${H}:${callKey}:${count}:${seed}:${speed}:${totalSteps}`;
      const frames = cacheGetOrBuild(cacheKey, () => {
        const rng = mulberry32(seed + count * 31);
        const agents = [];
        for (let i = 0; i < count; i++) {
          const ang = (rng() - 0.5) * 1.2;
          agents.push({
            x: bounds.x + rng() * bounds.w,
            y: bounds.y + rng() * bounds.h,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
          });
        }
        const history = new Array(totalSteps);
        for (let step = 0; step < totalSteps; step++) {
          const st = step / simFps;
          const att = typeof attract === 'function' ? attract(st) : attract;
          const avd = typeof avoid === 'function' ? avoid(st) : avoid;
          for (let i = 0; i < count; i++) {
            const a = agents[i];
            let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0;
            let ac = 0, cc = 0;
            for (let j = 0; j < count; j++) {
              if (i === j) continue;
              const b = agents[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const d = Math.hypot(dx, dy) || 0.001;
              if (d < sepDist) { sx -= dx / d; sy -= dy / d; }
              if (d < aliDist) { ax += b.vx; ay += b.vy; ac++; }
              if (d < cohDist) { cx += b.x; cy += b.y; cc++; }
            }
            if (ac > 0) { a.vx += ((ax / ac) - a.vx) * 0.04; a.vy += ((ay / ac) - a.vy) * 0.04; }
            if (cc > 0) { a.vx += ((cx / cc) - a.x) * 0.0018; a.vy += ((cy / cc) - a.y) * 0.0018; }
            a.vx += sx * 0.14; a.vy += sy * 0.14;
            if (att) {
              const attX = Array.isArray(att) ? att[0] : att.x;
              const attY = Array.isArray(att) ? att[1] : att.y;
              if (Number.isFinite(attX) && Number.isFinite(attY)) {
                a.vx += (attX - a.x) * 0.0012;
                a.vy += (attY - a.y) * 0.0012;
              }
            }
            if (avd) {
              const avdX = Array.isArray(avd) ? avd[0] : avd.x;
              const avdY = Array.isArray(avd) ? avd[1] : avd.y;
              const rad = (Array.isArray(avd) ? avd[2] : (avd.radius ?? avd.r)) || 130;
              if (Number.isFinite(avdX) && Number.isFinite(avdY)) {
                const dx = a.x - avdX, dy = a.y - avdY;
                const d = Math.hypot(dx, dy) || 1;
                if (d < rad) { a.vx += (dx / d) * 0.65; a.vy += (dy / d) * 0.65; }
              }
            }
            // Gentle soft bounds margin turning
            const m = 60;
            if (a.x < bounds.x + m) a.vx += 0.22;
            if (a.x > bounds.x + bounds.w - m) a.vx -= 0.22;
            if (a.y < bounds.y + m) a.vy += 0.22;
            if (a.y > bounds.y + bounds.h - m) a.vy -= 0.22;

            const sp = Math.hypot(a.vx, a.vy) || 1;
            a.vx = (a.vx / sp) * speed;
            a.vy = (a.vy / sp) * speed;
            a.x += a.vx;
            a.y += a.vy;
          }
          history[step] = agents.map((a) => ({ x: a.x, y: a.y, vx: a.vx, vy: a.vy, angle: Math.atan2(a.vy, a.vx) }));
        }
        return history;
      });
      const idx = Math.max(0, Math.min(frames.length - 1, Math.floor(Math.max(0, t) * simFps)));
      return frames[idx];
    }

    // 7. Organic Recursive Growth (trees, roots, river deltas, historical lineages)
    function branchTree(x, y, {
      angle = -Math.PI * 0.5, len = 128, depth = 5, spread = 0.42, decay = 0.72,
      progress = 1, sway = 0.035, t = sceneT, color = '#1A1917', maxW = 9,
      blossomColor = null, blossomR = 6, alpha = 0.92, seed = 11,
    } = {}) {
      const p = clamp01(progress);
      if (p <= 0.005) return [];
      const rng = mulberry32(seed);
      const tips = [];
      const maxDepth = Math.max(1, Math.min(7, depth));

      function grow(x0, y0, ang, l, d) {
        const levelStart = (maxDepth - d) / maxDepth;
        const levelP = smooth((p - levelStart * 0.65) / 0.35);
        if (levelP <= 0.01) return;
        const wind = Math.sin(t * 0.9 + d * 1.1 + x0 * 0.008) * sway * (maxDepth - d + 1);
        const curAng = ang + wind;
        const curLen = l * levelP;
        const x1 = x0 + Math.cos(curAng) * curLen;
        const y1 = y0 + Math.sin(curAng) * curLen;
        const mx = (x0 + x1) * 0.5 + Math.cos(curAng + Math.PI * 0.5) * curLen * 0.08 * (rng() - 0.5);
        const my = (y0 + y1) * 0.5 + Math.sin(curAng + Math.PI * 0.5) * curLen * 0.08 * (rng() - 0.5);

        const w = Math.max(1.2, maxW * Math.pow(d / maxDepth, 1.25));
        if (typeof inkBrush === 'function') {
          inkBrush([[x0, y0], [mx, my], [x1, y1]], { color, maxW: w, minW: w * 0.55, alpha });
        } else {
          ctx.save();
          ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.globalAlpha = alpha;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
          ctx.restore();
        }

        if (d <= 1) {
          tips.push([x1, y1]);
          if (blossomColor && levelP > 0.5) {
            ctx.save();
            ctx.fillStyle = blossomColor;
            ctx.globalAlpha = alpha * 0.85 * ((levelP - 0.5) * 2);
            ctx.beginPath(); ctx.arc(x1, y1, blossomR * levelP, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          return;
        }
        const j1 = (rng() - 0.5) * 0.16;
        const j2 = (rng() - 0.5) * 0.16;
        grow(x1, y1, curAng - spread + j1, l * (decay + (rng() - 0.5) * 0.06), d - 1);
        grow(x1, y1, curAng + spread + j2, l * (decay + (rng() - 0.5) * 0.06), d - 1);
      }

      grow(x, y, angle, len, maxDepth);
      return tips;
    }

    // 8. Concentric Acoustic / Raindrop / Resonance Ripple Rings
    function rippleRings(cx, cy, {
      count = 5, maxR = 220, speed = 0.42, t = sceneT, color = '#1E4D78',
      width = 1.8, alpha = 0.55, aspectY = 1.0,
    } = {}) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (let i = 0; i < count; i++) {
        const u = (t * speed + i / count) % 1;
        const r = Math.max(2, u * maxR);
        const fade = Math.sin(u * Math.PI) * (1 - u * 0.45);
        ctx.globalAlpha = alpha * fade;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * aspectY, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 9. Expressionist Dynamic Cast-Shadow Projection (moving sun/lantern stretches shadows!)
    function shadowCast(polyPts, lightX, lightY, {
      reach = 2.4, color = 'rgba(26, 25, 23, 0.22)', alpha = 1,
    } = {}) {
      if (!polyPts || polyPts.length < 3) return;
      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      const proj = polyPts.map(([px, py]) => [
        px + (px - lightX) * reach,
        py + (py - lightY) * reach,
      ]);
      // Fill extruded shadow quads per edge (clean convex/concave silhouette projection)
      for (let i = 0; i < polyPts.length; i++) {
        const j = (i + 1) % polyPts.length;
        ctx.beginPath();
        ctx.moveTo(polyPts[i][0], polyPts[i][1]);
        ctx.lineTo(polyPts[j][0], polyPts[j][1]);
        ctx.lineTo(proj[j][0], proj[j][1]);
        ctx.lineTo(proj[i][0], proj[i][1]);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 10. Theatrical Print / Cinema Mask Reveal ('iris' | 'page' | 'blinds' | 'horizon' | 'ink-wipe')
    function curtainReveal(drawFn, progress = 1, {
      mode = 'page', cx = W * 0.5, cy = H * 0.5, slats = 7,
    } = {}) {
      const p = smooth(clamp01(progress));
      if (p <= 0.002) return;
      ctx.save();
      ctx.beginPath();
      if (mode === 'iris') {
        ctx.arc(cx, cy, Math.hypot(W, H) * p, 0, Math.PI * 2);
      } else if (mode === 'blinds') {
        const sw = W / slats;
        for (let i = 0; i < slats; i++) {
          ctx.rect(i * sw, 0, sw * p, H);
        }
      } else if (mode === 'horizon') {
        const h = H * p;
        ctx.rect(0, H - h, W, h);
      } else if (mode === 'ink-wipe') {
        const xEnd = (W + H * 0.4) * p;
        ctx.moveTo(-H * 0.4, 0);
        ctx.lineTo(xEnd, 0);
        ctx.lineTo(xEnd - H * 0.35, H);
        ctx.lineTo(-H * 0.4, H);
        ctx.closePath();
      } else {
        // 'page': crisp book-page reveal left-to-right
        ctx.rect(0, 0, W * p, H);
      }
      ctx.clip();
      drawFn();
      ctx.restore();
    }

    // 11. Elliptical Celestial / Astrolabe / Harmonic Orbital System with trailing ink arcs
    function orbitalSystem(cx, cy, bodies = [], {
      t = sceneT, tilt = 0, orbitColor = '#1A1917', orbitAlpha = 0.26, trailArc = 0.85,
    } = {}) {
      const positions = [];
      ctx.save();
      ctx.translate(cx, cy);
      if (tilt) ctx.rotate(tilt);
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const rx = b.rx || b.r || 120;
        const ry = b.ry || rx * 0.48;
        const ang = (b.phase || 0) + t * (b.speed || 0.5);
        // Subtle engraved orbital track
        ctx.strokeStyle = orbitColor;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = orbitAlpha;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        // Luminous trailing arc behind orbiting body
        if (trailArc > 0) {
          ctx.strokeStyle = b.color || '#C84B31';
          ctx.lineWidth = 2.0;
          ctx.globalAlpha = 0.62;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, ang - trailArc, ang);
          ctx.stroke();
        }
        const bx = Math.cos(ang) * rx;
        const by = Math.sin(ang) * ry;
        ctx.fillStyle = b.color || '#C49241';
        ctx.globalAlpha = 0.94;
        ctx.beginPath();
        ctx.arc(bx, by, b.size || 8, 0, Math.PI * 2);
        ctx.fill();
        const ct = Math.cos(tilt || 0);
        const st = Math.sin(tilt || 0);
        positions.push({ x: cx + bx * ct - by * st, y: cy + bx * st + by * ct, angle: ang });
      }
      ctx.restore();
      return positions;
    }

    // 12. Multi-Harmonic Woodblock Sea / Dune / Mist Surface (returns Path points for woodcut/halftone clipping too!)
    function waveSurface(yBase, {
      x0 = -40, x1 = W + 40, bottomY = H + 40, amp = 26, freq = 0.0055, speed = 1.1,
      t = sceneT, fill = '#1E4D78', stroke = '#1A1917', strokeW = 2.0, alpha = 0.45, samples = 48, draw = true,
    } = {}) {
      const pts = [];
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = x0 + (x1 - x0) * u;
        const y = yBase
          + Math.sin(x * freq - t * speed) * amp
          + Math.sin(x * freq * 2.1 + t * speed * 0.7) * (amp * 0.36)
          + Math.cos(x * freq * 0.55 - t * speed * 0.4) * (amp * 0.28);
        pts.push([x, y]);
      }
      if (draw) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.lineTo(x1, bottomY);
        ctx.lineTo(x0, bottomY);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.globalAlpha = alpha; ctx.fill(); }
        if (stroke) {
          ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.globalAlpha = Math.min(1, alpha + 0.35);
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        }
        ctx.restore();
      }
      return pts;
    }

    // 13. Controlled Architectural Fracture OR Reverse-Assembly (progress 0 = whole, 1 = drifted shards; pass 1-p to assemble!)
    function shatterDrift(polyPts, progress = 0, {
      spread = 110, rotMax = 0.42, fill = '#1E4D78', stroke = '#1A1917', strokeW = 1.8, alpha = 0.90, seed = 23,
    } = {}) {
      if (!polyPts || polyPts.length < 3) return;
      const p = smooth(clamp01(progress));
      const rng = mulberry32(seed);
      // Compute polygon centroid
      let cx = 0, cy = 0;
      for (const [px, py] of polyPts) { cx += px; cy += py; }
      cx /= polyPts.length; cy /= polyPts.length;

      ctx.save();
      ctx.globalAlpha = alpha;
      for (let i = 0; i < polyPts.length; i++) {
        const a = polyPts[i];
        const b = polyPts[(i + 1) % polyPts.length];
        const mx = (cx + a[0] + b[0]) / 3;
        const my = (cy + a[1] + b[1]) / 3;
        const ang = Math.atan2(my - cy, mx - cx) + (rng() - 0.5) * 0.45;
        const dist = spread * p * (0.65 + rng() * 0.7);
        const rot = (rng() - 0.5) * 2 * rotMax * p;

        ctx.save();
        ctx.translate(mx + Math.cos(ang) * dist, my + Math.sin(ang) * dist);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.moveTo(cx - mx, cy - my);
        ctx.lineTo(a[0] - mx, a[1] - my);
        ctx.lineTo(b[0] - mx, b[1] - my);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = strokeW; ctx.stroke(); }
        ctx.restore();
      }
      ctx.restore();
    }

    // 14. Stateless Ballistic Impact / Footstep Burst ('dust' | 'sparks' | 'snow' | 'shards' | 'splashes')
    function burst(x, y, at = 0, {
      dur = 0.85, count = 18, mode = 'dust', angle = -Math.PI * 0.5, spread = Math.PI * 0.9,
      speed = 175, gravity = 320, color = null, size = 4.5, alpha = 0.88, seed = 11,
    } = {}) {
      const dt = sceneT - at;
      if (dt < 0 || dt > dur || dur <= 0) return;
      const u = dt / dur;
      const m = String(mode || 'dust').toLowerCase();
      const rng = mulberry32(seed);
      const fade = Math.pow(1 - u, m === 'sparks' ? 1.5 : 1.15);

      ctx.save();
      for (let i = 0; i < count; i++) {
        const a = angle + (rng() - 0.5) * spread;
        const spd = speed * (0.42 + rng() * 0.88);
        const vx = Math.cos(a) * spd;
        const vy = Math.sin(a) * spd;
        const sz = size * (0.55 + rng() * 0.9);
        const ph = rng() * Math.PI * 2;

        if (m === 'dust') {
          // Airy feathered dust clouds + tiny ballistic dirt grit specks (never clumping into a bright solid orb!)
          const drag = 1.9;
          const k = (1 - Math.exp(-drag * dt)) / drag;
          if (i % 3 === 0) {
            // Crisp kicked-up dirt grit speck
            const px = x + vx * dt * 0.85;
            const py = y + vy * dt * 0.75 + 0.5 * gravity * 0.85 * dt * dt;
            if (py <= y + 8) {
              ctx.fillStyle = color || '#6E6458';
              ctx.globalAlpha = alpha * fade * 0.72;
              ctx.beginPath();
              ctx.arc(px, py, Math.max(1.2, sz * 0.36), 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            const px = x + vx * k * 1.15;
            const py = y + vy * k * 0.42 - dt * 10;
            const r = sz * (1.1 + u * 2.8);
            const col = color || '#8E8475';
            const g = ctx.createRadialGradient(px, py, r * 0.1, px, py, r);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.globalAlpha = alpha * fade * 0.28;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (m === 'sparks') {
          const px = x + vx * dt;
          const py = y + vy * dt + 0.5 * gravity * dt * dt;
          const curVx = vx;
          const curVy = vy + gravity * dt;
          const vLen = Math.hypot(curVx, curVy) || 1;
          const streak = Math.min(28, sz * 3.8 * (1 - u * 0.5));
          ctx.strokeStyle = color || (i % 3 === 0 ? '#E8BE74' : '#C84B31');
          ctx.lineWidth = Math.max(1.1, sz * 0.48 * (1 - u * 0.5));
          ctx.lineCap = 'round';
          ctx.globalAlpha = alpha * fade;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - (curVx / vLen) * streak, py - (curVy / vLen) * streak);
          ctx.stroke();
        } else if (m === 'snow') {
          const g = gravity * 0.22;
          const px = x + vx * dt * 0.65 + Math.sin(dt * 4.5 + ph) * 14 * u;
          const py = y + vy * dt * 0.65 + 0.5 * g * dt * dt;
          ctx.fillStyle = color || '#F3ECE0';
          ctx.globalAlpha = alpha * fade;
          ctx.beginPath();
          ctx.arc(px, py, sz * (0.85 - u * 0.3), 0, Math.PI * 2);
          ctx.fill();
        } else if (m === 'splashes') {
          const px = x + vx * dt;
          const py = y + vy * dt + 0.5 * gravity * 1.15 * dt * dt;
          const curAng = Math.atan2(vy + gravity * 1.15 * dt, vx);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(curAng);
          ctx.fillStyle = color || '#4A77A1';
          ctx.globalAlpha = alpha * fade;
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * 1.45, sz * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // 'shards': angular spinning impact chips
          const px = x + vx * dt;
          const py = y + vy * dt + 0.5 * gravity * dt * dt;
          const rot = (rng() - 0.5) * 12 * dt + ph;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(rot);
          ctx.fillStyle = color || '#1A1917';
          ctx.globalAlpha = alpha * fade;
          ctx.beginPath();
          ctx.moveTo(-sz, -sz * 0.4);
          ctx.lineTo(sz * 0.9, -sz * 0.7);
          ctx.lineTo(sz * 0.5, sz * 0.8);
          ctx.lineTo(-sz * 0.7, sz * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 15. Stylized 2D Print/Anime Motion Smear (tightly fused directional wake + tapered speed streaks — never spaced onion-skin clones!)
    function smear(drawAtFn, {
      steps = 6, dt = 0.008, alpha = 0.24, streakPts = null, color = '#1A1917', width = 3.2,
    } = {}) {
      if (typeof drawAtFn === 'function') {
        const n = Math.max(2, Math.min(10, Math.round(steps)));
        for (let i = n; i >= 1; i--) {
          const u = 1 - i / (n + 1);
          const w = alpha * u * u;
          ctx.save();
          drawAtFn(-i * dt, w);
          ctx.restore();
        }
      }
      if (Array.isArray(streakPts) && streakPts.length >= 2) {
        const pts = streakPts.map((pt) => (Array.isArray(pt) ? pt : [pt.x, pt.y]));
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        for (let i = 1; i < pts.length; i++) {
          const u = i / (pts.length - 1);
          const taper = Math.sin(u * Math.PI);
          ctx.globalAlpha = alpha * (0.35 + 0.65 * taper);
          ctx.lineWidth = Math.max(0.8, width * taper);
          ctx.beginPath();
          ctx.moveTo(pts[i - 1][0], pts[i - 1][1]);
          ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    return {
      smooth, snap, thereAndBack, anticipate, spring, sway, tracePath, morphPath, verletRibbon, flowLines, flock, branchTree,
      rippleRings, shadowCast, curtainReveal, orbitalSystem, waveSurface, shatterDrift, burst, smear,
    };
  }

  window.AtelierMotionKit = { createMotionHelpers };
})();
