// ============================================================================
// PROCEDURAL HTML5 CANVAS RENDERER (Deterministic Systems, Swarms, Fractures)
// Shares exact design tokens (palette + typography) & scales particles to hardware
// ============================================================================

(function() {
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);

function mulberry32(seed) {
  return function () {
    let a = (seed += 0x6d2b79f5);
    a = Math.imul(a ^ (a >>> 15), a | 1);
    a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}

function renderCanvasProcedural({
  ctx, W, H, safe, tokens, surface, shared, scene, t, duration, progress, energy, particleScale,
}) {
  const props = scene.props || {};
  const mode = props.mode || 'fracture-field';
  const isVertical = H > W;
  const cx = W * 0.5;
  const cy = isVertical ? H * 0.44 : H * 0.48;
  const unit = Math.min(W, H);
  const ink = surface.ink;
  const accentCool = surface.accentCool;
  const accentPrimary = surface.accentPrimary;

  ctx.save();

  if (mode === 'fracture-field') {
    // Loneliness / Destructive Energy: radiating fracture network + detaching Bauhaus shards + hollowing core
    const R = unit * 0.30;
    const crackGrow = easeOutCubic(clamp(progress * 1.25));
    const breakTime = props.impactProgress ?? 0.72;
    const afterImpact = clamp((progress - breakTime) / Math.max(0.05, 1 - breakTime));
    const impactPulse = Math.exp(-Math.pow((progress - breakTime) / 0.06, 2));

    // Subtle micro-shiver on climax beat (e.g. "तोड़ती है")
    const sx = Math.sin(t * 72) * 5.0 * impactPulse;
    const sy = Math.cos(t * 58) * 3.5 * impactPulse;
    ctx.translate(sx, sy);

    // Background cold atmospheric halo (theme-agnostic dark check)
    const isDark = scene.surface === 'charcoal';
    const g = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 1.55);
    g.addColorStop(0, isDark ? 'rgba(122, 164, 202, 0.20)' : 'rgba(30, 77, 120, 0.14)');
    g.addColorStop(1, 'rgba(30, 77, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Outer architectural enclosure frame splitting apart as pressure builds
    const splitPx = afterImpact * 46;
    const fw = unit * 0.48;
    const fh = unit * (isVertical ? 0.62 : 0.62);
    ctx.strokeStyle = surface.rule;
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(cx - 12 - splitPx, cy - fh * 0.5);
    ctx.lineTo(cx - fw * 0.5 - splitPx, cy - fh * 0.5);
    ctx.lineTo(cx - fw * 0.5 - splitPx, cy + fh * 0.5);
    ctx.lineTo(cx - 12 - splitPx, cy + fh * 0.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + 12 + splitPx, cy - fh * 0.5);
    ctx.lineTo(cx + fw * 0.5 + splitPx, cy - fh * 0.5);
    ctx.lineTo(cx + fw * 0.5 + splitPx, cy + fh * 0.5);
    ctx.lineTo(cx + 12 + splitPx, cy + fh * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // 7 deterministic jagged fracture fault rays propagating outward from center
    const rng = mulberry32(4049);
    const branches = 7;
    for (let b = 0; b < branches; b++) {
      const baseAng = (b / branches) * Math.PI * 2 + 0.32;
      const maxLen = R * (1.15 + rng() * 0.55) * crackGrow;
      const segs = 6;
      ctx.beginPath();
      let px = cx, py = cy;
      ctx.moveTo(px, py);
      for (let s = 1; s <= segs; s++) {
        const segL = maxLen / segs;
        const jitter = (rng() - 0.5) * 0.52;
        px += Math.cos(baseAng + jitter) * segL;
        py += Math.sin(baseAng + jitter) * segL;
        ctx.lineTo(px, py);
      }
      ctx.strokeStyle = b % 3 === 0 ? shared.vermilion : accentCool;
      ctx.lineWidth = b % 2 === 0 ? 2.6 : 1.7;
      ctx.stroke();
    }

    // Detaching Bauhaus geometric shards drifting outward & downward
    const shardCount = Math.round(20 * particleScale);
    for (let i = 0; i < shardCount; i++) {
      const ang = rng() * Math.PI * 2;
      const baseDist = R * (0.28 + rng() * 0.55);
      const drift = (progress * 70 + afterImpact * 110) * (0.5 + rng());
      const x = cx + Math.cos(ang) * (baseDist + drift);
      const y = cy + Math.sin(ang) * (baseDist + drift) + progress * 48 * rng();
      const size = 12 + rng() * 34;
      const rot = rng() * Math.PI * 2 + progress * (rng() - 0.5) * 2.2;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.6);
      ctx.lineTo(size * 0.55, size * 0.45);
      ctx.lineTo(-size * 0.5, size * 0.35);
      ctx.closePath();

      const fillKind = i % 4;
      ctx.fillStyle = fillKind === 0
        ? (isDark ? 'rgba(200, 75, 49, 0.28)' : 'rgba(200, 75, 49, 0.22)')
        : (isDark ? 'rgba(122, 164, 202, 0.16)' : 'rgba(30, 77, 120, 0.18)');
      ctx.fill();
      ctx.strokeStyle = fillKind === 0 ? shared.vermilion : accentCool;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Hollowing central silhouette splitting apart inward
    const halfShift = 4 + afterImpact * 22;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 42, 18, 0, Math.PI * 2);
    ctx.stroke();

    // Left torso half (solid ink)
    ctx.beginPath();
    ctx.moveTo(cx - 22 - halfShift, cy - 16);
    ctx.lineTo(cx - 3 - halfShift, cy - 16);
    ctx.lineTo(cx - 6 - halfShift, cy + 56);
    ctx.lineTo(cx - 28 - halfShift, cy + 56);
    ctx.closePath();
    ctx.fill();

    // Right torso half (hollow outline drifting apart)
    ctx.beginPath();
    ctx.moveTo(cx + 3 + halfShift, cy - 14);
    ctx.lineTo(cx + 22 + halfShift, cy - 14);
    ctx.lineTo(cx + 28 + halfShift, cy + 58);
    ctx.lineTo(cx + 6 + halfShift, cy + 58);
    ctx.closePath();
    ctx.stroke();

    // Sinking cold dust particles
    const dustCount = Math.round(56 * particleScale);
    for (let i = 0; i < dustCount; i++) {
      const px = (rng() * W + Math.sin(t + i) * 14 + W) % W;
      const py = (rng() * H + t * (22 + rng() * 35)) % H;
      const r = 1.2 + rng() * 2.4;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(200, 75, 49, 0.35)' : 'rgba(122, 164, 202, 0.36)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (mode === 'crowd-vs-self') {
    // Social conformity swarm vs calm individual
    const rng = mulberry32(1984);
    const n = Math.round(140 * particleScale);
    for (let i = 0; i < n; i++) {
      const y = safe.top + 80 + rng() * (H - safe.top - safe.bottom - 160);
      const speed = 75 + rng() * 60;
      const x = ((rng() * W + t * speed) % (W + 80)) - 40;
      const dist = Math.hypot(x - cx, y - cy);
      if (dist < 110) continue;
      ctx.fillStyle = surface.inkMuted;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(x, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Solitary unmoved Vermilion figure radiating concentric stillness
    for (let r = 1; r <= 3; r++) {
      const rad = 52 + r * 44 + (t * 28) % 44;
      ctx.strokeStyle = accentPrimary;
      ctx.globalAlpha = clamp(0.55 - (rad / 260) * 0.5, 0.05, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = accentPrimary;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 + energy * 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Default: orbital-harmony (particles assembling into ordered Bauhaus rings)
    const rng = mulberry32(2026);
    const order = easeOutCubic(clamp(progress * 1.15));
    const count = Math.round(80 * particleScale);
    const R = unit * 0.32;
    for (let i = 0; i < count; i++) {
      const chaosX = rng() * W;
      const chaosY = rng() * H;
      const ring = (i % 3) + 1;
      const ang = (i / count) * Math.PI * 2 + t * (0.25 / ring);
      const ordX = cx + Math.cos(ang) * (R * ring * 0.34);
      const ordY = cy + Math.sin(ang) * (R * ring * 0.34);
      const x = lerp(chaosX, ordX, order);
      const y = lerp(chaosY, ordY, order);
      ctx.fillStyle = i % 3 === 0 ? shared.ochre : i % 3 === 1 ? shared.vermilion : ink;
      ctx.beginPath();
      ctx.arc(x, y, 3.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

window.StudioRenderers = window.StudioRenderers || {};
window.StudioRenderers['canvas-procedural'] = renderCanvasProcedural;
})();
