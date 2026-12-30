// ============================================================================
// CUSTOM CREATIVE MODULE RENDERER + THEME-AWARE PAINTER-PHILOSOPHER TOOLKIT
// Bridges Renaissance & philosophical craft into deterministic code primitives:
//   da Vinci (golden, groundPlane) · Van Gogh (handLine, handArc, brushField)
//   Plato (castShadow) · Dostoevsky (crackPath) · Kafka (labyrinthGrid)
//   Schopenhauer (pendulumArc) · Kant (safe bounds & symmetrical grid axes)
// Automatically respects active theme's tokens.textureContract (crisp matte
// halftone/print in Bauhaus Risograph; soft sfumato glow in painterly themes).
// ============================================================================

(function () {
  const fnCache = new Map();

  function mulberry32(seed) {
    return function () {
      let a = (seed += 0x6d2b79f5);
      a = Math.imul(a ^ (a >>> 15), a | 1);
      a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
      return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#C49241');
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [196, 146, 65];
  }

  function createPainterHelpers(ctx, W, H, rand, tokens, sceneT = 0, voiceEnergy = 0, surface = null, shared = null) {
    const phi = 0.61803398875;
    const unit = Math.min(W, H);
    const isVertical = H > W;
    const tc = tokens?.textureContract || { allowSoftGlow: true, allowPainterlyBlur: true, edgeStyle: 'painterly' };
    // Theme-aware default inks (falls back cleanly to Bauhaus palette if custom theme omits a key)
    const dInk = surface?.ink || shared?.charcoal || '#1A1917';
    const dPrimary = surface?.accentPrimary || shared?.vermilion || '#C84B31';
    const dSecondary = surface?.accentSecondary || shared?.ochre || '#C49241';
    const dCool = surface?.accentCool || shared?.cobalt || '#1E4D78';
    const dPaper = surface?.bg || shared?.parchment || '#EAE0CC';
    const dDeep = shared?.charcoalDeep || '#0F0E0D';
    const dIvory = shared?.ivory || '#F3ECE0';
    const dGold = shared?.gold || '#E8BE74';
    // Safe horizon & full safeBox synced to tokens.json (bottom 196px in 16:9 for frameless Devanagari captions; bottom 22% + right 18% in 9:16)
    const safeHorizonY = isVertical ? H * 0.56 : H * 0.63;
    const safeBox = {
      left: isVertical ? W * 0.067 : W * 0.05,
      right: isVertical ? W * 0.82 : W * 0.95,
      top: isVertical ? H * 0.094 : H * 0.067,
      bottom: isVertical ? H * 0.78 : H * 0.818,
      get width() { return this.right - this.left; },
      get height() { return this.bottom - this.top; },
    };
    // Unobstructed art stage strictly above safeHorizonY (608px tall in 16:9; 900px in 9:16)
    const artBox = {
      left: safeBox.left,
      right: safeBox.right,
      top: safeBox.top,
      bottom: safeHorizonY,
      width: safeBox.right - safeBox.left,
      height: safeHorizonY - safeBox.top,
      cx: (safeBox.left + safeBox.right) * 0.5,
      cy: (safeBox.top + safeHorizonY) * 0.5,
    };

    function golden(rx = phi, ry = 1 - phi) {
      return { x: W * rx, y: H * ry };
    }

    function boilFrame(fps = 6) {
      return Math.floor(Math.max(0, sceneT) * Math.max(1, fps)) % 3;
    }

    function handLine(x1, y1, x2, y2, { color, width = 2.2, wobble = 1.4, alpha = 1, segs = 12, boil = false, boilFps = 6 } = {}) {
      const baseW = tc.edgeStyle === 'matte-crisp' ? Math.min(wobble, 1.1) : wobble;
      const w = boil ? Math.min(baseW, 0.8) : baseW;
      const rFn = boil
        ? mulberry32(((Math.round(x1 * 17 + y1 * 31 + x2 * 13 + y2 * 23) | 0) ^ (boilFrame(boilFps) * 2654435761)) >>> 0)
        : rand;
      ctx.save();
      if (color) ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const env = Math.sin(u * Math.PI);
        const px = x1 + (x2 - x1) * u + (rFn() - 0.5) * w * env;
        const py = y1 + (y2 - y1) * u + (rFn() - 0.5) * w * env;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    function handArc(cx, cy, r, a0 = 0, a1 = Math.PI * 2, { color, width = 2.4, wobble = 1.4, alpha = 1, segs = 48, boil = false, boilFps = 6 } = {}) {
      const baseW = tc.edgeStyle === 'matte-crisp' ? Math.min(wobble, 1.1) : wobble;
      const w = boil ? Math.min(baseW, 0.8) : baseW;
      const rFn = boil
        ? mulberry32(((Math.round(cx * 19 + cy * 29 + r * 11 + a0 * 100) | 0) ^ (boilFrame(boilFps) * 2654435761)) >>> 0)
        : rand;
      ctx.save();
      if (color) ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const ang = a0 + (a1 - a0) * u;
        const dr = (rFn() - 0.5) * w;
        const px = cx + Math.cos(ang) * (r + dr);
        const py = cy + Math.sin(ang) * (r + dr);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Theme-aware aura: crisp radial Risograph halftone ring on matte-crisp themes; soft sfumato glow on painterly themes
    function warmAura(cx, cy, r, colorHex, peakAlpha = 0.24) {
      const [cr, cg, cb] = hexToRgb(colorHex);
      ctx.save();
      if (tc.allowSoftGlow === false) {
        // Crisp Risograph stipple/halftone aura — zero muddy digital blur!
        const rings = 9;
        ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
        for (let ri = 1; ri <= rings; ri++) {
          const rad = (ri / rings) * r;
          const dots = Math.max(12, Math.round((2 * Math.PI * rad) / 18));
          const dotR = (1 - ri / (rings + 1)) * 2.4 + 0.7;
          ctx.globalAlpha = peakAlpha * (1 - (ri / (rings + 1)) * 0.75);
          for (let di = 0; di < dots; di++) {
            const ang = (di / dots) * Math.PI * 2 + ri * 0.27;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        const g = ctx.createRadialGradient(cx, cy, r * 0.05, cx, cy, r);
        g.addColorStop(0, `rgba(${cr},${cg},${cb},${peakAlpha})`);
        g.addColorStop(0.55, `rgba(${cr},${cg},${cb},${(peakAlpha * 0.35).toFixed(3)})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Theme-aware directional texture: crisp engraved print hatch in Bauhaus/Riso; impasto brushwork in painterly themes
    function brushField(cx, cy, r, { count = 80, color = dSecondary, alpha = 0.20, swirl = 0.8, len = 24, width = 2.0, phase = 0 } = {}) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = tc.allowPainterlyBlur === false ? Math.min(width, 1.35) : width;
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const ang = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * r;
        const x = cx + Math.cos(ang) * dist;
        const y = cy + Math.sin(ang) * dist;
        const flow = ang + Math.PI * 0.5 * swirl + Math.sin(dist * 0.015 + phase) * 0.32;
        const l = len * (0.65 + rand() * 0.65);
        ctx.globalAlpha = alpha * (0.45 + 0.55 * (1 - dist / r));
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(flow) * l * 0.5, y - Math.sin(flow) * l * 0.5);
        if (tc.allowPainterlyBlur === false) {
          ctx.lineTo(x + Math.cos(flow) * l * 0.5, y + Math.sin(flow) * l * 0.5);
        } else {
          ctx.quadraticCurveTo(x, y - 2, x + Math.cos(flow) * l * 0.5, y + Math.sin(flow) * l * 0.5);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Per-frame directional floor shadow queue so groundPlane(cleanApron: true) wipes stray bleed WITHOUT erasing actor/object cast shadows!
    const _floorShadows = [];

    // Grounding horizon plane (clears stray bleed below horizon by default so caption apron stays spotless; replays queued directional shadows cleanly!)
    function groundPlane(y = safeHorizonY, {
      color = dInk, horizonColor = null, alpha = 0.11, lineW = 2.2, cleanApron = true, cloudShadows = false,
    } = {}) {
      const bleedX = W * 0.35;
      ctx.save();
      if (cleanApron) {
        ctx.clearRect(-bleedX, y, W + bleedX * 2, H * 1.4);
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(-bleedX, y, W + bleedX * 2, H * 1.4);
      if (cloudShadows) {
        const cs = typeof cloudShadows === 'object' ? cloudShadows : {};
        const count = cs.count || 3;
        const spd = cs.speed !== undefined ? cs.speed : 34;
        const cAlpha = cs.alpha !== undefined ? cs.alpha : 0.14;
        const cCol = cs.color || dDeep;
        const bandH = cs.bandH || 64;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-bleedX, y, W + bleedX * 2, H * 1.4);
        ctx.clip();
        for (let i = 0; i < count; i++) {
          const rx = W * (0.16 + (i % 3) * 0.08);
          const ry = bandH * (0.75 + (i % 2) * 0.35);
          const span = W + rx * 4;
          const cx0 = (((i * 430 + sceneT * spd) % span) + span) % span - rx * 2;
          const cy0 = y + ry * 0.35;
          ctx.save();
          ctx.translate(cx0, cy0);
          ctx.scale(1, ry / Math.max(1, rx));
          const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
          g.addColorStop(0, hexToRgba(cCol, cAlpha));
          g.addColorStop(0.55, hexToRgba(cCol, cAlpha * 0.45));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      // Replay any directional actor/object floor shadows that were wiped by cleanApron, clipped strictly to the upper floor zone (never touching subtitles!)
      if (cleanApron && _floorShadows.length) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-bleedX, y - 2, W + bleedX * 2, Math.min(130, H * 0.14));
        ctx.clip();
        for (const item of _floorShadows) {
          ctx.save();
          if (item.xf) ctx.setTransform(item.xf);
          item.draw();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
      handLine(-bleedX, y, W + bleedX, y, { color: horizonColor || color, width: lineW, wobble: 1.1, alpha: 0.78, segs: 32 });
    }

    // Plato & Scenic Grounding: crisp matte shadow (Bauhaus) or soft umbra shadow; pass { height } with setLight() for directional object shadows!
    function castShadow(x, y, rx, ry, angle = 0.05, alpha = 0.22, { height = 0, light = undefined } = {}) {
      const activeLight = light !== undefined ? light : _sceneLight;
      if (height > 0 && activeLight && Number.isFinite(activeLight.x) && Number.isFinite(activeLight.y)) {
        const ldx = x - activeLight.x;
        const ldy = Math.max(95, y - activeLight.y);
        const skewX = clamp(ldx / ldy, -2.2, 2.2);
        const perspY = 0.16 + (activeLight.softness !== undefined ? activeLight.softness : 0.65) * 0.06;
        const dx = height * skewX;
        const dy = height * perspY;
        const spread = Math.max(6, rx * 0.22 + height * 0.06);
        const drawDirObjShadow = () => {
          ctx.save();
          const g = ctx.createLinearGradient(x, y, x + dx, y + dy);
          g.addColorStop(0, hexToRgba(dDeep, alpha));
          g.addColorStop(0.65, hexToRgba(dDeep, alpha * 0.42));
          g.addColorStop(1, 'rgba(15,14,13,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x - rx, y);
          ctx.lineTo(x + rx, y);
          ctx.lineTo(x + rx + dx + spread * Math.sign(dx || 1), y + dy);
          ctx.lineTo(x - rx + dx - spread * 0.35 * Math.sign(dx || 1), y + dy);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };
        drawDirObjShadow();
        _floorShadows.push({ xf: ctx.getTransform ? ctx.getTransform() : null, draw: drawDirObjShadow });
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(1, ry / Math.max(1, rx));
      if (tc.allowSoftGlow === false) {
        ctx.fillStyle = `rgba(26, 25, 23, ${(alpha * 0.78).toFixed(3)})`;
      } else {
        const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
        g.addColorStop(0, `rgba(20, 18, 15, ${alpha})`);
        g.addColorStop(0.65, `rgba(20, 18, 15, ${(alpha * 0.45).toFixed(3)})`);
        g.addColorStop(1, 'rgba(20, 18, 15, 0)');
        ctx.fillStyle = g;
      }
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Renaissance diagonal shaft of light (crisp matte geometric beam on Bauhaus/Riso; soft beam on painterly)
    function lightDiagonal(x0, y0, x1, y1, widthStart = 120, widthEnd = 360, colorHex = dSecondary, peakAlpha = 0.18) {
      const [cr, cg, cb] = hexToRgb(colorHex);
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      ctx.save();
      if (tc.allowSoftGlow === false) {
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${(peakAlpha * 0.65).toFixed(3)})`;
      } else {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, `rgba(${cr},${cg},${cb},${peakAlpha})`);
        g.addColorStop(0.6, `rgba(${cr},${cg},${cb},${(peakAlpha * 0.45).toFixed(3)})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = g;
      }
      ctx.beginPath();
      ctx.moveTo(x0 + nx * widthStart * 0.5, y0 + ny * widthStart * 0.5);
      ctx.lineTo(x0 - nx * widthStart * 0.5, y0 - ny * widthStart * 0.5);
      ctx.lineTo(x1 - nx * widthEnd * 0.5, y1 - ny * widthEnd * 0.5);
      ctx.lineTo(x1 + nx * widthEnd * 0.5, y1 + ny * widthEnd * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Dostoevsky Primitive: hairline interior fracture revealing hidden warmth inside a cold shell
    function crackPath(x0, y0, angle, length, { segs = 7, jagged = 0.42, color = dPrimary, width = 2.0, progress = 1, alpha = 0.9 } = {}) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      let px = x0, py = y0;
      ctx.moveTo(px, py);
      const totalSegs = Math.max(1, Math.round(segs * Math.max(0, Math.min(1, progress))));
      const segLen = (length * Math.max(0, Math.min(1, progress))) / totalSegs;
      for (let i = 0; i < totalSegs; i++) {
        const a = angle + (rand() - 0.5) * jagged;
        px += Math.cos(a) * segLen;
        py += Math.sin(a) * segLen;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Kafka Primitive: towering recursive architectural corridors / bureaucratic grid walls
    function labyrinthGrid(x, y, w, h, { cols = 6, rows = 4, color = dInk, alpha = 0.26, lineW = 1.6, gapProb = 0.25 } = {}) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.globalAlpha = alpha;
      const cw = w / cols, ch = h / rows;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (r > 0 && r < rows && rand() < gapProb) continue;
          ctx.beginPath();
          ctx.moveTo(x + c * cw, y + r * ch);
          ctx.lineTo(x + (c + 1) * cw, y + r * ch);
          ctx.stroke();
        }
      }
      for (let c = 0; c <= cols; c++) {
        for (let r = 0; r < rows; r++) {
          if (c > 0 && c < cols && rand() < gapProb) continue;
          ctx.beginPath();
          ctx.moveTo(x + c * cw, y + r * ch);
          ctx.lineTo(x + c * cw, y + (r + 1) * ch);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Schopenhauer Primitive: calm harmonic pendulum arc oscillating between tension & stillness
    function pendulumArc(pivotX, pivotY, len, phase, { maxAngle = 0.55, bobR = 16, rodColor = dInk, bobColor = dPrimary, arcAlpha = 0.22 } = {}) {
      const ang = Math.sin(phase) * maxAngle;
      const bx = pivotX + Math.sin(ang) * len;
      const by = pivotY + Math.cos(ang) * len;
      ctx.save();
      ctx.strokeStyle = rodColor;
      ctx.globalAlpha = arcAlpha;
      ctx.setLineDash([7, 9]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, len, Math.PI * 0.5 - maxAngle, Math.PI * 0.5 + maxAngle);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.fillStyle = bobColor;
      ctx.beginPath();
      ctx.arc(bx, by, bobR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return { x: bx, y: by, angle: ang };
    }

    // Michelangelo Primitive (Non-finito): rough hatched stone mass carving away to unveil pure form
    function carveReveal(cx, cy, w, h, progress = 0.6, { stoneColor = dInk, alpha = 0.22 } = {}) {
      const rem = Math.max(0, 1 - progress);
      if (rem <= 0.01) return;
      ctx.save();
      ctx.strokeStyle = stoneColor;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = alpha * rem;
      const x0 = cx - w * 0.5, y0 = cy - h * 0.5;
      const lines = Math.max(6, Math.round(28 * rem));
      for (let i = 0; i < lines; i++) {
        const u = i / lines;
        const lx = x0 + u * w;
        ctx.beginPath();
        ctx.moveTo(lx + (rand() - 0.5) * 14, y0 + (rand() - 0.5) * 12);
        ctx.lineTo(lx - h * 0.28 + (rand() - 0.5) * 18, y0 + h + (rand() - 0.5) * 12);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Raphael Primitive: harmonic pyramidal grouping (theme-aware defaults)
    function pyramidNodes(cx, topY, spanW, spanH, items = [], { nodeColor = dPrimary, inkColor = dInk, fillColor = dPaper } = {}) {
      const pts = items.length <= 3
        ? [
            { x: cx, y: topY },
            { x: cx - spanW * 0.5, y: topY + spanH },
            { x: cx + spanW * 0.5, y: topY + spanH },
          ]
        : [
            { x: cx, y: topY },
            { x: cx - spanW * 0.30, y: topY + spanH * 0.52 },
            { x: cx + spanW * 0.30, y: topY + spanH * 0.52 },
            { x: cx - spanW * 0.54, y: topY + spanH },
            { x: cx + spanW * 0.54, y: topY + spanH },
          ];
      const count = Math.min(items.length || 3, pts.length);
      // Connecting sightline triangle
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          handLine(pts[i].x, pts[i].y, pts[j].x, pts[j].y, { color: inkColor, width: 1.4, wobble: 1.0, alpha: 0.28, segs: 10 });
        }
      }
      // Draw warm matte nodes + labels
      for (let i = 0; i < count; i++) {
        const p = pts[i];
        const r = i === 0 ? 30 : 22;
        ctx.save();
        ctx.fillStyle = i === 0 ? nodeColor : fillColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        handArc(p.x, p.y, r, 0, Math.PI * 2, { color: inkColor, width: 2.2, wobble: 0.9, segs: 28 });
        if (items[i]) {
          ctx.save();
          ctx.fillStyle = inkColor;
          ctx.font = '600 18px Futura, "Avenir Next", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(items[i]), p.x, p.y + r + 28);
          ctx.restore();
        }
      }
      return pts.slice(0, count);
    }

    // Heraclitus & Kurosawa Primitive: living wind/water/idea currents flowing gently across the frame
    function fluxStream(x0, y0, x1, y1, phase = 0, { strands = 5, amp = 22, color = dCool, alpha = 0.24, width = 1.6 } = {}) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      for (let s = 0; s < strands; s++) {
        const offset = (s - (strands - 1) * 0.5) * 16;
        ctx.globalAlpha = alpha * (0.55 + 0.45 * (1 - Math.abs(s - (strands - 1) * 0.5) / Math.max(1, strands)));
        ctx.beginPath();
        const steps = 32;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const bx = x0 + (x1 - x0) * u;
          const by = y0 + (y1 - y0) * u + offset + Math.sin(u * Math.PI * 2.4 - phase + s * 0.65) * amp * Math.sin(u * Math.PI);
          if (i === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // === v3.0 FIRST-PRINCIPLES CINEMATOGRAPHY & EXPRESSIVE PRINTCRAFT ===
    const _pathCache = window.__atelierPathCache || (window.__atelierPathCache = new Map());
    function _getPath2D(d) {
      if (d instanceof Path2D) return d;
      let p = _pathCache.get(d);
      if (!p) {
        p = new Path2D(d);
        if (_pathCache.size > 400) _pathCache.clear();
        _pathCache.set(d, p);
      }
      return p;
    }

    // 0. Scene Directional Light (auto-drives actor rim-light, physically angled soft floor shadows, and space3d shading)
    let _sceneLight = null;
    function setLight(x, y, {
      color = dGold, intensity = 0.78, softness = 0.65, shadowAlpha = 0.28,
    } = {}) {
      if (x === null || x === undefined) {
        _sceneLight = null;
        return null;
      }
      _sceneLight = { x, y, color, intensity: clamp(intensity, 0, 1.4), softness: clamp(softness, 0.05, 1), shadowAlpha: clamp(shadowAlpha, 0, 0.75) };
      return _sceneLight;
    }

    // 0b. Deterministic Analytic Slow-Motion / Time-Warp Integral (frame-locked & random-access safe!)
    function timeWarp(windows = [], rawT = sceneT) {
      let warped = rawT;
      let speed = 1;
      const list = Array.isArray(windows) ? windows : (windows ? [windows] : []);
      for (const win of list) {
        if (!win || !win.dur || win.dur <= 0) continue;
        const at = Number(win.at) || 0;
        const dur = Number(win.dur);
        const factor = clamp(win.factor !== undefined ? Number(win.factor) : 0.25, 0.05, 3.0);
        const ramp = Math.min(dur * 0.45, Math.max(0.001, Number(win.ramp !== undefined ? win.ramp : 0.16)));
        const delta = factor - 1;
        const u = rawT - at;
        if (u <= 0) continue;
        // Closed-form integral of trapezoidal speed offset (ramp down -> hold -> ramp up)
        const r1 = Math.min(u, ramp);
        const area1 = 0.5 * delta * (r1 * r1) / ramp;
        const hLen = Math.max(0, Math.min(u, dur - ramp) - ramp);
        const area2 = delta * hLen;
        let area3 = 0;
        if (u > dur - ramp) {
          const r3 = Math.min(u - (dur - ramp), ramp);
          area3 = delta * (r3 - 0.5 * (r3 * r3) / ramp);
        }
        warped += area1 + area2 + area3;
        if (u < ramp) speed *= 1 + delta * (u / ramp);
        else if (u < dur - ramp) speed *= factor;
        else if (u < dur) speed *= 1 + delta * (1 - (u - (dur - ramp)) / ramp);
      }
      return { t: Math.max(0, warped), speed };
    }

    // 1. Optical Camera Transform (slow dolly, chase-cam follow, damped impact jolt, optional organic handheld breath)
    const defaultAnchorY = Math.round(artBox.cy);
    let _activeCamera = null;
    function camera(drawFn, {
      zoom = 1, panX = 0, panY = 0, tilt = 0, handheld = 0, follow = null, jolt = null,
      anchorX = W * 0.5, anchorY = defaultAnchorY,
    } = {}) {
      const h = Math.max(0, Math.min(1.5, Number(handheld) || 0));
      const hx = h ? (Math.sin(sceneT * 0.43) * 0.65 + Math.sin(sceneT * 0.97 + 1.4) * 0.35) * 6.0 * h : 0;
      const hy = h ? (Math.sin(sceneT * 0.37 + 2.1) * 0.65 + Math.sin(sceneT * 0.83 + 0.5) * 0.35) * 4.5 * h : 0;
      const ht = h ? Math.sin(sceneT * 0.29 + 0.8) * 0.0045 * h : 0;

      // Optional chase-cam target tracking
      let fx = 0, fy = 0;
      if (follow) {
        const tx = Array.isArray(follow) ? follow[0] : follow.x;
        const ty = Array.isArray(follow) ? follow[1] : follow.y;
        const str = (!Array.isArray(follow) && follow.strength !== undefined) ? follow.strength : 0.38;
        const maxX = (!Array.isArray(follow) && follow.maxPanX !== undefined) ? follow.maxPanX : W * 0.22;
        const maxY = (!Array.isArray(follow) && follow.maxPanY !== undefined) ? follow.maxPanY : H * 0.14;
        if (Number.isFinite(tx)) fx = clamp((anchorX - tx) * str, -maxX, maxX);
        if (Number.isFinite(ty)) fy = clamp((anchorY - ty) * str, -maxY, maxY);
      }

      // Optional damped impact jolt (single object or array of { at, dur, strength, dir })
      let jx = 0, jy = 0, jt = 0;
      if (jolt) {
        const jolts = Array.isArray(jolt) ? jolt : [jolt];
        for (const j of jolts) {
          if (!j) continue;
          const dur = Math.max(0.08, Number(j.dur) || 0.32);
          const dt = sceneT - (Number(j.at) || 0);
          if (dt < 0 || dt > dur) continue;
          const str = Number(j.strength !== undefined ? j.strength : 14);
          const env = Math.exp(-dt * (4.8 / dur)) * (1 - dt / dur);
          if (j.dir !== undefined && j.dir !== null) {
            const kick = Math.sin(dt * 48) * str * env;
            jx += Math.cos(j.dir) * kick;
            jy += Math.sin(j.dir) * kick;
          } else {
            jx += Math.sin(dt * 54) * str * env;
            jy += Math.cos(dt * 46) * str * 0.78 * env;
          }
          jt += Math.sin(dt * 38) * 0.008 * (str / 14) * env;
        }
      }

      const effPanX = panX + fx;
      const effPanY = panY + fy;
      const prevCam = _activeCamera;
      _activeCamera = { zoom, panX: effPanX, panY: effPanY, anchorX, anchorY };
      ctx.save();
      ctx.translate(anchorX + effPanX + hx + jx, anchorY + effPanY + hy + jy);
      if (tilt || ht || jt) ctx.rotate((tilt || 0) + ht + jt);
      if (zoom !== 1) ctx.scale(zoom, zoom);
      ctx.translate(-anchorX, -anchorY);
      try {
        drawFn();
      } finally {
        _activeCamera = prevCam;
        ctx.restore();
      }
    }

    // 2. Optical Multiplane Parallax Layer (depth: 0.25 distant sky, 1.0 hero plane, 1.45 foreground repoussoir; couples both pan & zoom without double-transforming when nested inside camera()!)
    function parallaxLayer(depth = 1, cam = { panX: 0, panY: 0 }, drawFn) {
      const ax = cam && cam.anchorX !== undefined ? cam.anchorX : (_activeCamera ? _activeCamera.anchorX : W * 0.5);
      const ay = cam && cam.anchorY !== undefined ? cam.anchorY : (_activeCamera ? _activeCamera.anchorY : defaultAnchorY);
      const targetPanX = ((cam && cam.panX) || 0) * depth;
      const targetPanY = ((cam && cam.panY) || 0) * depth;
      const targetZ = cam && cam.zoom !== undefined ? 1 + (cam.zoom - 1) * depth : (_activeCamera ? _activeCamera.zoom : 1);
      let tx = targetPanX;
      let ty = targetPanY;
      let z = targetZ;
      if (_activeCamera) {
        const cz = _activeCamera.zoom || 1;
        tx = (targetPanX - (_activeCamera.panX || 0)) / cz;
        ty = (targetPanY - (_activeCamera.panY || 0)) / cz;
        z = targetZ / cz;
      }
      ctx.save();
      ctx.translate(ax + tx, ay + ty);
      if (Math.abs(z - 1) > 1e-4) ctx.scale(z, z);
      ctx.translate(-ax, -ay);
      try {
        drawFn();
      } finally {
        ctx.restore();
      }
    }

    // 3. Expressive SVG Path2D Renderer (unlocks ANY figurative, organic, or architectural silhouette + Risograph ink offset & paper-cut shadow)
    function drawPath(d, {
      x = 0, y = 0, scale = 1, scaleX = null, scaleY = null, rotate = 0,
      fill = null, stroke = null, strokeW = 2.0, alpha = 1, blend = null,
      misregister = null, misregisterColor = null,
      shadow = false, shadowX = 10, shadowY = 12, shadowColor = 'rgba(20, 18, 15, 0.22)',
    } = {}) {
      const p = _getPath2D(d);
      const sx = scaleX !== null ? scaleX : scale;
      const sy = scaleY !== null ? scaleY : scale;
      ctx.save();
      ctx.translate(x, y);
      if (rotate) ctx.rotate(rotate);
      if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

      if (shadow && fill) {
        ctx.save();
        ctx.translate(shadowX / (sx || 1), shadowY / (sy || 1));
        ctx.fillStyle = shadowColor;
        ctx.globalAlpha = alpha;
        ctx.fill(p);
        ctx.restore();
      }
      if (misregister && (misregisterColor || fill)) {
        const [ox, oy] = Array.isArray(misregister) ? misregister : [3, -2];
        ctx.save();
        if (blend) ctx.globalCompositeOperation = blend;
        ctx.translate(ox / (sx || 1), oy / (sy || 1));
        ctx.fillStyle = misregisterColor || fill;
        ctx.globalAlpha = alpha * 0.55;
        ctx.fill(p);
        ctx.restore();
      }
      if (blend) ctx.globalCompositeOperation = blend;
      ctx.globalAlpha = alpha;
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = strokeW / Math.max(0.01, Math.sqrt(Math.abs(sx * sy)));
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke(p);
      }
      ctx.restore();
      return p;
    }

    // 3b. Topic-Agnostic Organic Catmull-Rom -> Cubic Bezier Path2D builder (sculpts smooth silhouettes from rough control points)
    function smoothPath(pts, { closed = false, tension = 0.5 } = {}) {
      const p = new Path2D();
      if (!Array.isArray(pts) || pts.length < 2) return p;
      const P = pts.map((pt) => (Array.isArray(pt) ? [pt[0], pt[1]] : [pt.x, pt.y]));
      const n = P.length;
      if (n === 2) {
        p.moveTo(P[0][0], P[0][1]);
        p.lineTo(P[1][0], P[1][1]);
        if (closed) p.closePath();
        return p;
      }
      const k = clamp(tension, 0, 1) / 3;
      p.moveTo(P[0][0], P[0][1]);
      const count = closed ? n : n - 1;
      for (let i = 0; i < count; i++) {
        const p0 = closed ? P[(i - 1 + n) % n] : P[Math.max(0, i - 1)];
        const p1 = P[i];
        const p2 = P[(i + 1) % n];
        const p3 = closed ? P[(i + 2) % n] : P[Math.min(n - 1, i + 2)];
        p.bezierCurveTo(
          p1[0] + (p2[0] - p0[0]) * k,
          p1[1] + (p2[1] - p0[1]) * k,
          p2[0] - (p3[0] - p1[0]) * k,
          p2[1] - (p3[1] - p1[1]) * k,
          p2[0],
          p2[1]
        );
      }
      if (closed) p.closePath();
      return p;
    }

    // Helper to apply clip from either Path2D, SVG path string, or custom path-drawing function
    function _clipShape(pathOrFn, opts = {}) {
      if (typeof pathOrFn === 'function') {
        ctx.beginPath();
        pathOrFn(ctx);
        ctx.clip();
      } else {
        const p = _getPath2D(pathOrFn);
        if (opts.x || opts.y) ctx.translate(opts.x || 0, opts.y || 0);
        if (opts.rotate) ctx.rotate(opts.rotate);
        const sx = opts.scaleX !== undefined ? opts.scaleX : (opts.scale || 1);
        const sy = opts.scaleY !== undefined ? opts.scaleY : (opts.scale || 1);
        if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
        ctx.clip(p);
        if (sx !== 1 || sy !== 1) ctx.scale(1 / sx, 1 / sy);
        if (opts.rotate) ctx.rotate(-opts.rotate);
        if (opts.x || opts.y) ctx.translate(-(opts.x || 0), -(opts.y || 0));
      }
    }

    // 4. Clipped Risograph Halftone Screen inside ANY custom silhouette (cached offscreen CanvasPattern — 50-100x faster than per-frame arc loops!)
    const _htCache = window.__atelierHalftoneCache || (window.__atelierHalftoneCache = new Map());
    function _getHalftonePattern(color, spacing, dotR) {
      const sp = Math.max(3, Number(spacing) || 10);
      const r = Math.max(0.4, Number(dotR) || 2.1);
      const key = `${color}|${sp.toFixed(2)}|${r.toFixed(2)}`;
      let pat = _htCache.get(key);
      if (!pat) {
        const reps = Math.abs(sp - Math.round(sp)) < 0.05 ? 2 : 4;
        const tileSz = Math.max(4, Math.round(sp * reps));
        const step = tileSz / reps;
        const tile = document.createElement('canvas');
        tile.width = tileSz;
        tile.height = tileSz;
        const tctx = tile.getContext('2d');
        tctx.fillStyle = color;
        tctx.beginPath();
        const pad = r >= step * 0.48 ? 1 : 0;
        for (let ix = -pad; ix < reps + pad; ix++) {
          for (let iy = -pad; iy < reps + pad; iy++) {
            const dx = (ix + 0.5) * step;
            const dy = (iy + 0.5) * step;
            tctx.moveTo(dx + r, dy);
            tctx.arc(dx, dy, r, 0, Math.PI * 2);
          }
        }
        tctx.fill();
        pat = ctx.createPattern(tile, 'repeat');
        if (_htCache.size > 128) _htCache.clear();
        _htCache.set(key, pat);
      }
      return pat;
    }

    function halftoneFill(pathOrFn, {
      color = dCool, spacing = 10, angle = 32, dotR = 2.1, alpha = 0.48,
      x = 0, y = 0, scale = 1, scaleX, scaleY, rotate = 0,
      bounds = { x: 0, y: 0, w: W, h: H },
    } = {}) {
      ctx.save();
      _clipShape(pathOrFn, { x, y, scale, scaleX, scaleY, rotate });
      ctx.globalAlpha = alpha;
      const cx = bounds.x + bounds.w * 0.5;
      const cy = bounds.y + bounds.h * 0.5;
      const diag = Math.hypot(bounds.w, bounds.h) * 0.58;
      ctx.translate(cx, cy);
      ctx.rotate((angle * Math.PI) / 180);
      ctx.fillStyle = _getHalftonePattern(color, spacing, dotR);
      ctx.fillRect(-diag, -diag, diag * 2, diag * 2);
      ctx.restore();
    }

    // 5. Clipped Woodblock / Linocut Engraving Hatching inside ANY custom silhouette
    function woodcutShade(pathOrFn, {
      color = dInk, angle = -35, step = 7.5, lineW = 1.4, alpha = 0.46, cross = false,
      x = 0, y = 0, scale = 1, scaleX, scaleY, rotate = 0,
      bounds = { x: 0, y: 0, w: W, h: H },
    } = {}) {
      ctx.save();
      _clipShape(pathOrFn, { x, y, scale, scaleX, scaleY, rotate });
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.globalAlpha = alpha;
      const cx = bounds.x + bounds.w * 0.5;
      const cy = bounds.y + bounds.h * 0.5;
      const diag = Math.hypot(bounds.w, bounds.h) * 0.58;
      const drawPass = (deg) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((deg * Math.PI) / 180);
        ctx.beginPath();
        for (let gy = -diag; gy <= diag; gy += step) {
          ctx.moveTo(-diag, gy);
          ctx.lineTo(diag, gy);
        }
        ctx.stroke();
        ctx.restore();
      };
      drawPass(angle);
      if (cross) drawPass(angle + 84);
      ctx.restore();
    }

    // 6. Tactile Layered Cut-Paper Silhouette (Saul Bass / Japanese Kirie craft — accepts Path2D, SVG path string, or drawFn(ctx))
    // Pass borderW > 0 for magazine die-cut sticker border (e.g. { borderW: 6, borderColor: '#FAF6EE' }).
    function paperCut(pathOrFn, {
      fill = dInk, shadowX = 11, shadowY = 13, shadowColor = 'rgba(18, 16, 14, 0.24)',
      stroke = null, strokeW = 1.8, borderW = 0, borderColor = '#FAF6EE', alpha = 1,
    } = {}) {
      const p = typeof pathOrFn === 'function' ? null : _getPath2D(pathOrFn);
      const traceShape = () => {
        if (p) return p;
        ctx.beginPath();
        pathOrFn(ctx);
        return null;
      };

      ctx.save();
      ctx.translate(shadowX, shadowY);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = shadowColor;
      if (borderW > 0) {
        const sp = traceShape();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.lineWidth = borderW * 2;
        ctx.strokeStyle = shadowColor;
        if (sp) { ctx.fill(sp); ctx.stroke(sp); } else { ctx.fill(); ctx.stroke(); }
      } else if (p) {
        ctx.fill(p);
      } else {
        ctx.beginPath();
        pathOrFn(ctx);
        ctx.fill();
      }
      ctx.restore();

      if (borderW > 0) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = borderW * 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        const bp = traceShape();
        if (bp) ctx.stroke(bp); else ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill;
      if (p) {
        ctx.fill(p);
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = strokeW;
          ctx.lineJoin = 'round';
          ctx.stroke(p);
        }
      } else {
        ctx.beginPath();
        pathOrFn(ctx);
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = strokeW;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 7. Variable-Width Calligraphic Sumi-e / Dip-Pen Brush Stroke
    function inkBrush(points, { color = dInk, maxW = 11, minW = 1.4, alpha = 0.92 } = {}) {
      if (!points || points.length < 2) return;
      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      const leftPts = [];
      const rightPts = [];
      const n = points.length;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const taper = Math.sin(u * Math.PI);
        const w = (minW + (maxW - minW) * Math.pow(taper, 0.72)) * 0.5;
        const pPrev = points[Math.max(0, i - 1)];
        const pNext = points[Math.min(n - 1, i + 1)];
        const dx = pNext[0] - pPrev[0];
        const dy = pNext[1] - pPrev[1];
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        leftPts.push([points[i][0] + nx * w, points[i][1] + ny * w]);
        rightPts.push([points[i][0] - nx * w, points[i][1] - ny * w]);
      }
      ctx.beginPath();
      ctx.moveTo(leftPts[0][0], leftPts[0][1]);
      for (let i = 1; i < n; i++) ctx.lineTo(leftPts[i][0], leftPts[i][1]);
      for (let i = n - 1; i >= 0; i--) ctx.lineTo(rightPts[i][0], rightPts[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 8. Van Gogh Directional Rhythm Field (theme-aware crisp woodblock/linocut dashes carrying emotional atmosphere)
    // mode: 'swirl' (turbulence/longing around cx,cy) | 'radiate' (awakening/calm) | 'wind' (momentum/passage of time)
    function rhythmField(x, y, w, h, {
      cx = x + w * 0.5, cy = y + h * 0.5, mode = 'swirl',
      color = dCool, cols = 18, rows = 10, strokeLen = 20, lineW = 2.0, alpha = 0.28, phase = 0,
    } = {}) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineW;
      ctx.lineCap = 'round';
      const dx = w / Math.max(1, cols);
      const dy = h / Math.max(1, rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = x + (c + 0.5 + (rand() - 0.5) * 0.35) * dx;
          const py = y + (r + 0.5 + (rand() - 0.5) * 0.35) * dy;
          const vx = px - cx;
          const vy = py - cy;
          const dist = Math.hypot(vx, vy) || 1;
          let ang;
          if (mode === 'radiate') {
            ang = Math.atan2(vy, vx) + Math.sin(dist * 0.015 - phase) * 0.14;
          } else if (mode === 'wind') {
            ang = -0.18 + Math.sin(px * 0.005 - phase + py * 0.004) * 0.32;
          } else {
            // 'swirl': tangential Starry-Night flow wrapping around focal core
            ang = Math.atan2(vy, vx) + Math.PI * 0.5 + Math.sin(dist * 0.018 - phase) * 0.28;
          }
          const falloff = mode === 'wind' ? 1 : Math.min(1, dist / (Math.min(w, h) * 0.22));
          if (falloff < 0.18) continue;
          const half = strokeLen * (0.65 + rand() * 0.5) * 0.5;
          ctx.globalAlpha = alpha * falloff * (0.6 + rand() * 0.4);
          ctx.beginPath();
          ctx.moveTo(px - Math.cos(ang) * half, py - Math.sin(ang) * half);
          ctx.quadraticCurveTo(
            px - Math.sin(ang) * 2.5,
            py + Math.cos(ang) * 2.5,
            px + Math.cos(ang) * half,
            py + Math.sin(ang) * half
          );
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 9. Optical Match-Cut Portal / Iris / Slit Bridge
    function matchPortal(p = 0, { x = W * 0.5, y = H * 0.5, color = dInk, shape = 'iris', alpha = 1 } = {}) {
      const k = Math.max(0, Math.min(1, p));
      if (k <= 0.001) return;
      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      if (shape === 'slit') {
        const w = W * k;
        ctx.fillRect(x - w * 0.5, 0, w, H);
      } else {
        const maxR = Math.hypot(W, H);
        ctx.beginPath();
        ctx.arc(x, y, maxR * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 10. Quiet Archival Sunlit Dust / Paper Motes (keeps long holds visibly breathing past H.264 quantization)
    function dustMotes(count = 14, {
      color = dSecondary, alpha = 0.34, minR = 1.4, maxR = 3.2, speed = 16,
      bounds = { x: 0, y: 0, w: W, h: safeHorizonY },
    } = {}) {
      ctx.save();
      ctx.fillStyle = color;
      for (let i = 0; i < count; i++) {
        const bx = bounds.x + rand() * bounds.w;
        const by = bounds.y + rand() * bounds.h;
        const r = minR + rand() * (maxR - minR);
        const phase = rand() * Math.PI * 2;
        const vx = (0.45 + rand() * 0.75) * speed;
        const vy = (-0.25 - rand() * 0.45) * speed;
        const x = bounds.x + (((bx - bounds.x + sceneT * vx + Math.sin(sceneT * 0.9 + phase) * 14) % bounds.w) + bounds.w) % bounds.w;
        const y = bounds.y + (((by - bounds.y + sceneT * vy + Math.cos(sceneT * 0.7 + phase) * 10) % bounds.h) + bounds.h) % bounds.h;
        ctx.globalAlpha = alpha * (0.55 + 0.45 * Math.sin(sceneT * 1.4 + phase));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function hexToRgba(hex, a = 1) {
      if (!hex || typeof hex !== 'string') return `rgba(15,14,13,${a})`;
      if (hex.startsWith('rgb')) return hex;
      let h = hex.replace('#', '').trim();
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16);
      if (Number.isNaN(n)) return `rgba(15,14,13,${a})`;
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }

    // 11. Caravaggio / Hopper Dynamic Chiaroscuro Spotlight Veil (darkens/opens mid-beat around focal emotion)
    function spotFocus(cx, cy, r = Math.min(W, H) * 0.28, {
      darkness = 0.62, color = dDeep, softness = 0.55,
    } = {}) {
      const d = Math.max(0, Math.min(0.95, darkness));
      if (d <= 0.005) return;
      const innerR = Math.max(4, r * (1 - Math.max(0.05, Math.min(0.9, softness))));
      const outerR = Math.max(innerR + 12, r * (1.45 + softness * 1.1));
      ctx.save();
      const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.58, hexToRgba(color, d * 0.52));
      grad.addColorStop(1, hexToRgba(color, d));
      ctx.fillStyle = grad;
      ctx.fillRect(-W * 0.15, -H * 0.15, W * 1.3, H * 1.3);
      ctx.restore();
    }

    // 12. Poetic Inner-Weather Print Layers ('rain' | 'embers' | 'mist' | 'snow')
    function weather(mode = 'rain', {
      count = 42, color = null, alpha = 0.34, speed = 1.0, angle = 0.16,
      bounds = { x: 0, y: 0, w: W, h: safeHorizonY + 40 },
    } = {}) {
      const m = String(mode || 'rain').toLowerCase();
      ctx.save();
      if (m === 'mist') {
        const col = color || dPaper;
        const bands = Math.max(3, Math.min(10, Math.round(count / 6)));
        for (let i = 0; i < bands; i++) {
          const by = bounds.y + bounds.h * (0.28 + (i / Math.max(1, bands)) * 0.66);
          const bw = bounds.w * (0.42 + rand() * 0.38);
          const bh = 26 + rand() * 44;
          const phase = rand() * bounds.w;
          const dir = i % 2 === 0 ? 1 : -1;
          const x = bounds.x - bw * 0.3 + (((phase + sceneT * 24 * speed * dir) % (bounds.w + bw)) + (bounds.w + bw)) % (bounds.w + bw) - bw * 0.35;
          const grad = ctx.createLinearGradient(x, by, x + bw, by);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(0.5, hexToRgba(col, alpha * (0.5 + 0.35 * Math.sin(sceneT * 0.6 + i))));
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(x + bw * 0.5, by, bw * 0.5, bh * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (m === 'embers') {
        const col = color || dPrimary;
        for (let i = 0; i < count; i++) {
          const bx = bounds.x + rand() * bounds.w;
          const by = bounds.y + rand() * bounds.h;
          const r = 1.3 + rand() * 2.6;
          const ph = rand() * Math.PI * 2;
          const rise = (28 + rand() * 46) * speed;
          const x = bounds.x + (((bx - bounds.x + Math.sin(sceneT * 1.1 + ph) * 26 + sceneT * 10 * speed) % bounds.w) + bounds.w) % bounds.w;
          const y = bounds.y + (((by - bounds.y - sceneT * rise) % bounds.h) + bounds.h) % bounds.h;
          const life = Math.sin(((y - bounds.y) / Math.max(1, bounds.h)) * Math.PI);
          ctx.fillStyle = i % 3 === 0 ? dGold : col;
          ctx.globalAlpha = alpha * Math.max(0.1, life) * (0.65 + 0.35 * Math.sin(sceneT * 3.2 + ph));
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (m === 'snow') {
        const col = color || dIvory;
        ctx.fillStyle = col;
        for (let i = 0; i < count; i++) {
          const bx = bounds.x + rand() * bounds.w;
          const by = bounds.y + rand() * bounds.h;
          const r = 1.4 + rand() * 2.5;
          const ph = rand() * Math.PI * 2;
          const fall = (22 + rand() * 34) * speed;
          const x = bounds.x + (((bx - bounds.x + Math.sin(sceneT * 0.9 + ph) * 22) % bounds.w) + bounds.w) % bounds.w;
          const y = bounds.y + (((by - bounds.y + sceneT * fall) % bounds.h) + bounds.h) % bounds.h;
          ctx.globalAlpha = alpha * (0.45 + 0.55 * (r / 4));
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // 'rain': slanted woodcut melancholic streaks
        const col = color || dCool;
        ctx.strokeStyle = col;
        ctx.lineCap = 'round';
        const dx = Math.sin(angle);
        const dy = Math.cos(angle);
        for (let i = 0; i < count; i++) {
          const bx = bounds.x + rand() * bounds.w;
          const by = bounds.y + rand() * bounds.h;
          const len = 26 + rand() * 44;
          const fall = (240 + rand() * 190) * speed;
          const x = bounds.x + (((bx - bounds.x - sceneT * fall * dx) % bounds.w) + bounds.w) % bounds.w;
          const y = bounds.y + (((by - bounds.y + sceneT * fall * dy) % bounds.h) + bounds.h) % bounds.h;
          ctx.lineWidth = 0.9 + rand() * 0.9;
          ctx.globalAlpha = alpha * (0.45 + rand() * 0.55);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - dx * len, y + dy * len);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 13. Psychological Pressure Vignette & Closing Repoussoir Frame (claustrophobia, dread -> release)
    function vignette(intensity = 0.35, { color = dDeep, squeezeX = 0 } = {}) {
      const k = Math.max(0, Math.min(0.92, intensity));
      ctx.save();
      if (k > 0.005) {
        const grad = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.28, W * 0.5, H * 0.48, Math.hypot(W, H) * 0.62);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.65, hexToRgba(color, k * 0.42));
        grad.addColorStop(1, hexToRgba(color, k));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }
      const sq = Math.max(0, Math.min(0.32, squeezeX));
      if (sq > 0.002) {
        const barW = W * sq;
        ctx.fillStyle = color;
        ctx.globalAlpha = Math.max(0.75, k + 0.45);
        ctx.fillRect(0, 0, barW, H);
        ctx.fillRect(W - barW, 0, barW, H);
      }
      ctx.restore();
    }

    // 14. Voice-Coupled Living Respiration / Heartbeat Curve (0..1)
    function breath(speed = 0.9, depth = 1.0) {
      const base = 0.5 + 0.5 * Math.sin(sceneT * speed * Math.PI * 0.72);
      const voice = Math.max(0, Math.min(1, voiceEnergy || 0));
      return Math.max(0, Math.min(1, (base * 0.74 + voice * 0.26) * depth));
    }

    // 14b. Cinema Gobo Light (projected window panes, shutter slats, arched portal rays, or feathered directional beams)
    function goboLight(x, y, w, h, {
      mode = 'window', angle = 0.28, color = dSecondary, alpha = 0.22,
      cols = 2, rows = 3, slats = 5, drift = 0,
    } = {}) {
      if (alpha <= 0.002 || w <= 2 || h <= 2) return;
      ctx.save();
      ctx.translate(x + drift, y);
      ctx.transform(1, 0, Math.tan(angle), 1, 0, 0);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, hexToRgba(color, alpha));
      grad.addColorStop(0.55, hexToRgba(color, alpha * 0.62));
      grad.addColorStop(1, hexToRgba(color, 0));
      ctx.fillStyle = grad;

      if (mode === 'slats') {
        const count = Math.max(2, Math.floor(slats));
        const slot = h / count;
        for (let i = 0; i < count; i++) {
          ctx.fillRect(0, i * slot, w, slot * 0.56);
        }
      } else if (mode === 'arch') {
        const r = w * 0.5;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, r);
        ctx.arc(r, r, r, Math.PI, Math.PI * 2);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      } else if (mode === 'beam') {
        ctx.beginPath();
        ctx.moveTo(w * 0.14, 0);
        ctx.lineTo(w * 0.86, 0);
        ctx.lineTo(w * 1.18, h);
        ctx.lineTo(-w * 0.18, h);
        ctx.closePath();
        ctx.fill();
      } else {
        // Default 'window': Hopper / Caravaggio sunlit mullion panes
        const c = Math.max(1, Math.floor(cols));
        const r = Math.max(1, Math.floor(rows));
        const gapX = Math.max(8, w * 0.06);
        const gapY = Math.max(8, h * 0.05);
        const pw = (w - gapX * (c - 1)) / c;
        const ph = (h - gapY * (r - 1)) / r;
        for (let ci = 0; ci < c; ci++) {
          for (let ri = 0; ri < r; ri++) {
            ctx.fillRect(ci * (pw + gapX), ri * (ph + gapY), pw, ph);
          }
        }
      }
      ctx.restore();
    }

    // 14c. Lightweight Painterly Ink / Watercolor Atmospheric Wash (zero heavy blur filters, deterministic)
    function inkWash(cx, cy, rx, ry = rx * 0.72, {
      color = dCool, alpha = 0.16, layers = 4, wobble = 0.22, seed = 17, blend = null, angle = 0,
    } = {}) {
      if (alpha <= 0.002 || rx <= 2 || ry <= 2) return;
      const rng = mulberry32((seed * 7919 + 1013) >>> 0);
      const count = Math.max(2, Math.min(7, Math.floor(layers)));
      const ptsN = 14;
      ctx.save();
      ctx.translate(cx, cy);
      if (angle) ctx.rotate(angle);
      if (blend) ctx.globalCompositeOperation = blend;
      ctx.fillStyle = color;

      for (let l = 0; l < count; l++) {
        const scale = 0.68 + (l / Math.max(1, count - 1)) * 0.42;
        const ox = (rng() - 0.5) * rx * 0.14;
        const oy = (rng() - 0.5) * ry * 0.14;
        const p1 = rng() * Math.PI * 2;
        const p2 = rng() * Math.PI * 2;
        const pts = [];
        for (let i = 0; i < ptsN; i++) {
          const a = (i / ptsN) * Math.PI * 2;
          const mod = 1 + Math.sin(a * 3 + p1) * wobble * 0.58 + Math.cos(a * 5 + p2) * wobble * 0.42;
          pts.push([ox + Math.cos(a) * rx * scale * mod, oy + Math.sin(a) * ry * scale * mod]);
        }
        const layerAlpha = Math.min(1, (alpha / count) * (1.75 - l * 0.16));
        const rMax = Math.max(rx, ry) * scale * (1 + wobble);
        const grad = ctx.createRadialGradient(ox, oy, rMax * 0.08, ox, oy, rMax);
        grad.addColorStop(0, hexToRgba(color, layerAlpha));
        grad.addColorStop(0.62, hexToRgba(color, layerAlpha * 0.52));
        grad.addColorStop(1, hexToRgba(color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let i = 0; i < ptsN; i++) {
          const curr = pts[i];
          const next = pts[(i + 1) % ptsN];
          const mx = (curr[0] + next[0]) * 0.5;
          const my = (curr[1] + next[1]) * 0.5;
          if (i === 0) {
            const prev = pts[ptsN - 1];
            ctx.moveTo((prev[0] + curr[0]) * 0.5, (prev[1] + curr[1]) * 0.5);
          }
          ctx.quadraticCurveTo(curr[0], curr[1], mx, my);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 15. Ground-Locked Articulated Print-Figure Rig (woodblock | bauhaus | ink; 19 poses x 9 emotions + curved spine; returns exact body/hand anchors)
    const ACTOR_POSES = {
      stand:     { lean: 0.03,  head: 0.0,   spine: 0.0,   lTh: -0.09, lSh: -0.05, rTh: 0.11,  rSh: 0.05,  lUa: -0.14, lFa: 0.06,  rUa: 0.16,  rFa: 0.34 },
      slouch:    { lean: 0.28,  head: 0.32,  spine: 0.26,  lTh: -0.12, lSh: -0.06, rTh: 0.14,  rSh: 0.04,  lUa: 0.12,  lFa: 0.28,  rUa: 0.22,  rFa: 0.42 },
      sit:       { lean: 0.08,  head: 0.06,  spine: 0.10,  lTh: 1.88,  lSh: 1.04,  rTh: 2.08,  rSh: 0.78,  lUa: 0.44,  lFa: 1.16,  rUa: 0.62,  rFa: 1.32, seated: true },
      'sit-ledge': { lean: 0.06, head: 0.04, spine: 0.05,  lTh: 1.48,  lSh: 0.08,  rTh: 1.54,  rSh: 0.22,  lUa: 0.22,  lFa: 0.98,  rUa: 0.36,  rFa: 1.14, seated: true, ledgeSeated: true },
      reach:     { lean: 0.18,  head: -0.1,  spine: -0.06, lTh: -0.22, lSh: -0.14, rTh: 0.24,  rSh: 0.08,  lUa: -0.22, lFa: 0.12,  rUa: 1.65,  rFa: 2.02 },
      point:     { lean: 0.08,  head: -0.04, spine: -0.04, lTh: -0.12, lSh: -0.06, rTh: 0.16,  rSh: 0.06,  lUa: -0.16, lFa: 0.08,  rUa: 1.38,  rFa: 1.58 },
      push:      { lean: 0.42,  head: 0.14,  spine: 0.14,  lTh: -0.44, lSh: -0.52, rTh: 0.36,  rSh: -0.08, lUa: 1.18,  lFa: 1.54,  rUa: 1.32,  rFa: 1.62 },
      carry:     { lean: 0.04,  head: 0.02,  spine: 0.04,  lTh: -0.10, lSh: -0.06, rTh: 0.12,  rSh: 0.05,  lUa: -0.15, lFa: 0.05,  rUa: 0.52,  rFa: 1.48 },
      climb:     { lean: 0.24,  head: -0.12, spine: 0.08,  lTh: -0.28, lSh: -0.34, rTh: 0.92,  rSh: -0.05, lUa: -0.28, lFa: 0.24,  rUa: 0.85,  rFa: 1.58 },
      shrug:     { lean: -0.04, head: 0.06,  spine: 0.0,   lTh: -0.12, lSh: -0.06, rTh: 0.12,  rSh: 0.06,  lUa: -0.55, lFa: -1.35, rUa: 0.58,  rFa: 1.42 },
      'look-up': { lean: -0.10, head: -0.36, spine: -0.14, lTh: -0.11, lSh: -0.06, rTh: 0.13,  rSh: 0.06,  lUa: -0.18, lFa: 0.02,  rUa: 0.18,  rFa: 0.44 },
      think:     { lean: 0.08,  head: 0.16,  spine: 0.10,  lTh: -0.09, lSh: -0.04, rTh: 0.12,  rSh: 0.05,  lUa: 0.18,  lFa: 0.92,  rUa: 0.42,  rFa: 2.38 },
      walk:      { lean: 0.12,  head: 0.0,   spine: 0.02,  lTh: 0.0,   lSh: 0.0,   rTh: 0.0,   rSh: 0.0,   lUa: 0.0,   lFa: 0.0,   rUa: 0.0,   rFa: 0.0,  walking: true },
      // Pure body-language emotional action poses (no facial cues required)
      kneel:     { lean: 0.34,  head: 0.48,  spine: 0.32,  lTh: 0.0,   lSh: -1.57, rTh: 1.48,  rSh: 0.18,  lUa: 0.34,  lFa: 0.84,  rUa: 0.56,  rFa: 1.06, kneeling: true },
      collapse:  { lean: 0.30,  head: 0.52,  spine: 0.36,  lTh: -0.16, lSh: -0.10, rTh: 0.20,  rSh: 0.06,  lUa: 0.96,  lFa: 3.38,  rUa: 1.18,  rFa: 3.46 },
      celebrate: { lean: -0.16, head: -0.44, spine: -0.24, lTh: -0.24, lSh: -0.32, rTh: 0.24,  rSh: 0.14,  lUa: -2.42, lFa: -2.72, rUa: 2.46,  rFa: 2.78 },
      guarded:   { lean: -0.06, head: 0.06,  spine: 0.02,  lTh: -0.05, lSh: -0.03, rTh: 0.06,  rSh: 0.04,  lUa: -0.38, lFa: 1.52,  rUa: 0.42,  rFa: -1.52 },
      embrace:   { lean: 0.16,  head: 0.18,  spine: 0.08,  lTh: -0.10, lSh: -0.06, rTh: 0.14,  rSh: 0.08,  lUa: 0.88,  lFa: 1.72,  rUa: 1.14,  rFa: 1.98 },
      offer:     { lean: 0.12,  head: -0.14, spine: -0.08, lTh: -0.14, lSh: -0.08, rTh: 0.16,  rSh: 0.08,  lUa: 0.62,  lFa: 1.52,  rUa: 0.88,  rFa: 1.78 },
      recoil:    { lean: -0.26, head: 0.18,  spine: 0.22,  lTh: -0.34, lSh: -0.12, rTh: 0.28,  rSh: 0.22,  lUa: -0.58, lFa: -0.32, rUa: 0.98,  rFa: 2.38 },
      confront:  { lean: 0.24,  head: 0.04,  spine: -0.10, lTh: -0.36, lSh: -0.44, rTh: 0.40,  rSh: 0.08,  lUa: -0.52, lFa: 0.45,  rUa: 1.52,  rFa: 1.72 },
      bow:       { lean: 0.68,  head: 0.42,  spine: 0.24,  lTh: -0.06, lSh: -0.04, rTh: 0.08,  rSh: 0.04,  lUa: 0.14,  lFa: 0.24,  rUa: 0.26,  rFa: 0.36 },
      run:       { lean: 0.34,  head: -0.06, spine: 0.04,  lTh: 0.0,   lSh: 0.0,   rTh: 0.0,   rSh: 0.0,   lUa: 0.0,   lFa: 0.0,   rUa: 0.0,   rFa: 0.0,  running: true },
    };

    // Composable 15-emotion core spectrum: quiet, dignified body-language modulation (ZERO cartoon bounce or random tremor!)
    const ACTOR_EMOTIONS = {
      neutral: { lean: 0,     head: 0,     spine: 0,     shDrop: 0,    armBias: 0,     stance: 0,     breathSpd: 0.55, breathAmp: 0.75, gait: 1.0  },
      serene:  { lean: 0,     head: -0.05, spine: -0.05, shDrop: 1.0,  armBias: -0.04, stance: 0,     breathSpd: 0.36, breathAmp: 0.85, gait: 0.88 },
      happy:   { lean: -0.08, head: -0.26, spine: -0.22, shDrop: -2.4, armBias: 0.28,  stance: 0.05,  breathSpd: 0.72, breathAmp: 0.90, gait: 1.12 },
      love:    { lean: 0.14,  head: 0.14,  spine: 0.08,  shDrop: 0.6,  armBias: 0.26,  stance: 0.0,   breathSpd: 0.44, breathAmp: 0.95, gait: 0.90 },
      awe:     { lean: -0.13, head: -0.46, spine: -0.18, shDrop: -1.8, armBias: 0.34,  stance: 0.06,  breathSpd: 0.28, breathAmp: 0.45, gait: 0.84 },
      curious: { lean: 0.13,  head: -0.09, spine: -0.04, shDrop: -0.5, armBias: 0.10,  stance: 0.03,  breathSpd: 0.60, breathAmp: 0.70, gait: 1.02 },
      passion: { lean: 0.16,  head: -0.22, spine: -0.26, shDrop: -2.2, armBias: 0.40,  stance: 0.10,  breathSpd: 0.88, breathAmp: 1.15, gait: 1.14 },
      defiant: { lean: -0.11, head: -0.34, spine: -0.25, shDrop: -2.4, armBias: 0.18,  stance: 0.12,  breathSpd: 0.50, breathAmp: 0.85, gait: 1.04 },
      angry:   { lean: 0.24,  head: 0.16,  spine: -0.14, shDrop: -2.4, armBias: 0.24,  stance: 0.15,  breathSpd: 1.05, breathAmp: 1.25, gait: 1.18 },
      sad:     { lean: 0.17,  head: 0.38,  spine: 0.32,  shDrop: 3.8,  armBias: -0.18, stance: -0.03, breathSpd: 0.36, breathAmp: 1.05, gait: 0.74 },
      weary:   { lean: 0.23,  head: 0.32,  spine: 0.38,  shDrop: 4.6,  armBias: -0.24, stance: 0.03,  breathSpd: 0.32, breathAmp: 1.15, gait: 0.70 },
      shame:   { lean: 0.26,  head: 0.54,  spine: 0.44,  shDrop: 5.2,  armBias: -0.34, stance: -0.07, breathSpd: 0.40, breathAmp: 0.65, gait: 0.68 },
      fear:    { lean: -0.16, head: 0.28,  spine: 0.38,  shDrop: 4.4,  armBias: -0.12, stance: 0.09,  breathSpd: 1.05, breathAmp: 1.05, gait: 0.80 },
      anxious: { lean: 0.07,  head: 0.16,  spine: 0.20,  shDrop: -2.8, armBias: -0.24, stance: -0.04, breathSpd: 1.10, breathAmp: 0.95, gait: 1.06 },
      cold:    { lean: -0.06, head: -0.08, spine: -0.05, shDrop: -1.0, armBias: -0.32, stance: -0.06, breathSpd: 0.24, breathAmp: 0.15, gait: 0.84 },
    };

    function _evalPose(name, walkPhase, hasExplicitPhase = false, gaitMul = 1.0) {
      const p = ACTOR_POSES[name] || ACTOR_POSES.stand;
      if ((name === 'push' || name === 'carry') && hasExplicitPhase) {
        // Weighted laboring stride when pushing/carrying across terrain (eliminates frozen ice-skating statues!)
        const ph = ((walkPhase % 1) + 1) % 1;
        const g = Math.max(0.65, Math.min(1.15, gaitMul || 1.0));
        const isPush = name === 'push';
        const heavyLeg = (u) => {
          if (u < 0.62) {
            const k = u / 0.62;
            const ease = k * k * (3 - 2 * k);
            const th = ((isPush ? 0.42 : 0.30) - ease * (isPush ? 0.86 : 0.58)) * g;
            const bend = isPush ? (0.34 - ease * 0.24) : (0.14 + Math.sin(k * Math.PI) * 0.10);
            return { th, sh: th - bend };
          }
          const k = (u - 0.62) / 0.38;
          const ease = k * k * (3 - 2 * k);
          const th = ((isPush ? -0.44 : -0.28) + ease * (isPush ? 0.86 : 0.58)) * g;
          const lift = Math.sin(k * Math.PI) * (isPush ? 0.58 : 0.52);
          return { th, sh: th - 0.18 - lift };
        };
        const L = heavyLeg(ph);
        const R = heavyLeg((ph + 0.5) % 1);
        const heave = Math.sin(ph * Math.PI * 4) * 0.04;
        return {
          lean: (isPush ? 0.46 : 0.10) + heave,
          head: (isPush ? 0.18 : 0.04) + heave * 0.5,
          spine: isPush ? 0.16 : 0.08,
          lTh: L.th, lSh: L.sh,
          rTh: R.th, rSh: R.sh,
          lUa: isPush ? 1.20 + heave * 0.6 : -0.12,
          lFa: isPush ? 1.56 + heave * 0.4 : 0.18,
          rUa: isPush ? 1.32 + heave * 0.6 : 0.54,
          rFa: isPush ? 1.62 + heave * 0.4 : 1.48,
          seated: false,
          kneeling: false,
          walking: true,
        };
      }
      if (name === 'climb' && hasExplicitPhase) {
        // Weighted alternating stair-climb gait: 1 full cycle = 2 steps (left push-up, right lift-to-tread)
        const ph = ((walkPhase % 1) + 1) % 1;
        const climbLeg = (u) => {
          if (u < 0.50) {
            // Stance push-up: planted knee extends cleanly as body rises onto tread
            const k = u / 0.50;
            const ease = k * k * (3 - 2 * k);
            const th = 0.86 - ease * 1.08; // +0.86 high step -> -0.22 trailing push-off
            const sh = -0.04 - ease * 0.24 - Math.sin(k * Math.PI) * 0.10;
            return { th, sh };
          }
          // Swing lift: trailing foot clears riser and arcs up onto next tread
          const k = (u - 0.50) / 0.50;
          const ease = k * k * (3 - 2 * k);
          const th = -0.22 + ease * 1.08;
          const lift = Math.sin(k * Math.PI);
          const sh = th - 0.72 - lift * 0.34;
          return { th, sh };
        };
        const L = climbLeg(ph);
        const R = climbLeg((ph + 0.5) % 1);
        const w = ph * Math.PI * 2;
        const s = Math.sin(w);
        return {
          lean: 0.22 + Math.abs(Math.cos(w)) * 0.08,
          head: -0.14 + Math.sin(w * 2) * 0.03,
          spine: 0.08,
          lTh: L.th, lSh: L.sh,
          rTh: R.th, rSh: R.sh,
          lUa: 0.14 - s * 0.42,
          lFa: 0.58 - s * 0.48,
          rUa: 0.14 + s * 0.42,
          rFa: 0.58 + s * 0.48,
          seated: false,
          kneeling: false,
        };
      }
      if (p.running) {
        // Dynamic sprint/run gait (bent pumping elbows, high knee drive, strong forward lean)
        const ph = ((walkPhase % 1) + 1) % 1;
        const g = Math.max(0.75, Math.min(1.25, gaitMul || 1.0));
        const runLeg = (u) => {
          if (u < 0.42) {
            const k = u / 0.42;
            const ease = k * k * (3 - 2 * k);
            const th = (0.76 - ease * 1.42) * g; // +0.76 drive -> -0.66 push-off
            const sh = th - (0.18 + Math.sin(k * Math.PI) * 0.32 + (k > 0.6 ? (k - 0.6) * 1.1 : 0));
            return { th, sh };
          }
          const k = (u - 0.42) / 0.58;
          const ease = k * k * (3 - 2 * k);
          const th = (-0.66 + ease * 1.42) * g;
          const sh = th - (0.24 + Math.sin(k * Math.PI) * 1.18);
          return { th, sh };
        };
        const L = runLeg(ph);
        const R = runLeg((ph + 0.5) % 1);
        const w = ph * Math.PI * 2;
        const s = Math.sin(w);
        return {
          lean: 0.32 + Math.abs(Math.cos(w)) * 0.05,
          head: -0.06 + Math.sin(w * 2) * 0.02,
          spine: 0.04,
          lTh: L.th, lSh: L.sh,
          rTh: R.th, rSh: R.sh,
          lUa: -s * 0.78 * g,
          lFa: -s * 0.78 * g + 1.25,
          rUa: s * 0.78 * g,
          rFa: s * 0.78 * g + 1.25,
          seated: false,
          kneeling: false,
          running: true,
        };
      }
      if (!p.walking) return p;
      // Asymmetric human gait: grounded straighter stance leg + bent-knee swing recovery (zero robotic metronome!)
      const ph = ((walkPhase % 1) + 1) % 1;
      const g = Math.max(0.65, Math.min(1.25, gaitMul || 1.0));
      const legAngles = (u) => {
        // u in [0..0.55]: grounded stance pushing cleanly back; [0.55..1.0]: lifted swing forward with knee bend
        if (u < 0.55) {
          const k = u / 0.55;
          const ease = k * k * (3 - 2 * k);
          const th = (0.34 - ease * 0.66) * g; // +0.34 forward contact -> -0.32 push-off
          const kneeBend = Math.sin(k * Math.PI) * 0.08 + (k > 0.72 ? (k - 0.72) * 0.9 : 0);
          return { th, sh: th - kneeBend };
        }
        const k = (u - 0.55) / 0.45;
        const ease = k * k * (3 - 2 * k);
        const th = (-0.32 + ease * 0.66) * g; // swing forward
        const kneeBend = Math.sin(k * Math.PI) * (0.72 * g); // natural lifted heel clearance
        return { th, sh: th - kneeBend };
      };
      const L = legAngles(ph);
      const R = legAngles((ph + 0.5) % 1);
      const w = ph * Math.PI * 2;
      const s = Math.sin(w);
      return {
        lean: 0.08 + Math.abs(Math.cos(w)) * 0.025,
        head: -0.01 + Math.sin(w * 2) * 0.015,
        spine: 0.02,
        lTh: L.th,
        lSh: L.sh,
        rTh: R.th,
        rSh: R.sh,
        lUa: -s * 0.26 * g,
        lFa: -s * 0.26 * g + 0.24 + Math.max(0, -s) * 0.14,
        rUa: s * 0.26 * g,
        rFa: s * 0.26 * g + 0.24 + Math.max(0, s) * 0.14,
        seated: false,
        kneeling: false,
      };
    }

    function actor(x, y, {
      pose = 'stand', poseTo = null, mix = 0, facing = 1, scale = 1.0,
      emotion = 'neutral', emotionTo = null, emotionIntensity = 1.0,
      framing = 'full', // 'full' (ground-locked feet at y) | 'bust' (macro close-up cropped cleanly at waist y)
      seat = 'floor', // 'floor' (grounded floor-sit: pelvis & heels flush on y) | 'ledge' (hips flush on ledgeTopY, legs hang below)
      walkPhase = null, stridePx = null, lookAt = null, style = 'woodblock',
      color = dInk, accent = dPrimary, alpha = 1, shadow = true, light = undefined, measureOnly = false,
    } = {}) {
      const f = facing < 0 ? -1 : 1;
      const mRaw = Math.max(0, Math.min(1, mix || 0));
      const easeS = (u) => {
        const c = Math.max(0, Math.min(1, u));
        return c * c * c * (c * (c * 6 - 15) + 10); // C2 quintic smootherstep (zero velocity/accel jerk at start & settle!)
      };
      const stagger = (t0, t1) => {
        if (mRaw <= 0) return 0;
        if (mRaw >= 1) return 1;
        return easeS((mRaw - t0) / Math.max(0.01, t1 - t0));
      };
      const m = easeS(mRaw);
      // Sequential overlapping-action kinematic curves: legs/pelvis lead -> spine follows -> arms trail -> forearms & head settle last!
      const mLegs = stagger(0.00, 0.78);
      const mSpine = stagger(0.06, 0.86);
      const mUpperArm = stagger(0.12, 0.94);
      const mForeArm = stagger(0.20, 1.00);
      const mHead = stagger(0.18, 1.00);

      // Blend optional emotion modifier cleanly with intensity scaling (defaults to exact neutral when omitted)
      const emA = ACTOR_EMOTIONS[String(emotion || 'neutral').toLowerCase()] || ACTOR_EMOTIONS.neutral;
      const emB = emotionTo ? (ACTOR_EMOTIONS[String(emotionTo).toLowerCase()] || ACTOR_EMOTIONS.neutral) : emA;
      const emInt = Math.max(0, Math.min(1.5, Number.isFinite(emotionIntensity) ? emotionIntensity : 1.0));
      const eMix = (k, w = mSpine) => (emA[k] + (emB[k] - emA[k]) * w);
      const eDelta = (k, w = mSpine) => eMix(k, w) * emInt;
      const eGait = 1 + (eMix('gait', mLegs) - 1) * Math.min(1, emInt);

      // Auto-lock stride cycle to physical horizontal travel x so feet never ice-skate or sprint frantically!
      const stride = Math.max(40, stridePx || (124 * scale));
      const wp = walkPhase !== null ? walkPhase : ((x * f) / stride);
      const hasPhase = walkPhase !== null;
      const isLedgeSeat = String(seat || 'floor').toLowerCase() === 'ledge';
      const resolveSitName = (nm) => (nm === 'sit' && isLedgeSeat ? 'sit-ledge' : nm);
      const a = _evalPose(resolveSitName(pose), wp, hasPhase, eGait);
      const b = poseTo ? _evalPose(resolveSitName(poseTo), wp, hasPhase, eGait) : a;
      const bl = (k, w = m) => (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * w;

      // Pure calm physiological chest respiration (decoupled from 30fps voice-RMS audio jitter -> ZERO random vibration!)
      const bSpd = 0.55 + (eMix('breathSpd', m) - 0.55) * Math.min(1, emInt);
      const bAmp = 0.75 + (eMix('breathAmp', m) - 0.75) * Math.min(1, emInt);
      const br = Math.sin(sceneT * bSpd * Math.PI * 0.72) * 0.65 * bAmp * scale;
      const eShDrop = eDelta('shDrop', mSpine) * scale;

      const torsoLen = 46 * scale;
      const thighLen = 30 * scale;
      const shinLen = 28 * scale;
      const uArmLen = 23 * scale;
      const fArmLen = 22 * scale;
      const headR = 11.5 * scale;
      const neckLen = 7 * scale;

      // Subtle weighted weight-transfer anticipation during heavy posture shifts (kneel<->stand, sit<->stand, bow<->stand)
      const isHeavyShift = Boolean(poseTo && poseTo !== pose && (
        Boolean(a.kneeling) !== Boolean(b.kneeling) ||
        Boolean(a.seated) !== Boolean(b.seated) ||
        Math.abs((b.lean || 0) - (a.lean || 0)) > 0.28
      ));
      const weightArc = isHeavyShift ? Math.sin(mRaw * Math.PI) : 0;

      const lean = bl('lean', mSpine) + eDelta('lean', mSpine) + weightArc * 0.09;
      let headPitch = bl('head', mHead) + eDelta('head', mHead);
      const spineCurve = bl('spine', mSpine) + eDelta('spine', mSpine) + weightArc * 0.05;

      // Forward kinematics from temporary hip (0, 0) — calm grounded weight, zero random shiver/bounce
      const hip = [x, 0];
      const sh = [
        hip[0] + Math.sin(lean) * torsoLen * f,
        hip[1] - Math.cos(lean) * torsoLen + br + eShDrop,
      ];
      // Curved spine midpoint: positive spineCurve hunches back outward; negative arches chest proud/open
      const spNx = Math.cos(lean) * f;
      const spNy = Math.sin(lean);
      const curveOff = -spineCurve * 12 * scale;
      const chest = [
        (hip[0] + sh[0]) * 0.5 + spNx * curveOff,
        (hip[1] + sh[1]) * 0.5 + spNy * curveOff,
      ];

      const seg = (orig, ang, len) => [orig[0] + Math.sin(ang) * len * f, orig[1] + Math.cos(ang) * len];
      const eStance = (a.walking || b.walking || a.running || b.running || a.seated || b.seated || a.kneeling || b.kneeling) ? 0 : eDelta('stance', mLegs);
      const lKnee = seg(hip, bl('lTh', mLegs) - eStance, thighLen);
      const lFoot = seg(lKnee, bl('lSh', mLegs) - eStance * 0.5, shinLen);
      const rKnee = seg(hip, bl('rTh', mLegs) + eStance, thighLen);
      const rFoot = seg(rKnee, bl('rSh', mLegs) + eStance * 0.5, shinLen);

      // Smooth ground lock across stand <-> floor-sit / ledge-sit <-> kneel (or bust-waist crop when framing === 'bust')
      const isBust = String(framing || 'full').toLowerCase() === 'bust';
      const seatBlend = (a.seated ? 1 : 0) * (1 - mLegs) + (b.seated ? 1 : 0) * mLegs;
      const ledgeBlend = (a.ledgeSeated ? 1 : 0) * (1 - mLegs) + (b.ledgeSeated ? 1 : 0) * mLegs;
      const kneelBlend = (a.kneeling ? 1 : 0) * (1 - mLegs) + (b.kneeling ? 1 : 0) * mLegs;
      const footLow = Math.max(lFoot[1], rFoot[1]);
      const floorSeatLow = Math.max(hip[1] + 5.2 * scale, footLow);
      const ledgeSeatLow = hip[1] + 5.0 * scale;
      const kneelLow = Math.max(lKnee[1], rKnee[1], footLow);
      let lowestY = footLow;
      if (isBust) {
        lowestY = hip[1] + 4 * scale;
      } else {
        if (ledgeBlend > 0) lowestY += (ledgeSeatLow - lowestY) * ledgeBlend;
        else if (seatBlend > 0) lowestY += (floorSeatLow - lowestY) * seatBlend;
        if (kneelBlend > 0) lowestY = Math.max(lowestY, footLow + (kneelLow - footLow) * kneelBlend);
      }
      const dy = y - lowestY;

      hip[1] += dy; sh[1] += dy; chest[1] += dy;
      lKnee[1] += dy; lFoot[1] += dy;
      rKnee[1] += dy; rFoot[1] += dy;

      // Optional gaze tracking toward target [tx, ty] or { x, y }
      if (lookAt) {
        const tx = Array.isArray(lookAt) ? lookAt[0] : lookAt.x;
        const ty = Array.isArray(lookAt) ? lookAt[1] : lookAt.y;
        if (Number.isFinite(tx) && Number.isFinite(ty)) {
          const dx = (tx - sh[0]) * f;
          const dyt = ty - (sh[1] - neckLen - headR);
          const targetPitch = Math.atan2(dyt, Math.max(24, Math.abs(dx)));
          headPitch = Math.max(-0.48, Math.min(0.55, targetPitch));
        }
      }

      // Expressive head carriage: chin-tuck sinks slightly into shoulders on grief/sadness; lifts tall on joy/passion
      const clampedHead = Math.max(-0.55, Math.min(0.65, headPitch));
      const tuckY = clampedHead > 0 ? clampedHead * 3.8 * scale : clampedHead * 2.0 * scale;
      const neck = [
        sh[0] + Math.sin(lean + clampedHead * 0.25) * neckLen * f,
        sh[1] - Math.cos(lean + clampedHead * 0.25) * neckLen + tuckY * 0.45,
      ];
      const head = [
        neck[0] + Math.sin(lean + clampedHead * 0.72) * headR * f,
        neck[1] - Math.cos(lean + clampedHead * 0.72) * headR + tuckY * 0.55,
      ];

      // Emotion arm openness bias + staggered elbow-to-wrist follow-through!
      const armBiasU = eDelta('armBias', mUpperArm);
      const armBiasF = eDelta('armBias', mForeArm);
      const lUa = bl('lUa', mUpperArm) - armBiasU * 0.45;
      const lFa = bl('lFa', mForeArm) - armBiasF * 0.25;
      const rUa = bl('rUa', mUpperArm) + armBiasU * 0.55;
      const rFa = bl('rFa', mForeArm) + armBiasF * 0.35;

      const lElbow = seg(sh, lUa, uArmLen);
      const lHand = seg(lElbow, lFa, fArmLen);
      const rElbow = seg(sh, rUa, uArmLen);
      const rHand = seg(rElbow, rFa, fArmLen);
      const _mkPt = (p) => Object.assign(p, { x: p[0], y: p[1] });
      const _anchors = {
        head: _mkPt(head), neck: _mkPt(neck), shoulder: _mkPt(sh), chest: _mkPt(chest), hip: _mkPt(hip),
        leftHand: _mkPt(lHand), rightHand: _mkPt(rHand),
        leftFoot: _mkPt(lFoot), rightFoot: _mkPt(rFoot), feet: _mkPt([x, y]),
      };
      if (measureOnly) return _anchors;

      const activeLight = (light !== undefined) ? light : _sceneLight;
      if (shadow && !isBust) {
        const contactMidX = ledgeBlend > 0.5 ? hip[0] : (seatBlend > 0.5 ? (hip[0] + (lFoot[0] + rFoot[0]) * 0.5) * 0.5 : (lFoot[0] + rFoot[0]) * 0.5);
        if (ledgeBlend > 0.5) {
          // Subtle contact shadow directly beneath hips on the bench/ledge (never floating below dangling feet!)
          castShadow(contactMidX, y + 1.5 * scale, 18 * scale, 3.2 * scale, 0.01, 0.24 * alpha, { light: null });
        } else if (activeLight && Number.isFinite(activeLight.x) && Number.isFinite(activeLight.y)) {
          // Unified single-pass pose-projected ground shadow (composited in reusable offscreen buffer -> ZERO dark joint overlap seams!)
          const footMidX = contactMidX;
          const ldx = footMidX - activeLight.x;
          const ldy = Math.max(95, y - activeLight.y);
          const skewX = clamp(ldx / ldy, -2.2, 2.2);
          const shAlpha = (activeLight.shadowAlpha !== undefined ? activeLight.shadowAlpha : 0.30) * alpha;
          const perspY = 0.17 + (activeLight.softness !== undefined ? activeLight.softness : 0.65) * 0.06;
          const proj = (p) => {
            const hAbove = Math.max(0, y - p[1]);
            return [p[0] + hAbove * skewX, y + hAbove * perspY];
          };
          const sHip = proj(hip);
          const sSh = proj(sh);
          const sNeck = proj(neck);
          const sHead = proj(head);
          const sLFoot = proj(lFoot), sRFoot = proj(rFoot);
          const sLKnee = proj(lKnee), sRKnee = proj(rKnee);
          const sLElbow = proj(lElbow), sRElbow = proj(rElbow);
          const sLHand = proj(lHand), sRHand = proj(rHand);
          const stLower = String(style || 'woodblock').toLowerCase();
          const cW = (stLower === 'bauhaus' ? 13.5 : 15) * scale;
          const sW = (stLower === 'bauhaus' ? 9.5 : 8.5) * scale;
          const sShL = proj([sh[0] - spNx * sW, sh[1] - spNy * sW]);
          const sShR = proj([sh[0] + spNx * sW, sh[1] + spNy * sW]);
          const sHipL = proj([hip[0] - spNx * cW, hip[1]]);
          const sHipR = proj([hip[0] + spNx * cW, hip[1]]);

          const allPts = [sLFoot, sRFoot, sLKnee, sRKnee, sHip, sSh, sHead, sLHand, sRHand, sShL, sShR, sHipL, sHipR];
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          for (const pt of allPts) {
            if (pt[0] < minX) minX = pt[0];
            if (pt[0] > maxX) maxX = pt[0];
            if (pt[1] < minY) minY = pt[1];
            if (pt[1] > maxY) maxY = pt[1];
          }
          const pad = Math.ceil(headR * 2.2 + 12 * scale);
          const bx = Math.floor(minX - pad);
          const by = Math.floor(minY - pad * 0.5);
          const bw = Math.min(1400, Math.max(32, Math.ceil(maxX - minX + pad * 2)));
          const bh = Math.min(500, Math.max(32, Math.ceil(maxY - minY + pad * 1.5)));

          const renderUnifiedShadow = () => {
            let shBuf = window.__atelierShadowCanvas;
            if (!shBuf) {
              shBuf = document.createElement('canvas');
              window.__atelierShadowCanvas = shBuf;
            }
            if (shBuf.width < bw || shBuf.height < bh) {
              shBuf.width = Math.max(shBuf.width, bw);
              shBuf.height = Math.max(shBuf.height, bh);
            }
            const sctx = shBuf.getContext('2d');
            sctx.save();
            sctx.clearRect(0, 0, bw, bh);
            sctx.translate(-bx, -by);
            sctx.fillStyle = dDeep;
            sctx.strokeStyle = dDeep;
            sctx.lineCap = 'round';
            sctx.lineJoin = 'round';

            const drawShLimb = (p0, p1, p2, w) => {
              sctx.lineWidth = w;
              sctx.beginPath();
              sctx.moveTo(p0[0], p0[1]); sctx.lineTo(p1[0], p1[1]); sctx.lineTo(p2[0], p2[1]);
              sctx.stroke();
            };
            drawShLimb(sHip, sLKnee, sLFoot, 5.8 * scale);
            drawShLimb(sHip, sRKnee, sRFoot, 5.8 * scale);
            if (stLower === 'ink') {
              sctx.lineWidth = 6.5 * scale;
              sctx.beginPath(); sctx.moveTo(sHip[0], sHip[1]); sctx.lineTo(sSh[0], sSh[1]); sctx.stroke();
            } else {
              sctx.beginPath();
              sctx.moveTo(sShL[0], sShL[1]); sctx.lineTo(sShR[0], sShR[1]);
              sctx.lineTo(sHipR[0], sHipR[1]); sctx.lineTo(sHipL[0], sHipL[1]);
              sctx.closePath();
              sctx.fill();
            }
            drawShLimb(sSh, sLElbow, sLHand, 4.4 * scale);
            drawShLimb(sSh, sRElbow, sRHand, 4.4 * scale);
            sctx.lineWidth = 6.0 * scale;
            sctx.beginPath(); sctx.moveTo(sSh[0], sSh[1]); sctx.lineTo(sNeck[0], sNeck[1]); sctx.lineTo(sHead[0], sHead[1]); sctx.stroke();
            sctx.beginPath();
            sctx.ellipse(sHead[0], sHead[1], headR * (0.92 + Math.abs(skewX) * 0.22), Math.max(3, headR * perspY * 1.45), 0, 0, Math.PI * 2);
            sctx.fill();

            sctx.globalCompositeOperation = 'destination-in';
            const maskG = sctx.createLinearGradient(footMidX, y, sHead[0] + skewX * 14 * scale, sHead[1] + 10 * scale);
            maskG.addColorStop(0, 'rgba(0,0,0,1)');
            maskG.addColorStop(0.55, 'rgba(0,0,0,0.58)');
            maskG.addColorStop(1, 'rgba(0,0,0,0.12)');
            sctx.fillStyle = maskG;
            sctx.fillRect(bx, by, bw, bh);
            sctx.restore();

            ctx.save();
            ctx.globalAlpha = shAlpha;
            ctx.drawImage(shBuf, 0, 0, bw, bh, bx, by, bw, bh);
            ctx.restore();
            castShadow(footMidX, y + 1.5 * scale, (16 + kneelBlend * 4) * scale, 3.2 * scale, 0.01, shAlpha * 0.72, { light: null });
          };
          renderUnifiedShadow();
          _floorShadows.push({ xf: ctx.getTransform ? ctx.getTransform() : null, draw: renderUnifiedShadow });
        } else {
          const footMidX = contactMidX;
          castShadow(footMidX + (seatBlend > 0.5 ? 2 : 8) * scale * f, y + 2 * scale, (22 + kneelBlend * 6 + seatBlend * 10) * scale, 4.5 * scale, 0.02, 0.2 * alpha, { light: null });
        }
      }

      ctx.save();
      if (isBust) {
        ctx.beginPath();
        ctx.rect(0, 0, W, y);
        ctx.clip();
      }
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const drawLimb = (p0, p1, p2, w, col, aMul = 1) => {
        ctx.save();
        ctx.globalAlpha = alpha * aMul;
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
        ctx.restore();
      };

      const st = String(style || 'woodblock').toLowerCase();
      if (st === 'ink') {
        // Minimalist sketchbook/stick-figure style with expressive curved spine
        drawLimb(hip, lKnee, lFoot, 4.2 * scale, color, 0.72);
        drawLimb(sh, lElbow, lHand, 3.6 * scale, color, 0.72);
        ctx.strokeStyle = color;
        ctx.lineWidth = 5.2 * scale;
        ctx.beginPath();
        ctx.moveTo(hip[0], hip[1]);
        ctx.quadraticCurveTo(chest[0], chest[1], sh[0], sh[1]);
        ctx.stroke();
        drawLimb(hip, rKnee, rFoot, 4.5 * scale, color, 1);
        drawLimb(sh, rElbow, rHand, 3.8 * scale, color, 1);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(head[0], head[1], headR * 0.94, 0, Math.PI * 2);
        ctx.fill();
        if (accent) {
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.arc(sh[0] + 2 * scale * f, sh[1] + 5 * scale, 3.2 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        if (activeLight && Number.isFinite(activeLight.x) && Number.isFinite(activeLight.y) && (activeLight.intensity || 0) > 0.02) {
          const rimCol = activeLight.color || dGold;
          const rimInt = clamp(activeLight.intensity !== undefined ? activeLight.intensity : 0.78, 0, 1.3);
          const lAng = Math.atan2(activeLight.y - head[1], activeLight.x - head[0]);
          ctx.save();
          ctx.strokeStyle = rimCol;
          ctx.lineCap = 'round';
          ctx.globalAlpha = clamp(alpha * rimInt * 0.9, 0, 1);
          ctx.lineWidth = 2.0 * scale;
          ctx.beginPath();
          ctx.arc(head[0], head[1], Math.max(1, headR * 0.94 - 0.8 * scale), lAng - 0.9, lAng + 0.9);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // 'woodblock' (default) or 'bauhaus': sculpted print silhouette + spine-curved coat/tunic mass
        const coatW = (st === 'bauhaus' ? 13.5 : 15) * scale;
        const shW = (st === 'bauhaus' ? 9.5 : 8.5) * scale;
        const midW = (coatW + shW) * 0.5;
        // Back leg & back arm (slightly softer depth separation)
        drawLimb(hip, lKnee, lFoot, 6.2 * scale, color, 0.76);
        drawLimb(sh, lElbow, lHand, 5.0 * scale, color, 0.78);

        // Sculpted coat / torso curving organically with spineCurve (slump/hunch vs proud open chest)
        const nx = spNx;
        const ny = spNy;
        const hemY = hip[1] + (10 - 6 * seatBlend - 4 * kneelBlend) * scale;
        const hasLight = Boolean(activeLight && Number.isFinite(activeLight.x) && Number.isFinite(activeLight.y) && (activeLight.intensity || 0) > 0.02);
        const rimCol = hasLight ? (activeLight.color || dGold) : dGold;
        const rimInt = hasLight ? clamp(activeLight.intensity !== undefined ? activeLight.intensity : 0.78, 0, 1.3) : 0;
        const litSide = hasLight && ((activeLight.x - chest[0]) * nx + (activeLight.y - chest[1]) * ny >= 0) ? 1 : -1;

        ctx.beginPath();
        ctx.moveTo(sh[0] - nx * shW, sh[1] - ny * shW);
        ctx.lineTo(sh[0] + nx * shW, sh[1] + ny * shW);
        ctx.quadraticCurveTo(chest[0] + nx * midW, chest[1] + ny * midW, hip[0] + nx * coatW, hemY);
        ctx.lineTo(hip[0] - nx * coatW, hemY);
        ctx.quadraticCurveTo(chest[0] - nx * midW, chest[1] - ny * midW, sh[0] - nx * shW, sh[1] - ny * shW);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        if (hasLight) {
          // True 2-tone chiaroscuro across coat: lit key-light on facing side + deep core shadow terminator on away side (works on BOTH dark & bright ivory actors!)
          const kGrad = ctx.createLinearGradient(
            chest[0] + litSide * nx * coatW * 1.15, chest[1] + litSide * ny * coatW * 1.15,
            chest[0] - litSide * nx * coatW * 1.05, chest[1] - litSide * ny * coatW * 1.05
          );
          kGrad.addColorStop(0, hexToRgba(rimCol, clamp(rimInt * 0.56, 0, 0.78)));
          kGrad.addColorStop(0.42, 'rgba(0,0,0,0)');
          kGrad.addColorStop(1, hexToRgba(dDeep, clamp(rimInt * 0.62, 0, 0.76)));
          ctx.fillStyle = kGrad;
          ctx.fill();
        }

        // Subtle Risograph accent scarf / collar mark
        if (accent) {
          ctx.fillStyle = accent;
          ctx.beginPath();
          ctx.ellipse(sh[0] + 1.5 * scale * f, sh[1] + 4 * scale, 6.5 * scale, 3.6 * scale, lean * f, 0, Math.PI * 2);
          ctx.fill();
        }

        // Front leg & front arm
        drawLimb(hip, rKnee, rFoot, 6.8 * scale, color, 1);
        drawLimb(sh, rElbow, rHand, 5.4 * scale, color, 1);

        // Sculpted head silhouette (+ true 2-tone chiaroscuro lit hemisphere + shadow-side core terminator!)
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(head[0], head[1], headR, 0, Math.PI * 2);
        ctx.fill();

        if (hasLight) {
          const lAng = Math.atan2(activeLight.y - head[1], activeLight.x - head[0]);
          ctx.save();
          // 2-tone directional light-to-shadow sphere shading (makes bright ivory AND dark charcoal heads equally volumetric!)
          const lxH = head[0] + Math.cos(lAng) * headR * 0.95;
          const lyH = head[1] + Math.sin(lAng) * headR * 0.95;
          const sxH = head[0] - Math.cos(lAng) * headR * 0.95;
          const syH = head[1] - Math.sin(lAng) * headR * 0.95;
          const hGrad = ctx.createLinearGradient(lxH, lyH, sxH, syH);
          hGrad.addColorStop(0, hexToRgba(rimCol, clamp(rimInt * 0.68, 0, 0.85)));
          hGrad.addColorStop(0.44, 'rgba(0,0,0,0)');
          hGrad.addColorStop(1, hexToRgba(dDeep, clamp(rimInt * 0.68, 0, 0.82)));
          ctx.fillStyle = hGrad;
          ctx.beginPath();
          ctx.arc(head[0], head[1], headR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = rimCol;
          ctx.lineCap = 'round';
          // Head rim-light crescent facing the light source
          ctx.globalAlpha = clamp(alpha * rimInt * 0.96, 0, 1);
          ctx.lineWidth = 2.8 * scale;
          ctx.beginPath();
          ctx.arc(head[0], head[1], Math.max(1, headR - 1.0 * scale), lAng - 0.98, lAng + 0.98);
          ctx.stroke();

          // Lit torso coat contour highlight
          ctx.globalAlpha = clamp(alpha * rimInt * 0.88, 0, 1);
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          ctx.moveTo(sh[0] + litSide * nx * (shW - 0.8 * scale), sh[1] + litSide * ny * (shW - 0.8 * scale));
          ctx.quadraticCurveTo(
            chest[0] + litSide * nx * (midW - 0.8 * scale),
            chest[1] + litSide * ny * (midW - 0.8 * scale),
            hip[0] + litSide * nx * (coatW - 0.8 * scale),
            hemY - 1.5 * scale
          );
          ctx.stroke();

          // Lit outer arm glint
          const litArm = (activeLight.x >= sh[0]) === (f >= 0) ? [sh, rElbow, rHand] : [sh, lElbow, lHand];
          ctx.globalAlpha = clamp(alpha * rimInt * 0.65, 0, 1);
          ctx.lineWidth = 1.8 * scale;
          ctx.beginPath();
          ctx.moveTo(litArm[0][0] + Math.cos(lAng) * 1.4 * scale, litArm[0][1] + Math.sin(lAng) * 1.4 * scale);
          ctx.lineTo(litArm[1][0] + Math.cos(lAng) * 1.4 * scale, litArm[1][1] + Math.sin(lAng) * 1.4 * scale);
          ctx.lineTo(litArm[2][0] + Math.cos(lAng) * 1.2 * scale, litArm[2][1] + Math.sin(lAng) * 1.2 * scale);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();

      return _anchors;
    }

    // 16. Printmaker Micro-Emotes ('spark' | 'tension' | 'question' | 'exhale' | 'warmth' | 'chill' | 'weight') — crisp graphic marks, zero cartoon emojis
    function emote(x, y, type = 'spark', { progress = 1, color = dPrimary, scale = 1.0, alpha = 0.9 } = {}) {
      const p = Math.max(0, Math.min(1, progress));
      if (p <= 0.01) return;
      const tType = String(type || 'spark').toLowerCase();
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * p;

      if (tType === 'tension') {
        ctx.lineWidth = 2.4;
        for (let i = -1; i <= 1; i++) {
          const ang = -Math.PI * 0.5 + i * 0.52;
          const r0 = 10 + (1 - p) * 6;
          const r1 = r0 + 13 * p;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
          ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
          ctx.stroke();
        }
      } else if (tType === 'question') {
        ctx.font = '600 28px Georgia, Baskerville, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, (1 - p) * 8);
      } else if (tType === 'exhale') {
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 3; i++) {
          const ox = 8 + i * 11 * p;
          const oy = -4 + i * 7;
          ctx.globalAlpha = alpha * p * (1 - i * 0.24);
          ctx.beginPath();
          ctx.arc(ox, oy, 10 + i * 4, -0.55, 0.55);
          ctx.stroke();
        }
      } else if (tType === 'warmth') {
        // Soft nested upward warmth/affection arcs (non-cartoon print cue for love/tenderness)
        ctx.lineWidth = 2.0;
        for (let i = 0; i < 3; i++) {
          const r = (9 + i * 8) * (0.65 + 0.35 * p);
          ctx.globalAlpha = alpha * p * (1 - i * 0.26);
          ctx.beginPath();
          ctx.arc(0, 6 - i * 3 * p, r, -Math.PI * 0.82, -Math.PI * 0.18);
          ctx.stroke();
        }
      } else if (tType === 'chill') {
        // Crisp staggered vertical frost/distance ticks (non-facial cue for coldness/alienation)
        ctx.lineWidth = 1.9;
        for (let i = -1; i <= 1; i++) {
          const ox = i * 9;
          const len = (10 + (i === 0 ? 7 : 0)) * p;
          ctx.globalAlpha = alpha * p * (i === 0 ? 0.95 : 0.68);
          ctx.beginPath();
          ctx.moveTo(ox, -len * 0.5);
          ctx.lineTo(ox, len * 0.5);
          ctx.stroke();
        }
      } else if (tType === 'weight') {
        // Heavy downward-pressing engraving strokes (non-facial cue for sadness/grief/burden)
        ctx.lineWidth = 2.1;
        for (let i = -1; i <= 1; i++) {
          const ox = i * 10;
          const y0 = -16 + (1 - p) * -6;
          const y1 = y0 + (12 + (i === 0 ? 5 : 0)) * p;
          ctx.globalAlpha = alpha * p * (i === 0 ? 0.92 : 0.65);
          ctx.beginPath();
          ctx.moveTo(ox, y0);
          ctx.lineTo(ox, y1);
          ctx.stroke();
        }
      } else {
        // 'spark': 5 clean radial print realization ticks
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 5; i++) {
          const ang = -Math.PI * 0.88 + (i / 4) * Math.PI * 0.76;
          const r0 = 11;
          const r1 = 11 + (i % 2 === 0 ? 15 : 10) * p;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
          ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 17. Engraved Curved Signal / Causality Arc (coding, science, history, finance — replaces PowerPoint arrows!)
    function signalArc(x1, y1, x2, y2, {
      curve = -0.22, progress = 1, pulse = true, color = dCool, pulseColor = dPrimary,
      width = 2.0, dashed = false, alpha = 0.82,
    } = {}) {
      const p = Math.max(0, Math.min(1, progress));
      if (p <= 0.005) return;
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const cx = mx - dy * curve;
      const cy = my + dx * curve;

      const evalQ = (u) => {
        const inv = 1 - u;
        return [
          inv * inv * x1 + 2 * inv * u * cx + u * u * x2,
          inv * inv * y1 + 2 * inv * u * cy + u * u * y2,
        ];
      };

      const steps = 36;
      const maxK = Math.max(1, Math.round(steps * p));
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha;
      if (dashed) ctx.setLineDash([7, 7]);
      ctx.beginPath();
      const [sx, sy] = evalQ(0);
      ctx.moveTo(sx, sy);
      for (let k = 1; k <= maxK; k++) {
        const [px, py] = evalQ((k / steps) * p);
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Clean architectural start & end registration nodes
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x1, y1, 3.6, 0, Math.PI * 2);
      ctx.fill();
      if (p > 0.92) {
        ctx.beginPath();
        ctx.arc(x2, y2, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smooth traveling signal pulse dot along the drawn arc
      if (pulse && p > 0.12) {
        const pu = ((sceneT * 0.55) % 1) * p;
        const [px, py] = evalQ(pu);
        ctx.fillStyle = pulseColor;
        ctx.globalAlpha = Math.min(1, alpha + 0.15);
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 18. Manga / Cinema Split-Panel Polyptychs (respects safeBox + safeHorizonY so captions stay untouched!)
    // layout: 'split-v' | 'split-h' | 'triptych' | 'manga-3' | 'inset' | [{ x, y, w, h, reveal?, slide? }]
    function panels(layoutOrDefs = 'manga-3', drawFns = [], {
      gap = 16, border = 2.6, borderColor = dInk, bg = null,
      reveals = null, slide = 'up', placeholder = false,
      bounds = { left: safeBox.left, right: safeBox.right, top: safeBox.top, bottom: Math.min(safeBox.bottom, safeHorizonY + 34) },
    } = {}) {
      // Accept both { left, right, top, bottom } and { x, y, w, h } bounds objects seamlessly!
      const bLeft = Number.isFinite(bounds?.left) ? bounds.left : (Number.isFinite(bounds?.x) ? bounds.x : safeBox.left);
      const bTop = Number.isFinite(bounds?.top) ? bounds.top : (Number.isFinite(bounds?.y) ? bounds.y : safeBox.top);
      const bRight = Number.isFinite(bounds?.right)
        ? bounds.right
        : (Number.isFinite(bounds?.w) ? bLeft + bounds.w : safeBox.right);
      const bBottom = Number.isFinite(bounds?.bottom)
        ? bounds.bottom
        : (Number.isFinite(bounds?.h) ? bTop + bounds.h : Math.min(safeBox.bottom, safeHorizonY + 34));
      const bw = Math.max(40, bRight - bLeft);
      const bh = Math.max(40, bBottom - bTop);
      const presets = {
        'split-v': [
          { x: 0, y: 0, w: 0.5, h: 1 },
          { x: 0.5, y: 0, w: 0.5, h: 1 },
        ],
        'split-h': [
          { x: 0, y: 0, w: 1, h: 0.5 },
          { x: 0, y: 0.5, w: 1, h: 0.5 },
        ],
        triptych: [
          { x: 0, y: 0, w: 1 / 3, h: 1 },
          { x: 1 / 3, y: 0, w: 1 / 3, h: 1 },
          { x: 2 / 3, y: 0, w: 1 / 3, h: 1 },
        ],
        'manga-3': [
          { x: 0, y: 0, w: 0.58, h: 1 },
          { x: 0.58, y: 0, w: 0.42, h: 0.5 },
          { x: 0.58, y: 0.5, w: 0.42, h: 0.5 },
        ],
        inset: [
          { x: 0, y: 0, w: 1, h: 1 },
          { x: 0.62, y: 0.06, w: 0.34, h: 0.44 },
        ],
      };
      const defs = Array.isArray(layoutOrDefs) ? layoutOrDefs : (presets[layoutOrDefs] || presets['manga-3']);
      const hg = gap * 0.5;

      for (let i = 0; i < defs.length; i++) {
        const d = defs[i];
        const rawRev = d.reveal !== undefined ? d.reveal : (Array.isArray(reveals) && reveals[i] !== undefined ? reveals[i] : 1);
        const rev = Math.max(0, Math.min(1, rawRev));
        const isInsetOverlay = layoutOrDefs === 'inset' && i > 0;
        const isPixelRect = Array.isArray(layoutOrDefs) && (d.w > 1.01 || d.h > 1.01 || d.x > 1.01 || d.y > 1.01);
        const px = isPixelRect ? d.x : (bLeft + d.x * bw + (isInsetOverlay ? 0 : hg));
        const py = isPixelRect ? d.y : (bTop + d.y * bh + (isInsetOverlay ? 0 : hg));
        const pw = Math.max(4, isPixelRect ? d.w : (d.w * bw - (isInsetOverlay ? 0 : gap)));
        const ph = Math.max(4, isPixelRect ? d.h : (d.h * bh - (isInsetOverlay ? 0 : gap)));

        if (rev <= 0.005) {
          if (placeholder && !isInsetOverlay) {
            ctx.save();
            const phColor = typeof placeholder === 'string' ? placeholder : borderColor;
            ctx.fillStyle = hexToRgba(phColor, 0.045);
            ctx.fillRect(px, py, pw, ph);
            ctx.setLineDash([7, 7]);
            ctx.strokeStyle = hexToRgba(phColor, 0.24);
            ctx.lineWidth = Math.max(1.4, border * 0.65);
            ctx.strokeRect(px, py, pw, ph);
            ctx.restore();
          }
          continue;
        }

        const slMode = d.slide || slide;
        const shift = (1 - rev) * 26;
        const ox = slMode === 'left' ? shift : (slMode === 'right' ? -shift : 0);
        const oy = slMode === 'up' ? shift : (slMode === 'down' ? -shift : 0);

        ctx.save();
        ctx.globalAlpha = Math.min(1, rev * 1.15);
        ctx.translate(ox, oy);
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();

        const panelBg = d.bg || bg || (isInsetOverlay ? dPaper : null);
        if (panelBg) {
          ctx.fillStyle = panelBg;
          ctx.fillRect(px, py, pw, ph);
        }
        if (typeof drawFns[i] === 'function') {
          drawFns[i]({ x: px, y: py, w: pw, h: ph, cx: px + pw * 0.5, cy: py + ph * 0.5, progress: rev });
        }
        ctx.restore();

        if (border > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, rev * 1.15);
          ctx.translate(ox, oy);
          ctx.strokeStyle = d.borderColor || borderColor;
          ctx.lineWidth = border;
          ctx.strokeRect(px, py, pw, ph);
          ctx.restore();
        }
      }
    }

    // 19. Manga / Anime Shūchūsen Radial Focus Lines (leaves innerR clean to protect Ma!)
    function focusLines(cx = W * 0.5, cy = H * 0.45, {
      count = 44, innerR = unit * 0.34, color = dInk, alpha = 0.26, width = 2.2, progress = 1, boil = true, boilFps = 6,
    } = {}) {
      const p = Math.max(0, Math.min(1, progress));
      if (p <= 0.01) return;
      const bf = boil ? boilFrame(boilFps) : 0;
      const rFn = mulberry32(((Math.round(cx * 13 + cy * 19 + count * 31) | 0) ^ (bf * 2654435761)) >>> 0);
      const outerR = Math.hypot(W, H) * 0.92;
      ctx.save();
      ctx.fillStyle = color;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (rFn() - 0.5) * 0.06;
        const rIn = innerR * (0.86 + rFn() * 0.34) + (1 - p) * (outerR * 0.45);
        const halfSpread = ((0.35 + rFn() * 0.85) * width) / Math.max(80, outerR);
        const ca = Math.cos(ang), sa = Math.sin(ang);
        ctx.globalAlpha = alpha * p * (0.45 + rFn() * 0.55);
        ctx.beginPath();
        ctx.moveTo(cx + ca * rIn, cy + sa * rIn);
        ctx.lineTo(cx + Math.cos(ang - halfSpread) * outerR, cy + Math.sin(ang - halfSpread) * outerR);
        ctx.lineTo(cx + Math.cos(ang + halfSpread) * outerR, cy + Math.sin(ang + halfSpread) * outerR);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 20. Authentic 2–3 Frame Anime / Woodblock Impact Punctuation (use sparingly: <=2 scenes/video!)
    function impactFlash(peakT = 0.5, { dur = 0.09, mode = 'invert', alpha = 0.88 } = {}) {
      const dist = Math.abs(sceneT - peakT);
      const half = Math.max(0.02, dur * 0.5);
      if (dist > half) return false;
      const k = 1 - dist / half;
      ctx.save();
      if (mode === 'invert') {
        ctx.globalCompositeOperation = 'difference';
        ctx.fillStyle = dPaper;
        ctx.globalAlpha = alpha * k;
      } else if (mode === 'ink') {
        ctx.fillStyle = dInk;
        ctx.globalAlpha = alpha * k;
      } else {
        ctx.fillStyle = dPaper;
        ctx.globalAlpha = alpha * k;
      }
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      return true;
    }

    // 20b. Living Woodblock Nature & Environment ('grass' | 'reeds' | 'canopy' | 'cloud-shadows')
    function foliage(mode = 'grass', {
      x0 = 0, x1 = W, y = safeHorizonY, count = 78, height = 36, wind = 1.0,
      color = dInk, litColor = null, alpha = 0.82, seed = 31, groundFn = null, side = 'top-left', bounds = null,
    } = {}) {
      const m = String(mode || 'grass').toLowerCase();
      // Local deterministic PRNG so foliage never disturbs the shared scene rand() stream
      let s = (seed >>> 0) || 31;
      const nextR = () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let z = Math.imul(s ^ (s >>> 15), 1 | s);
        z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
        return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
      };
      const effLit = litColor || (_sceneLight ? _sceneLight.color : null);

      ctx.save();
      if (m === 'cloud-shadows') {
        const b = bounds || { x: 0, y: artBox.top, w: W, h: safeHorizonY - artBox.top };
        const n = Math.max(2, Math.min(8, Math.round(count / 20) || 3));
        for (let i = 0; i < n; i++) {
          const bw = b.w * (0.28 + nextR() * 0.26);
          const bh = b.h * (0.24 + nextR() * 0.34);
          const span = b.w + bw * 2;
          const cx0 = b.x + (((nextR() * span + sceneT * 28 * wind) % span) + span) % span - bw;
          const cy0 = b.y + b.h * (0.18 + nextR() * 0.65);
          const g = ctx.createRadialGradient(cx0, cy0, bw * 0.08, cx0, cy0, bw * 0.52);
          g.addColorStop(0, hexToRgba(color || dDeep, alpha * 0.35));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(cx0, cy0, bw * 0.52, bh * 0.45, -0.12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (m === 'canopy') {
        // Lush overhanging woodblock bough & densely overlapping leaf clusters framing top-left or top-right corner
        const isRight = String(side).includes('right');
        const anchorX = isRight ? W + 24 : -24;
        const dir = isRight ? -1 : 1;
        const clusters = Math.max(14, Math.min(28, Math.round(count) || 18));
        const sway = Math.sin(sceneT * 1.15 * wind) * 9;
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.globalAlpha = alpha;
        // Two tapering organic branches extending from upper corner
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(anchorX, -12);
        ctx.quadraticCurveTo(anchorX + dir * W * 0.14, 72 + sway * 0.4, anchorX + dir * W * 0.28, 128 + sway);
        ctx.stroke();
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(anchorX + dir * W * 0.08, 32);
        ctx.quadraticCurveTo(anchorX + dir * W * 0.16, 118 + sway * 0.6, anchorX + dir * W * 0.21, 178 + sway * 1.1);
        ctx.stroke();
        // Densely overlapping scalloped leaf mass anchored solidly to the corner & boughs
        const puffs = [];
        for (let i = 0; i < clusters; i++) {
          const u = i / Math.max(1, clusters - 1);
          const bx = anchorX + dir * (18 + u * W * 0.29) + (nextR() - 0.5) * 42 + sway * u;
          const by = -8 + u * 135 + (nextR() - 0.5) * 58 + Math.sin(sceneT * 1.55 * wind + i * 0.7) * 5;
          const rx = (52 + nextR() * 48) * (1.12 - u * 0.42);
          const ry = (34 + nextR() * 32) * (1.12 - u * 0.42);
          const rot = dir * (0.18 + (nextR() - 0.5) * 0.45);
          puffs.push({ bx, by, rx, ry, rot });
          ctx.beginPath();
          ctx.ellipse(bx, by, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle directional rim-light kissing the lower sunlit edge of the outer foliage canopy
        if (effLit) {
          ctx.save();
          ctx.strokeStyle = effLit;
          ctx.globalAlpha = alpha * 0.42;
          ctx.lineWidth = 2.0;
          for (let i = 0; i < puffs.length; i += 3) {
            const pf = puffs[i];
            ctx.beginPath();
            ctx.arc(pf.bx, pf.by, pf.rx * 0.82, Math.PI * 0.22, Math.PI * 0.78);
            ctx.stroke();
          }
          ctx.restore();
        }
      } else {
        // 'grass' or 'reeds': tapered woodblock blade silhouettes grouped into organic clumped tufts over a soft meadow contour
        const isReeds = m === 'reeds';
        const span = Math.max(10, x1 - x0);
        const hBase = isReeds ? Math.max(height, 84) : height;

        // 1. Subtle undulating meadow root contour grounding the grass bed (breaks the rigid ruler horizon!)
        if (!isReeds) {
          const steps = Math.max(18, Math.round(span / 45));
          ctx.fillStyle = color;
          ctx.globalAlpha = alpha * 0.72;
          ctx.beginPath();
          const yStart = typeof groundFn === 'function' ? groundFn(x0) : y;
          ctx.moveTo(x0, yStart + 3);
          for (let s = 0; s <= steps; s++) {
            const gx = x0 + (s / steps) * span;
            const gy = typeof groundFn === 'function' ? groundFn(gx) : y;
            const mound = (0.14 + 0.14 * Math.sin(gx * 0.017 + seed) + 0.08 * Math.cos(gx * 0.043 + seed * 1.7)) * hBase;
            ctx.lineTo(gx, gy - mound);
          }
          const yEnd = typeof groundFn === 'function' ? groundFn(x1) : y;
          ctx.lineTo(x1, yEnd + 3);
          ctx.closePath();
          ctx.fill();
        }

        // 2. Organic clumped tufts of tapered curved blades with cohesive traveling wind waves (ZERO conditional PRNG reads -> zero teleporting!)
        const tuftCount = Math.max(8, Math.round(count / (isReeds ? 2.6 : 4.2)));
        const wDir = wind === 0 ? 1 : Math.sign(wind);
        const wMag = Math.min(2.2, Math.abs(wind));
        const wSpeed = 0.95 + wMag * 0.45;

        for (let tIdx = 0; tIdx < tuftCount; tIdx++) {
          const tx = x0 + ((tIdx + 0.15 + nextR() * 0.7) / tuftCount) * span;
          const ty = typeof groundFn === 'function' ? groundFn(tx) : y;
          const bladesInTuft = isReeds ? (2 + Math.floor(nextR() * 3)) : (4 + Math.floor(nextR() * 4));
          const tuftScale = 0.68 + nextR() * 0.66;
          // Long-wavelength cohesive rolling breeze (always leans WITH prevailing wind, smoothly swelling & relaxing)
          const wave = 0.5 + 0.5 * Math.sin(tx * 0.0045 - sceneT * wSpeed * wDir + seed);
          const flutter = 0.5 + 0.5 * Math.sin(tx * 0.011 - sceneT * (wSpeed * 1.45) * wDir + seed * 1.3);
          const windPush = wDir * wMag * (0.18 + 0.34 * wave + 0.09 * flutter);

          for (let b = 0; b < bladesInTuft; b++) {
            const rPos = nextR();
            const rH = nextR();
            const rTilt = nextR();
            const rW = nextR();
            const rLit = nextR();

            const frac = bladesInTuft > 1 ? (b / (bladesInTuft - 1) - 0.5) * 2 : 0; // -1..+1 fan spread
            const bx = tx + frac * (isReeds ? 8 : 11) + (rPos - 0.5) * 5;
            const by = ty + 2;
            const bh = hBase * tuftScale * (0.58 + (1 - Math.abs(frac) * 0.35) * 0.48 + rH * 0.28);
            const fanTilt = frac * (isReeds ? 0.16 : 0.36);
            const bladePhase = 0.88 + 0.24 * Math.sin(bx * 0.015 - sceneT * wSpeed * 1.2 * wDir + b * 0.45);
            const lean = clamp(fanTilt + windPush * bladePhase + (rTilt - 0.5) * 0.14, -1.05, 1.05) * bh;
            const tipX = bx + lean;
            const tipY = by - Math.sqrt(Math.max(16, bh * bh - lean * lean * 0.46));
            const baseHalfW = isReeds ? (2.0 + rW * 1.1) : (2.4 + rW * 2.1) * Math.min(1.4, bh / 32);
            // Control points for left & right tapered edges so the blade sweeps cleanly to a fine tip
            const cpLx = bx - baseHalfW * 0.55 + lean * 0.32;
            const cpLy = by - bh * 0.56;
            const cpRx = bx + baseHalfW * 0.55 + lean * 0.40;
            const cpRy = by - bh * 0.50;

            // Stable rim-lit blades (never flicker on/off randomly between frames)
            const isLit = Boolean(effLit && rLit > 0.80);
            ctx.fillStyle = isLit ? effLit : color;
            ctx.globalAlpha = alpha * (isLit ? (0.48 + 0.26 * wave) : (0.58 + 0.42 * (bh / (hBase * 1.4))));
            ctx.beginPath();
            ctx.moveTo(bx - baseHalfW, by);
            ctx.quadraticCurveTo(cpLx, cpLy, tipX, tipY);
            ctx.quadraticCurveTo(cpRx, cpRy, bx + baseHalfW, by);
            ctx.closePath();
            ctx.fill();

            if (isReeds && b % 2 === 0) {
              const ang = Math.atan2(tipX - cpRx, cpRy - tipY);
              ctx.fillStyle = color;
              ctx.globalAlpha = alpha * 0.92;
              ctx.beginPath();
              ctx.ellipse(tipX - Math.sin(ang) * 7, tipY + Math.cos(ang) * 7, 3.2, 11, ang, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
      ctx.restore();
    }

    // 20c. Printcraft Material Overlay ('glass' | 'ice' | 'damaged') — crisp specular/frost/fracture craft, zero pixel blur!
    function material(kind = 'glass', pathOrDrawFn, {
      color = null, sheenColor = dIvory, alpha = 0.72, glint = 0.35, seed = 41,
      bounds = { x: 0, y: 0, w: W, h: H },
    } = {}) {
      const k = String(kind || 'glass').toLowerCase();
      let s = (seed >>> 0) || 41;
      const nextR = () => {
        s = (s + 0x6D2B79F5) >>> 0;
        let z = Math.imul(s ^ (s >>> 15), 1 | s);
        z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
        return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
      };

      ctx.save();
      _clipShape(pathOrDrawFn);
      const { x, y, w, h } = bounds;

      if (k === 'glass' || k === 'ice') {
        const tint = color || (k === 'ice' ? '#B9D4E8' : dCool);
        ctx.fillStyle = hexToRgba(tint, alpha * (k === 'ice' ? 0.34 : 0.22));
        ctx.fillRect(x, y, w, h);

        // Diagonal specular sheen ribbons gliding smoothly with glint (0..1)
        const shift = (glint - 0.5) * w * 0.65;
        ctx.save();
        ctx.translate(x + w * 0.5 + shift, y + h * 0.5);
        ctx.rotate(-0.55);
        const span = Math.hypot(w, h);
        ctx.fillStyle = hexToRgba(sheenColor, alpha * 0.44);
        ctx.fillRect(-w * 0.16, -span * 0.6, Math.max(10, w * 0.11), span * 1.2);
        ctx.fillStyle = hexToRgba(sheenColor, alpha * 0.24);
        ctx.fillRect(w * 0.04, -span * 0.6, Math.max(5, w * 0.045), span * 1.2);
        ctx.restore();

        if (k === 'ice') {
          // Crystalline internal frost fractures & facets
          ctx.strokeStyle = hexToRgba(sheenColor, alpha * 0.72);
          ctx.lineWidth = 1.4;
          const veins = 5;
          for (let i = 0; i < veins; i++) {
            let px = x + w * (0.15 + nextR() * 0.7);
            let py = y + h * (0.15 + nextR() * 0.7);
            let ang = nextR() * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(px, py);
            for (let j = 0; j < 4; j++) {
              ang += (nextR() - 0.5) * 0.9;
              px += Math.cos(ang) * (w * 0.14);
              py += Math.sin(ang) * (h * 0.14);
              ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
        }
      } else {
        // 'damaged': weathered patina wash + jagged impact scars & edge scuffs
        ctx.fillStyle = hexToRgba(color || dDeep, alpha * 0.22);
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = hexToRgba(color || dDeep, alpha * 0.85);
        ctx.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          let px = x + w * (0.12 + nextR() * 0.76);
          let py = y + h * (0.12 + nextR() * 0.76);
          let ang = nextR() * Math.PI * 2;
          ctx.lineWidth = 1.4 + nextR() * 1.4;
          ctx.beginPath();
          ctx.moveTo(px, py);
          for (let j = 0; j < 5; j++) {
            ang += (nextR() - 0.5) * 1.05;
            px += Math.cos(ang) * (w * 0.12);
            py += Math.sin(ang) * (h * 0.12);
            ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      ctx.restore();

      // Crisp specular rim edge on glass/ice
      if ((k === 'glass' || k === 'ice') && (typeof pathOrDrawFn === 'string' || pathOrDrawFn instanceof Path2D)) {
        ctx.save();
        ctx.strokeStyle = hexToRgba(sheenColor, alpha * 0.82);
        ctx.lineWidth = 2.0;
        ctx.stroke(_getPath2D(pathOrDrawFn));
        ctx.restore();
      }
    }

    // 20b. Research-Notebook Grid & Minimalist Corner PCB Edge Frame
    function paperGrid(mode = 'dots', {
      spacing = 36, dotR = 1.45, color = dInk, alpha = mode === 'pcb-border' ? 0.24 : 0.16,
      majorEvery = 4, margin = 54, lineW = 1.35, bounds = null, seed = 19,
    } = {}) {
      const bx = bounds?.x ?? bounds?.left ?? 0;
      const by = bounds?.y ?? bounds?.top ?? 0;
      const bw = bounds?.w ?? (bounds?.right !== undefined ? bounds.right - bx : W);
      const bh = bounds?.h ?? (bounds?.bottom !== undefined ? bounds.bottom - by : H);

      ctx.save();
      if (mode === 'dots') {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        const startX = bx + (bw % spacing) * 0.5;
        const startY = by + (bh % spacing) * 0.5;
        ctx.beginPath();
        for (let y = startY; y <= by + bh + 1; y += spacing) {
          for (let x = startX; x <= bx + bw + 1; x += spacing) {
            ctx.moveTo(x + dotR, y);
            ctx.arc(x, y, dotR, 0, Math.PI * 2);
          }
        }
        ctx.fill();
      } else if (mode === 'graph') {
        ctx.strokeStyle = color;
        let idx = 0;
        for (let x = bx; x <= bx + bw + 1; x += spacing, idx++) {
          ctx.globalAlpha = (idx % majorEvery === 0) ? alpha * 1.45 : alpha * 0.65;
          ctx.lineWidth = (idx % majorEvery === 0) ? 1.15 : 0.7;
          ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, by + bh); ctx.stroke();
        }
        idx = 0;
        for (let y = by; y <= by + bh + 1; y += spacing, idx++) {
          ctx.globalAlpha = (idx % majorEvery === 0) ? alpha * 1.45 : alpha * 0.65;
          ctx.lineWidth = (idx % majorEvery === 0) ? 1.15 : 0.7;
          ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke();
        }
      } else if (mode === 'pcb-border') {
        // Minimalist PCB corner traces strictly framing the outer margin (center Ma untouched)
        let st = (seed | 0) || 19;
        const nextR = () => {
          st = (st * 1664525 + 1013904223) >>> 0;
          return st / 4294967296;
        };
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = lineW;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = alpha;
        const drawCornerTraces = (ox, oy, sx, sy) => {
          for (let i = 0; i < 4; i++) {
            const off = margin * (0.42 + i * 0.24);
            const run1 = 44 + nextR() * 78;
            const diag = 16 + Math.floor(nextR() * 14);
            const run2 = 34 + nextR() * 92;
            const x0 = ox + sx * off;
            const y0 = oy + sy * (margin * 0.24);
            const x1 = x0;
            const y1 = y0 + sy * run1;
            const x2 = x1 + sx * diag;
            const y2 = y1 + sy * diag;
            const x3 = x2 + sx * run2;
            const y3 = y2;
            ctx.beginPath();
            ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
            ctx.stroke();
            // Crisp solder-pad ring at trace terminus
            ctx.beginPath(); ctx.arc(x3, y3, 3.6, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(x0, y0, 2.0, 0, Math.PI * 2); ctx.fill();
            // Mirror a shorter orthogonal branch
            if (i % 2 === 0) {
              const bx1 = ox + sx * (margin * 0.24);
              const by1 = oy + sy * (off + 26);
              const bx2 = bx1 + sx * (28 + nextR() * 54);
              ctx.beginPath();
              ctx.moveTo(bx1, by1); ctx.lineTo(bx2, by1); ctx.lineTo(bx2 + sx * 14, by1 + sy * 14);
              ctx.stroke();
              ctx.beginPath(); ctx.arc(bx2 + sx * 14, by1 + sy * 14, 3.2, 0, Math.PI * 2); ctx.stroke();
            }
          }
        };
        drawCornerTraces(bx, by, 1, 1);
        drawCornerTraces(bx + bw, by, -1, 1);
        drawCornerTraces(bx, by + bh, 1, -1);
        drawCornerTraces(bx + bw, by + bh, -1, -1);
      }
      ctx.restore();
    }

    // 20c. Editorial Token Pills + Dynamic Weighted Relation/Attention Arcs
    function tokenFlow(tokens = [], {
      cx = W * 0.5, cy = artBox.cy + 42, fontSize = 26, padX = 24, padY = 12, gap = 16,
      radius = 12, maxWidth = artBox.width * 0.92, links = [], arcSide = 'top',
      progress = 1, pulse = true, shadow = true, borderW = 2.0,
      accentColor = dPrimary, linkColor = null, pillBg = null, textColor = dInk,
      subColor = surface?.inkMuted || dInk,
    } = {}) {
      if (!tokens.length) return { pills: [] };
      const serifFam = '"Baskerville", "Georgia", "Noto Serif", serif';
      const sansFam = '"Inter", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
      const monoFam = '"SF Mono", "Menlo", "Consolas", monospace';
      const isDark = surface?.blendMode === 'screen';
      const baseBg = pillBg || (isDark ? '#1D1B1F' : '#FAF6EE');
      const accentTint = isDark ? 'rgba(217, 65, 93, 0.20)' : 'rgba(140, 29, 53, 0.09)';
      const pAll = clamp(progress, 0, 1);

      const items = tokens.map((tk) => (typeof tk === 'string' ? { text: tk } : { ...tk }));
      const fontFor = (it) => (it.italic ?? it.accent)
        ? `italic 600 ${Math.round(fontSize * 1.04)}px ${serifFam}`
        : `500 ${fontSize}px ${sansFam}`;

      // Measure pills
      items.forEach((it) => {
        ctx.save();
        ctx.font = fontFor(it);
        const tw = ctx.measureText(String(it.text ?? '')).width;
        it.w = Math.ceil(tw + padX * 2);
        it.h = Math.ceil(fontSize + padY * 2);
        ctx.restore();
      });

      // Row wrapping (clean balanced centering)
      const rows = [];
      let cur = [];
      let curW = 0;
      for (const it of items) {
        const nextW = cur.length ? curW + gap + it.w : it.w;
        if (cur.length && nextW > maxWidth) {
          rows.push({ items: cur, width: curW });
          cur = [it]; curW = it.w;
        } else {
          cur.push(it); curW = nextW;
        }
      }
      if (cur.length) rows.push({ items: cur, width: curW });

      const rowH = (items[0]?.h || (fontSize + padY * 2)) + 34;
      const startY = cy - ((rows.length - 1) * rowH) * 0.5;
      const pills = [];
      rows.forEach((row, ri) => {
        let rx = cx - row.width * 0.5;
        const ry = startY + ri * rowH;
        row.items.forEach((it) => {
          pills.push({
            ...it,
            x: rx, y: ry - it.h * 0.5, w: it.w, h: it.h,
            cx: rx + it.w * 0.5, cy: ry,
            top: ry - it.h * 0.5, bottom: ry + it.h * 0.5,
          });
          rx += it.w + gap;
        });
      });

      // 1) Draw weighted curved attention/relation arcs underneath pill edges
      const _easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
      const easeP = _easeOut(pAll);
      links.forEach((lnk) => {
        const [from, to, rawW, opt] = Array.isArray(lnk)
          ? [lnk[0], lnk[1], lnk[2] ?? 0.7, {}]
          : [lnk.from, lnk.to, lnk.weight ?? 0.7, lnk];
        const a = pills[from], b = pills[to];
        if (!a || !b || from === to) return;
        const weight = clamp(rawW, 0.08, 1);
        const side = opt.side || arcSide;
        const goBottom = side === 'bottom';
        const x1 = a.cx, x2 = b.cx;
        const y1 = goBottom ? a.bottom : a.top;
        const y2 = goBottom ? b.bottom : b.top;
        const span = Math.abs(x2 - x1);
        const lift = (goBottom ? 1 : -1) * Math.max(46, Math.min(205, span * 0.30 + weight * 34));
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5 + lift;
        const col = opt.color || linkColor || (weight >= 0.55 ? accentColor : (surface?.inkMuted || textColor));

        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2 + weight * 4.2;
        ctx.lineCap = 'round';
        ctx.globalAlpha = (0.18 + weight * 0.74) * easeP;

        // Progressive quadratic curve reveal via sampled polyline
        const steps = 36;
        const maxS = Math.max(1, Math.round(steps * easeP));
        ctx.beginPath();
        for (let s = 0; s <= maxS; s++) {
          const u = s / steps;
          const iu = 1 - u;
          const px = iu * iu * x1 + 2 * iu * u * mx + u * u * x2;
          const py = iu * iu * y1 + 2 * iu * u * my + u * u * y2;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Optional traveling attention pulse bead for strong links
        if (pulse && weight >= 0.45 && easeP > 0.35) {
          const u = (sceneT * (0.48 + weight * 0.32) + (from * 0.23)) % 1;
          const iu = 1 - u;
          const px = iu * iu * x1 + 2 * iu * u * mx + u * u * x2;
          const py = iu * iu * y1 + 2 * iu * u * my + u * u * y2;
          ctx.globalAlpha = 0.92 * easeP;
          ctx.fillStyle = opt.color || accentColor;
          ctx.beginPath(); ctx.arc(px, py, 3.0 + weight * 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });

      // 2) Draw die-cut rounded pill boxes
      pills.forEach((p, idx) => {
        const appear = clamp((pAll - idx * 0.04) / 0.45, 0, 1);
        const ae = _easeOut(appear);
        if (ae <= 0.01) return;
        const yOff = (1 - ae) * 10;
        const fillC = p.bg || (p.accent ? (isDark ? '#2B1820' : '#FAF3F4') : baseBg);
        const strokeC = p.border || (p.accent ? accentColor : (isDark ? 'rgba(243,237,226,0.22)' : 'rgba(24,22,25,0.16)'));
        const txtC = p.color || (p.accent ? accentColor : (p.dim ? subColor : textColor));

        const rPath = new Path2D();
        rPath.roundRect(p.x, p.y + yOff, p.w, p.h, radius);

        ctx.save();
        ctx.globalAlpha = ae * (p.dim ? 0.62 : 1);
        if (shadow) {
          ctx.save();
          ctx.translate(0, 5);
          ctx.fillStyle = isDark ? 'rgba(0,0,0,0.42)' : 'rgba(24,22,25,0.12)';
          ctx.fill(rPath);
          ctx.restore();
        }
        ctx.fillStyle = fillC;
        ctx.fill(rPath);
        if (p.accent) {
          ctx.fillStyle = accentTint;
          ctx.fill(rPath);
        }
        ctx.lineWidth = p.accent ? Math.max(2.2, borderW) : borderW;
        ctx.strokeStyle = strokeC;
        ctx.stroke(rPath);

        ctx.font = fontFor(p);
        ctx.fillStyle = txtC;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.text ?? ''), p.cx, p.cy + yOff + 1);

        if (p.sub) {
          ctx.font = `500 13px ${monoFam}`;
          ctx.fillStyle = subColor;
          ctx.globalAlpha = ae * 0.78;
          ctx.fillText(String(p.sub), p.cx, p.bottom + yOff + 18);
        }
        ctx.restore();
      });

      return { pills };
    }

    // 20d. Dotted 2D Semantic/Vector Coordinate Plane + Sliding Word Pills
    function coordPlot({
      cx = W * 0.5, cy = artBox.cy + 4, w = Math.min(artBox.width * 0.72, 820), h = Math.min(artBox.height * 0.76, 440),
      xLabel = '', yLabel = '', points = [], progress = 1, vectors = false, gridStep = 44,
      accentColor = dPrimary, color = dInk, muted = surface?.inkMuted || dInk,
    } = {}) {
      const left = cx - w * 0.5, top = cy - h * 0.5;
      const isDark = surface?.blendMode === 'screen';
      const monoFam = '"SF Mono", "Menlo", "Consolas", monospace';
      const serifFam = '"Baskerville", "Georgia", serif';
      const sansFam = '"Inter", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
      const e = 1 - Math.pow(1 - clamp(progress, 0, 1), 3);

      ctx.save();
      // Subtle dotted plot field
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.17;
      ctx.beginPath();
      for (let py = top + gridStep * 0.5; py < top + h; py += gridStep) {
        for (let px = left + gridStep * 0.5; px < left + w; px += gridStep) {
          ctx.moveTo(px + 1.4, py);
          ctx.arc(px, py, 1.4, 0, Math.PI * 2);
        }
      }
      ctx.fill();

      // Clean crosshair axes
      ctx.globalAlpha = 0.42;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(left, cy); ctx.lineTo(left + w, cy);
      ctx.moveTo(cx, top); ctx.lineTo(cx, top + h);
      ctx.stroke();

      // Subtle outer framing hairline
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, w, h);

      // Axis labels
      ctx.font = `600 13px ${monoFam}`;
      ctx.fillStyle = muted;
      ctx.globalAlpha = 0.78;
      if (xLabel) {
        ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        ctx.fillText(xLabel.toUpperCase(), left + w - 8, cy - 10);
      }
      if (yLabel) {
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(yLabel.toUpperCase(), cx + 10, top + 8);
      }

      const toPx = (nx, ny) => [cx + clamp(nx, -1, 1) * (w * 0.44), cy - clamp(ny, -1, 1) * (h * 0.42)];

      // Draw trajectory trails & optional vectors first
      const computed = points.map((pt) => {
        const [x0, y0] = toPx(pt.x ?? 0, pt.y ?? 0);
        const [x1, y1] = toPx(pt.toX ?? pt.x ?? 0, pt.toY ?? pt.y ?? 0);
        const px = x0 + (x1 - x0) * e;
        const py = y0 + (y1 - y0) * e;
        const moving = Math.hypot(x1 - x0, y1 - y0) > 2;
        return { ...pt, x0, y0, x1, y1, px, py, moving };
      });

      computed.forEach((pt) => {
        const pCol = pt.color || (pt.accent ? accentColor : color);
        if (vectors) {
          ctx.save();
          ctx.strokeStyle = pCol;
          ctx.globalAlpha = pt.accent ? 0.55 : 0.25;
          ctx.lineWidth = pt.accent ? 2.0 : 1.3;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(pt.px, pt.py); ctx.stroke();
          ctx.restore();
        }
        if (pt.moving) {
          ctx.save();
          ctx.strokeStyle = pCol;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([5, 5]);
          ctx.beginPath(); ctx.moveTo(pt.x0, pt.y0); ctx.lineTo(pt.px, pt.py); ctx.stroke();
          ctx.setLineDash([]);
          // Faint origin ghost dot
          ctx.fillStyle = pCol;
          ctx.globalAlpha = 0.30;
          ctx.beginPath(); ctx.arc(pt.x0, pt.y0, 4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      });

      // Draw nodes + sticker-bordered label pills
      computed.forEach((pt) => {
        const pCol = pt.color || (pt.accent ? accentColor : color);
        ctx.save();
        ctx.fillStyle = pCol;
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(pt.px, pt.py, pt.accent ? 6.5 : 5, 0, Math.PI * 2); ctx.fill();
        if (pt.label) {
          const isIt = pt.italic ?? pt.accent;
          ctx.font = isIt ? `italic 600 18px ${serifFam}` : `500 16px ${sansFam}`;
          const tw = ctx.measureText(pt.label).width;
          const pw = tw + 20, ph = 28;
          const lx = pt.px - pw * 0.5;
          const ly = pt.py - ph - 11;
          const rp = new Path2D();
          rp.roundRect(lx, ly, pw, ph, 8);
          ctx.fillStyle = isDark ? '#1B191E' : '#FAF6EE';
          ctx.fill(rp);
          ctx.lineWidth = pt.accent ? 1.8 : 1.2;
          ctx.strokeStyle = pt.accent ? accentColor : (isDark ? 'rgba(243,237,226,0.24)' : 'rgba(24,22,25,0.2)');
          ctx.stroke(rp);
          ctx.fillStyle = pt.accent ? accentColor : color;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(pt.label, pt.px, ly + ph * 0.5 + 0.5);
        }
        ctx.restore();
      });

      ctx.restore();
      return { points: computed, bounds: { left, top, w, h, cx, cy } };
    }

    // 20e. 2D Technical Architecture Node Graph (auto border-clipped arrows, shapes, packets & focus glow)
    function archGraph(nodes = [], edges = [], {
      progress = 1, packets = true, packetSpeed = 0.55, bounds = artBox,
      accentColor = dPrimary, secondaryColor = surface?.accentSecondary || dSecondary,
      coolColor = dCool, textColor = dInk, mutedColor = surface?.inkMuted || dInk,
      cardBg = null, borderW = 1.9, glow = true,
    } = {}) {
      if (!nodes.length) return { nodes: {} };
      const isDark = surface?.blendMode === 'screen';
      const defaultBg = cardBg || (isDark ? '#14151C' : '#FAFBFD');
      const bx = bounds?.left ?? bounds?.x ?? safeBox.left;
      const by = bounds?.top ?? bounds?.y ?? safeBox.top;
      const bw = bounds?.width ?? bounds?.w ?? (bounds?.right !== undefined ? bounds.right - bx : artBox.width);
      const bh = bounds?.height ?? bounds?.h ?? (bounds?.bottom !== undefined ? bounds.bottom - by : artBox.height);
      const sansFam = '"Inter", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
      const monoFam = '"SF Mono", "JetBrains Mono", "Menlo", monospace';
      const _snap = (x) => {
        const c = clamp(x, 0, 1);
        return c <= 0 ? 0 : c >= 1 ? 1 : 1 - Math.pow(2, -10 * c);
      };
      const pAll = clamp(progress, 0, 1);
      const mapCoord = (val, origin, span) => (val <= 1.2 && val >= -0.2 ? origin + val * span : val);

      // Resolve node geometry & map by id
      const resolved = [];
      const byId = {};
      nodes.forEach((n, idx) => {
        const shape = n.shape || 'card';
        const nx = mapCoord(n.x ?? 0.5, bx, bw);
        const ny = mapCoord(n.y ?? 0.5, by, bh);
        const defaultW = shape === 'hub' ? 144 : shape === 'db' ? 156 : shape === 'queue' ? 216 : 196;
        const defaultH = shape === 'hub' ? 144 : shape === 'db' ? 116 : shape === 'queue' ? 68 : 88;
        const lblFs = n.fontSize || (shape === 'hub' ? 18 : 19);
        ctx.save();
        ctx.font = `700 ${lblFs}px ${sansFam}`;
        const lblW = ctx.measureText(String(n.label ?? n.id ?? '')).width;
        ctx.font = `500 12.5px ${monoFam}`;
        const subW = n.sub ? ctx.measureText(String(n.sub)).width : 0;
        ctx.restore();
        const minContentW = Math.max(lblW, subW) + (shape === 'hub' ? 36 : 38);
        const w = n.w ?? Math.max(defaultW, minContentW);
        const h = shape === 'hub' ? (n.h ?? Math.max(defaultH, minContentW)) : (n.h ?? defaultH);
        const nodeObj = {
          ...n,
          id: n.id ?? String(idx),
          shape,
          cx: nx, cy: ny, w, h,
          r: shape === 'hub' ? Math.max(w, h) * 0.5 : (n.radius ?? 14),
          color: n.color || (n.active ? accentColor : (n.role === 'ai' ? secondaryColor : (n.role === 'infra' ? coolColor : textColor))),
        };
        resolved.push(nodeObj);
        byId[nodeObj.id] = nodeObj;
      });

      // Exact ray-from-center to node border intersection so arrows never pierce labels
      function edgeAnchor(node, targetX, targetY) {
        const dx = targetX - node.cx;
        const dy = targetY - node.cy;
        const dist = Math.hypot(dx, dy);
        if (dist < 1e-4) return [node.cx, node.cy];
        const ux = dx / dist, uy = dy / dist;
        if (node.shape === 'hub') {
          const pad = node.r + (node.active ? 14 : 7);
          return [node.cx + ux * pad, node.cy + uy * pad];
        }
        const hw = node.w * 0.5 + 6;
        const hh = node.h * 0.5 + 6;
        const tx = Math.abs(ux) > 1e-4 ? hw / Math.abs(ux) : Infinity;
        const ty = Math.abs(uy) > 1e-4 ? hh / Math.abs(uy) : Infinity;
        const tHit = Math.min(tx, ty);
        return [node.cx + ux * tHit, node.cy + uy * tHit];
      }

      // 1) Draw edges, arrowheads, labels & animated traveling packets
      const eProg = _snap(clamp((pAll - 0.12) / 0.65, 0, 1));
      edges.forEach((ed, eIdx) => {
        const [fromId, toId, opt] = Array.isArray(ed)
          ? [ed[0], ed[1], ed[2] || {}]
          : [ed.from, ed.to, ed];
        const a = byId[fromId], b = byId[toId];
        if (!a || !b || eProg <= 0.01) return;
        const [x1, y1] = edgeAnchor(a, b.cx, b.cy);
        const [x2, y2] = edgeAnchor(b, a.cx, a.cy);
        const ex = x1 + (x2 - x1) * eProg;
        const ey = y1 + (y2 - y1) * eProg;
        const isActive = opt.active ?? (a.active && b.active);
        const col = opt.color || (isActive ? accentColor : (opt.dim ? mutedColor : (isDark ? 'rgba(244,245,247,0.48)' : 'rgba(17,18,24,0.42)')));

        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = isActive ? 2.8 : 1.9;
        ctx.globalAlpha = opt.dim ? 0.34 : (isActive ? 0.96 : 0.78);
        if (opt.dashed) ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);

        // Crisp arrowhead when drawn past 25%
        if (eProg > 0.25) {
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const ah = isActive ? 11 : 9;
          const headPts = (px, py, dir) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - Math.cos(dir - 0.42) * ah, py - Math.sin(dir - 0.42) * ah);
            ctx.lineTo(px - Math.cos(dir + 0.42) * ah, py - Math.sin(dir + 0.42) * ah);
            ctx.closePath();
            ctx.fill();
          };
          headPts(ex, ey, ang);
          if (opt.bidirectional && eProg > 0.6) headPts(x1, y1, ang + Math.PI);
        }

        // Traveling request packet
        const showPacket = (opt.packet ?? packets) && !opt.dim && eProg > 0.85;
        if (showPacket) {
          const u = (sceneT * (opt.speed || packetSpeed) + eIdx * 0.31) % 1;
          const px = x1 + (x2 - x1) * u;
          const py = y1 + (y2 - y1) * u;
          const pCol = opt.packetColor || (isActive ? accentColor : secondaryColor);
          if (glow && tc.allowSoftGlow !== false) {
            const g = ctx.createRadialGradient(px, py, 0, px, py, 14);
            g.addColorStop(0, hexToRgba(pCol, 0.85));
            g.addColorStop(1, hexToRgba(pCol, 0));
            ctx.fillStyle = g;
            ctx.globalAlpha = 1;
            ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = isDark ? '#FFFFFF' : pCol;
          ctx.globalAlpha = 0.96;
          ctx.beginPath(); ctx.arc(px, py, isActive ? 4.4 : 3.6, 0, Math.PI * 2); ctx.fill();
        }

        // Optional crisp edge label pill
        if (opt.label && eProg > 0.72) {
          const mx = (x1 + x2) * 0.5;
          const my = (y1 + y2) * 0.5 - 12;
          ctx.font = `600 12px ${monoFam}`;
          const tw = ctx.measureText(String(opt.label)).width;
          const lp = new Path2D();
          lp.roundRect(mx - tw * 0.5 - 8, my - 10, tw + 16, 20, 5);
          ctx.fillStyle = isDark ? '#0B0B0F' : '#F2F3F7';
          ctx.globalAlpha = 0.92;
          ctx.fill(lp);
          ctx.fillStyle = isActive ? accentColor : mutedColor;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(opt.label), mx, my + 0.5);
        }
        ctx.restore();
      });

      // 2) Draw nodes with snappy reveal + disciplined active glow
      resolved.forEach((n, idx) => {
        const na = _snap(clamp((pAll - idx * 0.05) / 0.42, 0, 1));
        if (na <= 0.01) return;
        const sc = 0.92 + 0.08 * na;
        const dimA = n.dim ? 0.42 : 1.0;

        ctx.save();
        ctx.translate(n.cx, n.cy);
        ctx.scale(sc, sc);
        ctx.globalAlpha = na * dimA;

        // Soft disciplined radial aura on active nodes only
        if (n.active && glow && tc.allowSoftGlow !== false) {
          const rad = Math.max(n.w, n.h) * 0.95;
          const g = ctx.createRadialGradient(0, 0, rad * 0.12, 0, 0, rad);
          g.addColorStop(0, hexToRgba(n.color, isDark ? 0.28 : 0.16));
          g.addColorStop(1, hexToRgba(n.color, 0));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        }

        const strokeCol = n.active ? n.color : (isDark ? 'rgba(244,245,247,0.28)' : 'rgba(17,18,24,0.26)');
        const hw = n.w * 0.5, hh = n.h * 0.5;
        ctx.fillStyle = n.bg || defaultBg;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = n.active ? Math.max(2.4, borderW) : borderW;

        if (n.shape === 'hub') {
          ctx.beginPath(); ctx.arc(0, 0, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (n.active) {
            ctx.save();
            ctx.strokeStyle = hexToRgba(n.color, 0.35);
            ctx.lineWidth = 1.2;
            ctx.setLineDash([5, 6]);
            ctx.beginPath(); ctx.arc(0, 0, n.r + 10, sceneT * 0.45, sceneT * 0.45 + Math.PI * 1.7); ctx.stroke();
            ctx.restore();
          }
        } else if (n.shape === 'db') {
          const ry = Math.min(18, n.h * 0.16);
          ctx.beginPath();
          ctx.moveTo(-hw, -hh + ry);
          ctx.lineTo(-hw, hh - ry);
          ctx.ellipse(0, hh - ry, hw, ry, 0, Math.PI, 0, true);
          ctx.lineTo(hw, -hh + ry);
          ctx.ellipse(0, -hh + ry, hw, ry, 0, 0, Math.PI, true);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Top cap ellipse
          ctx.beginPath();
          ctx.ellipse(0, -hh + ry, hw, ry, 0, 0, Math.PI * 2);
          ctx.fillStyle = n.active ? hexToRgba(n.color, isDark ? 0.18 : 0.12) : (isDark ? '#1D1F28' : '#E6E9F0');
          ctx.fill(); ctx.stroke();
        } else if (n.shape === 'queue') {
          const rp = new Path2D();
          rp.roundRect(-hw, -hh, n.w, n.h, 10);
          ctx.fill(rp); ctx.stroke(rp);
          // Internal partition bars representing queued slots
          ctx.save();
          ctx.strokeStyle = hexToRgba(strokeCol, 0.45);
          ctx.lineWidth = 1.2;
          for (let k = 1; k <= 3; k++) {
            const qx = -hw + (n.w / 4) * k;
            ctx.beginPath(); ctx.moveTo(qx, -hh + 10); ctx.lineTo(qx, hh - 10); ctx.stroke();
          }
          ctx.restore();
        } else {
          const rp = new Path2D();
          rp.roundRect(-hw, -hh, n.w, n.h, n.r);
          ctx.fill(rp); ctx.stroke(rp);
          // Crisp top accent bar on active cards
          if (n.active) {
            ctx.fillStyle = n.color;
            ctx.fillRect(-hw + 14, -hh, Math.max(24, n.w - 28), 3.2);
          }
        }

        // Labels (skip overlapping text inside 'queue' partitions by placing neatly underneath)
        const textY = n.shape === 'db' ? 10 : (n.shape === 'queue' ? hh + 20 : (n.sub ? -9 : 0));
        ctx.fillStyle = n.active ? n.color : textColor;
        ctx.font = `700 ${n.fontSize || (n.shape === 'hub' ? 18 : 19)}px ${sansFam}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(n.label ?? n.id), 0, textY);

        if (n.sub && n.shape !== 'queue') {
          ctx.fillStyle = mutedColor;
          ctx.font = `500 12.5px ${monoFam}`;
          ctx.fillText(String(n.sub), 0, textY + 23);
        }
        ctx.restore();
      });

      return { nodes: byId };
    }

    // 20f. Snappy Highlight-Bar Kinetic Tag (sliding color wipe + auto-contrast boxed mono label)
    function kineticTag(text, x, y, {
      progress = 1, align = 'center', fontSize = 20, padX = 18, padY = 9,
      barColor = dPrimary, textColor = null, boxBg = null, boxBorder = null, upper = true,
      mono = true, radius = 5,
    } = {}) {
      const p = clamp(progress, 0, 1);
      if (p <= 0.01) return { w: 0, h: 0 };
      const isDark = surface?.blendMode === 'screen';
      const label = upper ? String(text).toUpperCase() : String(text);
      const fam = mono
        ? '"SF Mono", "JetBrains Mono", "Menlo", monospace'
        : '"Inter", "Avenir Next", "Helvetica Neue", Arial, sans-serif';
      const _snap = (v) => {
        const c = clamp(v, 0, 1);
        return c <= 0 ? 0 : c >= 1 ? 1 : 1 - Math.pow(2, -10 * c);
      };
      const _lum = (hex) => {
        const [r, g, b] = hexToRgb(hex || '#1A1917').map((v) => v / 255);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      // Auto-select contrasting pill background so light text (e.g. ivory inside a dark panel on a parchment scene) never vanishes on white!
      let pillBg = boxBg;
      if (!pillBg) {
        if (textColor && /^#[0-9a-f]{6}$/i.test(textColor)) {
          pillBg = _lum(textColor) > 0.55 ? 'rgba(22, 21, 24, 0.92)' : 'rgba(250, 246, 238, 0.94)';
        } else {
          pillBg = isDark ? 'rgba(20, 21, 28, 0.92)' : 'rgba(250, 246, 238, 0.94)';
        }
      }
      const inkCol = textColor || dInk;

      ctx.save();
      ctx.font = `700 ${fontSize}px ${fam}`;
      const tw = ctx.measureText(label).width;
      const w = Math.ceil(tw + padX * 2);
      const h = Math.ceil(fontSize + padY * 2);
      const left = align === 'left' ? x : (align === 'right' ? x - w : x - w * 0.5);
      const top = y - h * 0.5;

      // Two-phase wipe: 0..0.44 bar shoots across left->right, 0.44..0.90 bar sweeps off exposing sharp boxed text
      const revealP = _snap(clamp(p / 0.44, 0, 1));
      const exitP = _snap(clamp((p - 0.44) / 0.46, 0, 1));

      if (p > 0.22) {
        const rp = new Path2D();
        rp.roundRect(left, top, w, h, radius);
        ctx.fillStyle = pillBg;
        ctx.fill(rp);
        ctx.strokeStyle = boxBorder || hexToRgba(barColor, 0.72);
        ctx.lineWidth = 1.6;
        ctx.stroke(rp);

        ctx.fillStyle = inkCol;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = clamp((p - 0.22) / 0.22, 0, 1);
        ctx.fillText(label, left + w * 0.5, y + 0.5);
        ctx.globalAlpha = 1;
      }

      // Sliding solid highlight bar
      if (exitP < 0.99) {
        const barX = left + w * exitP;
        const barW = Math.max(0, w * revealP - w * exitP);
        if (barW > 0.5) {
          ctx.fillStyle = barColor;
          ctx.beginPath();
          ctx.roundRect(barX, top, barW, h, radius);
          ctx.fill();
        }
      }
      ctx.restore();
      return { x: left, y: top, w, h };
    }

    const painterApi = {
      phi, unit, safeHorizonY, safeBox, artBox, golden, boilFrame, handLine, handArc, warmAura, brushField,
      groundPlane, castShadow, lightDiagonal, crackPath, labyrinthGrid, pendulumArc,
      carveReveal, pyramidNodes, fluxStream,
      setLight, timeWarp, camera, parallaxLayer, drawPath, smoothPath, halftoneFill, woodcutShade, paperCut, inkBrush, rhythmField, matchPortal, dustMotes,
      spotFocus, weather, vignette, breath, goboLight, inkWash, actor, emote, signalArc,
      panels, focusLines, impactFlash, foliage, material, paperGrid, tokenFlow, coordPlot, archGraph, kineticTag,
    };

    // 21. Lightweight Painter's 3D-in-2D Space (theme-aware elevated solid tone + auto-coupled to setLight!)
    const isDarkSurface = surface?.blendMode === 'screen';
    painterApi.space3d = (opts = {}) => {
      if (!window.AtelierSpace3D) {
        throw new Error('AtelierSpace3D module not loaded in stage.html');
      }
      let mergedOpts = opts;
      if (_sceneLight && !opts.light) {
        const cx3 = opts.cx !== undefined ? opts.cx : W * 0.5;
        const cy3 = opts.cy !== undefined ? opts.cy : H * 0.46;
        const ldx = (_sceneLight.x - cx3) / (W * 0.5);
        const ldy = (_sceneLight.y - cy3) / (H * 0.5);
        mergedOpts = { ...opts, light: [clamp(ldx, -1, 1), clamp(ldy, -1, 1), -0.65] };
      }
      return window.AtelierSpace3D.createSpace3D(
        ctx, W, H, painterApi,
        {
          ink: dInk,
          primary: dPrimary,
          secondary: dSecondary,
          cool: dCool,
          paper: isDarkSurface ? '#3A3631' : dPaper,
          shadow: dDeep,
        },
        mergedOpts
      );
    };

    return painterApi;
  }

  function renderCustomJs(api) {
    const { scene, customJsCode, customLibCode, ctx, W, H, tokens } = api;
    if (!customJsCode) return;

    const key = `${scene.id}:${customJsCode.length}`;
    let fn = fnCache.get(key);
    if (!fn) {
      fn = new Function('api', customJsCode);
      fnCache.set(key, fn);
    }

    const rand = mulberry32(1923 + Math.round((scene.start || 0) * 100));
    const painter = createPainterHelpers(ctx, W, H, rand, tokens, api.t || 0, api.energy || 0, api.surface, api.shared);
    const motion = window.AtelierMotionKit
      ? window.AtelierMotionKit.createMotionHelpers(ctx, W, H, rand, painter.inkBrush, scene.id, api.t || 0, api.duration || 8)
      : {};

    const clampFn = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
    const easeOutFn = (x) => 1 - Math.pow(1 - clampFn(x), 3);
    const sceneDur = Math.max(0.001, api.duration || ((scene.end || 0) - (scene.start || 0)) || 8);
    const beat = (idx = 0, dur = 0.8, opts = null) => {
      const i = Math.max(0, Math.floor(Number(idx) || 0));
      const beatsArr = Array.isArray(scene.beats) ? scene.beats : [];
      const entry = beatsArr[i];
      const raw = entry !== undefined && entry !== null ? (typeof entry === 'number' ? entry : entry.at) : NaN;
      let localAt;
      if (Number.isFinite(raw)) {
        // Normalize scene-local vs global timestamps cleanly
        const sStart = Number(scene.start) || 0;
        const sEnd = Number(scene.end) || (sStart + sceneDur);
        localAt = (sStart > 0.5 && raw >= sStart - 0.05 && raw <= sEnd + 0.05) ? (raw - sStart) : raw;
      } else {
        const defaults = [0.05, 0.38, 0.68];
        const ratio = i < defaults.length ? defaults[i] : Math.min(0.88, 0.68 + (i - 2) * 0.12);
        localAt = ratio * sceneDur;
      }
      const delay = typeof opts === 'number' ? opts : (opts && Number(opts.delay) ? Number(opts.delay) : 0);
      const u = clampFn(((api.t || 0) - (localAt + delay)) / Math.max(0.05, Number(dur) || 0.8));
      if (opts && opts.settle && typeof motion.spring === 'function') {
        return motion.spring(u, { damping: 0.82, stiffness: 11 });
      }
      return easeOutFn(u);
    };

    const fullApi = {
      ...api,
      ...painter,
      motion,
      rand,
      beat,
      clamp: clampFn,
      lerp: (a, b, x) => a + (b - a) * x,
      easeOutCubic: easeOutFn,
      steppedTime: (fps = 12) => Math.floor(api.t * fps) / fps,
      lib: {},
    };

    // Optional per-project shared motif library (projects/<name>/custom/_lib.js -> api.lib)
    if (customLibCode) {
      const libKey = `__lib__:${customLibCode.length}`;
      let libFn = fnCache.get(libKey);
      if (!libFn) {
        libFn = new Function('api', customLibCode);
        fnCache.set(libKey, libFn);
      }
      try {
        const libObj = libFn(fullApi);
        if (libObj && typeof libObj === 'object') fullApi.lib = libObj;
      } catch (err) {
        const label = '[custom/_lib.js] ';
        if (err && typeof err.message === 'string' && !err.message.startsWith(label)) {
          err.message = label + err.message;
        }
        throw err;
      }
    }

    try {
      fn(fullApi);
    } catch (err) {
      const label = `[Scene ${scene.id}${scene.customJs ? ' / ' + scene.customJs : ''}] `;
      if (err && typeof err.message === 'string' && !err.message.startsWith('[Scene ')) {
        err.message = label + err.message;
      }
      throw err;
    }
  }

  window.StudioRenderers = window.StudioRenderers || {};
  window.StudioRenderers['custom-js'] = renderCustomJs;
})();
