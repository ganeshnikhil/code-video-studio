// ============================================================================
// TACTILE BAUHAUS × RISOGRAPH PRINT SVG RENDERER
// 60-30-10 Aged Parchment & Matte Ink Palette | Multiply Overprint Drums
// Existential Scale Ratios | Zero Per-Frame SVG feTurbulence (handled in FFmpeg)
// Responsive across 16:9 (YouTube), 9:16 (Shorts/Reels), and 1:1 (Square)
// ============================================================================

(function() {
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeOutQuart = (t) => 1 - Math.pow(1 - clamp(t), 4);
const escXml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const attrFont = (f, fallback) => escXml(String(f || fallback).replace(/"/g, "'"));

function buildSharedDefs(shared, riso) {
  const a = riso.halftoneAngles;
  return `
    <defs>
      <pattern id="ht-ochre" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(${a.ochre})">
        <circle cx="5" cy="5" r="2.7" fill="${shared.ochre}" />
      </pattern>
      <pattern id="ht-vermilion" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(${a.vermilion})">
        <circle cx="4.5" cy="4.5" r="2.2" fill="${shared.vermilion}" />
      </pattern>
      <pattern id="ht-cobalt" width="8.5" height="8.5" patternUnits="userSpaceOnUse" patternTransform="rotate(${a.cobalt})">
        <circle cx="4.25" cy="4.25" r="2.2" fill="${shared.cobalt}" />
      </pattern>
      <pattern id="ht-cobalt-light" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(${a.cobalt})">
        <circle cx="6.5" cy="6.5" r="1.8" fill="${shared.cobalt}" />
      </pattern>
      <pattern id="lines-ochre" width="14" height="14" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="14" y2="0" stroke="${shared.ochre}" stroke-width="2.4" />
      </pattern>
      <pattern id="lines-cobalt" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <line x1="0" y1="0" x2="0" y2="13" stroke="${shared.cobalt}" stroke-width="2.3" />
      </pattern>
    </defs>
  `;
}

function renderRegMarks(W, H, safe, ink) {
  const rx1 = W - safe.x - 14;
  const ry1 = safe.top + 14;
  const rx2 = safe.x + 14;
  const ry2 = H - safe.bottom * 0.65;
  return `
    <g stroke="${ink}" stroke-width="1.3" opacity="0.34" fill="none">
      <circle cx="${rx1}" cy="${ry1}" r="9" />
      <line x1="${rx1 - 15}" y1="${ry1}" x2="${rx1 + 15}" y2="${ry1}" />
      <line x1="${rx1}" y1="${ry1 - 15}" x2="${rx1}" y2="${ry1 + 15}" />
      <circle cx="${rx2}" cy="${ry2}" r="9" />
      <line x1="${rx2 - 15}" y1="${ry2}" x2="${rx2 + 15}" y2="${ry2}" />
      <line x1="${rx2}" y1="${ry2 - 15}" x2="${rx2}" y2="${ry2 + 15}" />
    </g>
  `;
}

// Staggered 4-drum arrival helper (authentic stop-motion Risograph plate impression!)
function drumArrival(t, drumIndex, stepFps = 12) {
  const steppedT = Math.floor(t * stepFps) / stepFps;
  const delay = drumIndex * 0.08;
  return easeOutQuart(clamp((steppedT - delay) / 0.55));
}

function renderBauhausSvg({
  svgRoot, W, H, safe, tokens, surface, shared, scene, t, duration, progress, energy, customSvgMarkup,
}) {
  const props = scene.props || {};
  const motif = props.motif || 'fine-line-split';
  const isVertical = H > W;
  const blend = surface.blendMode || 'multiply';
  const offsets = tokens.risograph.drumOffsets;
  const cx = W * 0.5;
  const cy = isVertical ? H * 0.43 : H * 0.44;
  const unit = Math.min(W, H);

  // Subtle 12fps tactile micro-jitter on print drums (±0.6px organic press feel)
  const stepIdx = Math.floor(t * 12);
  const jx = ((stepIdx * 37) % 5 - 2) * 0.3;
  const jy = ((stepIdx * 53) % 5 - 2) * 0.3;

  const pO = drumArrival(t, 0);
  const pV = drumArrival(t, 1);
  const pC = drumArrival(t, 2);
  const pK = drumArrival(t, 3);

  const ink = surface.ink;
  const paper = surface.bg;

  let body = '';

  if (customSvgMarkup) {
    body = `
      <g opacity="${pK.toFixed(3)}" transform="translate(0 ${((1 - pK) * 18).toFixed(1)})">
        ${customSvgMarkup}
      </g>
    `;
  } else if (motif === 'fine-line-split') {
    const R = unit * (isVertical ? 0.34 : 0.275);
    const splitX = cx;
    const leftX = splitX - R * 0.62;
    const rightX = splitX + R * 0.58;
    const drift = easeOutCubic(clamp(progress * 1.15)) * (unit * 0.045);
    const waveAmp = 5 + energy * 18;
    const topY = safe.top + (isVertical ? 90 : 54);
    const botY = H - safe.bottom - (isVertical ? 140 : 122);

    // Subtle voice-reactive spine curve
    let wavePath = '';
    for (let y = topY + 24; y <= botY - 24; y += 16) {
      const env = Math.sin(((y - topY) / (botY - topY)) * Math.PI);
      const dx = Math.sin(y * 0.025 - t * 8.5) * waveAmp * env;
      wavePath += (wavePath ? ' L ' : 'M ') + (splitX + dx).toFixed(1) + ' ' + y.toFixed(1);
    }

    const leftLabel = escXml(props.leftLabel || 'THESIS');
    const rightLabel = escXml(props.rightLabel || 'ANTITHESIS');
    const leftSub = escXml(props.leftSub || 'ORDER');
    const rightSub = escXml(props.rightSub || 'TENSION');

    body = `
      <clipPath id="fl-left"><rect x="0" y="0" width="${splitX}" height="${H}" /></clipPath>
      <clipPath id="fl-right"><rect x="${splitX}" y="0" width="${W - splitX}" height="${H}" /></clipPath>

      <!-- Drum 1: Ochre Constructive Solar Disc -->
      <g style="mix-blend-mode:${blend}" opacity="${(0.90 * pO).toFixed(3)}" transform="translate(${(offsets.ochre[0] + jx).toFixed(1)} ${(offsets.ochre[1] + jy).toFixed(1)})">
        <circle cx="${leftX}" cy="${cy}" r="${(R * lerp(0.84, 1.0, pO)).toFixed(1)}" fill="${shared.ochre}" clip-path="url(#fl-left)" />
        <rect x="${leftX - R * 0.72}" y="${cy + R * 0.45}" width="${R * 0.42}" height="${R * 0.52}" fill="url(#lines-ochre)" clip-path="url(#fl-left)" />
      </g>

      <!-- Drum 2: Vermilion Inner Constructive Core & Halftone Column -->
      <g style="mix-blend-mode:${blend}" opacity="${(0.88 * pV).toFixed(3)}" transform="translate(${(offsets.vermilion[0] - jx).toFixed(1)} ${(offsets.vermilion[1] + jy).toFixed(1)})">
        <circle cx="${leftX}" cy="${cy}" r="${(R * 0.52 * lerp(0.75, 1.0, pV)).toFixed(1)}" fill="${shared.vermilion}" clip-path="url(#fl-left)" />
        <rect x="${splitX - R * 0.28}" y="${topY}" width="${R * 0.28}" height="${botY - topY}" fill="url(#ht-vermilion)" opacity="0.65" />
        <polygon points="${(rightX + R * 0.35 + drift * 0.7).toFixed(1)},${(cy - R * 0.58).toFixed(1)} ${(rightX + R * 0.62 + drift * 0.7).toFixed(1)},${(cy - R * 0.16).toFixed(1)} ${(rightX + R * 0.08 + drift * 0.7).toFixed(1)},${(cy - R * 0.16).toFixed(1)}" fill="${shared.vermilion}" opacity="0.88" />
      </g>

      <!-- Drum 3: Cobalt Fractured Semicircle & Shards (Loneliness Half) -->
      <g style="mix-blend-mode:${blend}" opacity="${(0.90 * pC).toFixed(3)}" transform="translate(${(offsets.cobalt[0] + jx).toFixed(1)} ${(offsets.cobalt[1] - jy).toFixed(1)})">
        <rect x="${splitX}" y="${topY}" width="${W - splitX - safe.x}" height="${botY - topY}" fill="url(#ht-cobalt-light)" opacity="0.48" />
        <path d="M ${splitX + 18} ${cy - 18} L ${splitX + 18} ${cy - R * 0.85} A ${R * 0.82} ${R * 0.82} 0 0 1 ${splitX + R * 0.78} ${cy - R * 0.32} Z" fill="${shared.cobalt}" transform="translate(${(drift * 0.4).toFixed(1)} ${(-drift * 0.3).toFixed(1)})" />
        <path d="M ${splitX + 42} ${cy + 14} L ${splitX + R * 0.88} ${cy - R * 0.18} A ${R * 0.82} ${R * 0.82} 0 0 1 ${splitX + R * 0.84} ${cy + R * 0.52} Z" fill="url(#ht-cobalt)" transform="translate(${(drift * 0.85).toFixed(1)} ${(drift * 0.15).toFixed(1)})" />
        <path d="M ${splitX + 20} ${cy + 36} L ${splitX + R * 0.72} ${cy + R * 0.68} A ${R * 0.82} ${R * 0.82} 0 0 1 ${splitX + 20} ${cy + R * 0.96} Z" fill="url(#lines-cobalt)" transform="translate(${(drift * 0.25).toFixed(1)} ${(drift * 0.65).toFixed(1)})" />
      </g>

      <!-- Paper Knockout Center Window -->
      <circle cx="${leftX}" cy="${cy}" r="${(R * 0.28).toFixed(1)}" fill="${paper}" opacity="${pK.toFixed(3)}" />
      <polygon points="${splitX},${cy - 16} ${splitX + 16},${cy} ${splitX},${cy + 16} ${splitX - 16},${cy}" fill="${paper}" opacity="${pK.toFixed(3)}" />

      <!-- Drum 4: Key Black Linework, Figures & Labels -->
      <g opacity="${pK.toFixed(3)}" stroke="${ink}" fill="none">
        <circle cx="${leftX}" cy="${cy}" r="${R.toFixed(1)}" stroke-width="3" clip-path="url(#fl-left)" />
        <circle cx="${leftX}" cy="${cy}" r="${(R * 0.72).toFixed(1)}" stroke-width="1.8" stroke-dasharray="10 10" clip-path="url(#fl-left)" />
        <circle cx="${leftX}" cy="${cy}" r="${(R * 0.28).toFixed(1)}" stroke-width="3.2" />

        <!-- Solitary Grounded Bauhaus Figure (Left) -->
        <g transform="translate(${leftX} ${cy})">
          <circle cx="0" cy="${(-R * 0.10).toFixed(1)}" r="${(R * 0.042).toFixed(1)}" fill="${ink}" stroke="none" />
          <polygon points="${(-R * 0.05).toFixed(1)},${(-R * 0.035).toFixed(1)} ${(R * 0.05).toFixed(1)},${(-R * 0.035).toFixed(1)} ${(R * 0.068).toFixed(1)},${(R * 0.125).toFixed(1)} ${(-R * 0.068).toFixed(1)},${(R * 0.125).toFixed(1)}" fill="${ink}" stroke="none" />
          <rect x="${(-R * 0.10).toFixed(1)}" y="${(R * 0.125).toFixed(1)}" width="${(R * 0.20).toFixed(1)}" height="5" fill="${ink}" stroke="none" />
        </g>

        <!-- Fracture Fault Lines & Split Figure (Right) -->
        <polyline points="${splitX},${cy} ${splitX + R * 0.36},${cy - R * 0.16} ${splitX + R * 0.54},${cy - R * 0.04} ${splitX + R * 0.96},${cy - R * 0.34}" stroke-width="2.6" />
        <polyline points="${splitX + R * 0.36},${cy - R * 0.16} ${splitX + R * 0.62},${cy + R * 0.24} ${splitX + R * 0.92},${cy + R * 0.44}" stroke-width="2" stroke-dasharray="8 6" />
        <g transform="translate(${(rightX + drift * 0.5).toFixed(1)} ${(cy + R * 0.10).toFixed(1)}) rotate(${(6 + progress * 5).toFixed(1)})">
          <circle cx="0" cy="-24" r="9.5" stroke-width="2.6" />
          <polygon points="-13,-10 -2,-10 -5,30 -16,30" fill="${ink}" stroke="none" />
          <polygon points="5,-8 16,-8 20,32 8,32" stroke-width="2.4" />
        </g>

        <!-- THE FINE LINE Master Spine -->
        <line x1="${splitX}" y1="${topY}" x2="${splitX}" y2="${botY}" stroke-width="5.5" />
        <path d="${wavePath}" stroke="${shared.vermilion}" stroke-width="1.8" opacity="0.65" />
        <polygon points="${splitX},${cy - 16} ${splitX + 16},${cy} ${splitX},${cy + 16} ${splitX - 16},${cy}" stroke-width="4" />
        <circle cx="${splitX}" cy="${cy}" r="4.5" fill="${ink}" stroke="none" />

        <!-- Minimalist Hemisphere Labels -->
        <text x="${leftX}" y="${topY + 34}" text-anchor="middle" fill="${ink}" stroke="none" font-family="Futura, Avenir Next, sans-serif" font-size="${isVertical ? 30 : 26}" font-weight="700" letter-spacing="0.18em">${leftLabel}</text>
        <text x="${leftX}" y="${topY + 60}" text-anchor="middle" fill="${shared.vermilion}" stroke="none" font-family="Futura, Avenir Next, sans-serif" font-size="13" font-weight="600" letter-spacing="0.24em">${leftSub}</text>
        <text x="${rightX}" y="${topY + 34}" text-anchor="middle" fill="${shared.cobalt}" stroke="none" font-family="Futura, Avenir Next, sans-serif" font-size="${isVertical ? 30 : 26}" font-weight="700" letter-spacing="0.18em">${rightLabel}</text>
        <text x="${rightX}" y="${topY + 60}" text-anchor="middle" fill="${surface.inkMuted}" stroke="none" font-family="Futura, Avenir Next, sans-serif" font-size="13" font-weight="600" letter-spacing="0.24em">${rightSub}</text>
      </g>
    `;
  } else if (motif === 'constructive-tower') {
    // Solitude as Constructive Energy: monumental rising solar disc + stacked architectural blocks + centered figure
    const R = unit * (isVertical ? 0.36 : 0.27);
    const build = easeOutCubic(clamp(progress * 1.2));
    const blocksY = cy + R * 0.56;
    const rot = progress * 16;

    body = `
      <!-- Drum 1: Monumental Ochre Solar Disc & Stepped Foundation -->
      <g style="mix-blend-mode:${blend}" opacity="${(0.92 * pO).toFixed(3)}" transform="translate(${(offsets.ochre[0] + jx).toFixed(1)} ${(offsets.ochre[1] + jy).toFixed(1)})">
        <circle cx="${cx}" cy="${cy - R * 0.08}" r="${(R * lerp(0.82, 1.0, pO)).toFixed(1)}" fill="${shared.ochre}" />
        <rect x="${cx - R * 1.15}" y="${blocksY + (1 - build) * 45}" width="${R * 0.55}" height="${R * 0.42}" fill="url(#ht-ochre)" />
        <rect x="${cx + R * 0.60}" y="${blocksY + (1 - build) * 35}" width="${R * 0.55}" height="${R * 0.42}" fill="url(#lines-ochre)" />
      </g>

      <!-- Drum 2: Vermilion Interlocking Rising Arch & Core -->
      <g style="mix-blend-mode:${blend}" opacity="${(0.88 * pV).toFixed(3)}" transform="translate(${(offsets.vermilion[0] - jx).toFixed(1)} ${(offsets.vermilion[1] + jy).toFixed(1)})">
        <path d="M ${cx - R * 0.58} ${blocksY + 28} L ${cx - R * 0.58} ${cy - R * 0.08} A ${R * 0.58} ${R * 0.58} 0 0 1 ${cx + R * 0.58} ${cy - R * 0.08} L ${cx + R * 0.58} ${blocksY + 28} Z" fill="${shared.vermilion}" transform="translate(0 ${((1 - build) * 36).toFixed(1)})" />
        <rect x="${cx - R * 0.24}" y="${cy - R * 1.08}" width="${R * 0.48}" height="${R * 0.20}" fill="url(#ht-vermilion)" opacity="0.72" />
      </g>

      <!-- Drum 3: Cobalt Grounding Architectural Plinth (overprints Ochre -> Bauhaus Olive!) -->
      <g style="mix-blend-mode:${blend}" opacity="${(0.90 * pC).toFixed(3)}" transform="translate(${(offsets.cobalt[0] + jx).toFixed(1)} ${(offsets.cobalt[1] - jy).toFixed(1)})">
        <rect x="${cx - R * 0.92}" y="${blocksY + R * 0.16}" width="${R * 1.84}" height="${R * 0.26}" fill="${shared.cobalt}" />
        <rect x="${cx - R * 0.62}" y="${blocksY - R * 0.04}" width="${R * 1.24}" height="${R * 0.22}" fill="url(#ht-cobalt)" />
      </g>

      <!-- Cream Paper Knockout Sanctuary Window -->
      <circle cx="${cx}" cy="${cy - R * 0.06}" r="${(R * 0.29).toFixed(1)}" fill="${paper}" opacity="${pK.toFixed(3)}" />

      <!-- Drum 4: Precision Architectural Geometry & Upright Solitary Figure -->
      <g opacity="${pK.toFixed(3)}" stroke="${ink}" fill="none">
        <circle cx="${cx}" cy="${cy - R * 0.08}" r="${R.toFixed(1)}" stroke-width="3.2" />
        <g transform="translate(${cx} ${(cy - R * 0.08).toFixed(1)}) rotate(${rot.toFixed(2)})">
          <circle r="${(R * 0.78).toFixed(1)}" stroke-width="1.8" stroke-dasharray="12 12" />
          <polygon points="0,${(-R * 0.78).toFixed(1)} ${(R * 0.78).toFixed(1)},0 0,${(R * 0.78).toFixed(1)} ${(-R * 0.78).toFixed(1)},0" stroke-width="1.5" opacity="0.55" />
          <circle cx="0" cy="${(-R * 0.78).toFixed(1)}" r="6" fill="${ink}" stroke="none" />
          <circle cx="0" cy="${(R * 0.78).toFixed(1)}" r="6" fill="${ink}" stroke="none" />
        </g>
        <circle cx="${cx}" cy="${cy - R * 0.06}" r="${(R * 0.29).toFixed(1)}" stroke-width="3.5" />

        <!-- Upright Solitary Figure rising calmly inside sanctuary -->
        <g transform="translate(${cx} ${(cy - R * 0.06 + (1 - build) * 14).toFixed(1)})">
          <circle cx="0" cy="${(-R * 0.105).toFixed(1)}" r="${(R * 0.046).toFixed(1)}" fill="${ink}" stroke="none" />
          <polygon points="${(-R * 0.055).toFixed(1)},${(-R * 0.038).toFixed(1)} ${(R * 0.055).toFixed(1)},${(-R * 0.038).toFixed(1)} ${(R * 0.074).toFixed(1)},${(R * 0.132).toFixed(1)} ${(-R * 0.074).toFixed(1)},${(R * 0.132).toFixed(1)}" fill="${ink}" stroke="none" />
          <rect x="${(-R * 0.115).toFixed(1)}" y="${(R * 0.132).toFixed(1)}" width="${(R * 0.23).toFixed(1)}" height="6" fill="${ink}" stroke="none" />
        </g>

        <!-- Vertical Ascending Axis -->
        <line x1="${cx}" y1="${cy - R * 1.15}" x2="${cx}" y2="${cy - R * 0.38}" stroke-width="2" stroke-dasharray="6 6" />
      </g>
    `;
  } else if (motif === 'monolith-horizon') {
    // Existential Scale Contrast (1.0 Monument : 0.08 Human Figure)
    const horizonY = H * (isVertical ? 0.58 : 0.64);
    const monoW = unit * 0.24;
    const monoH = unit * 0.56;
    const rise = easeOutCubic(clamp(progress * 1.3));
    const sunR = unit * 0.22;

    body = `
      <g style="mix-blend-mode:${blend}" opacity="${(0.90 * pO).toFixed(3)}" transform="translate(${offsets.ochre[0]} ${offsets.ochre[1]})">
        <circle cx="${cx + monoW * 0.72}" cy="${horizonY - monoH * 0.58}" r="${sunR}" fill="${shared.ochre}" />
        <rect x="${safe.x}" y="${horizonY}" width="${W - safe.x * 2}" height="${unit * 0.12}" fill="url(#ht-ochre)" opacity="0.55" />
      </g>
      <g style="mix-blend-mode:${blend}" opacity="${(0.88 * pV).toFixed(3)}" transform="translate(${offsets.vermilion[0]} ${offsets.vermilion[1]})">
        <rect x="${cx - monoW * 0.5}" y="${horizonY - monoH * rise}" width="${monoW}" height="${monoH * rise}" fill="${shared.vermilion}" />
      </g>
      <g style="mix-blend-mode:${blend}" opacity="${(0.88 * pC).toFixed(3)}" transform="translate(${offsets.cobalt[0]} ${offsets.cobalt[1]})">
        <rect x="${cx - monoW * 0.5}" y="${horizonY - monoH * 0.35 * rise}" width="${monoW * 0.55}" height="${monoH * 0.35 * rise}" fill="${shared.cobalt}" />
      </g>
      <g opacity="${pK.toFixed(3)}" stroke="${ink}" fill="none">
        <line x1="${safe.x}" y1="${horizonY}" x2="${W - safe.x}" y2="${horizonY}" stroke-width="3.5" />
        <rect x="${cx - monoW * 0.5}" y="${horizonY - monoH * rise}" width="${monoW}" height="${monoH * rise}" stroke-width="3.2" />
        <!-- Tiny solitary human silhouette (existential 0.08 scale ratio!) -->
        <g transform="translate(${cx - monoW * 1.25} ${horizonY})">
          <circle cx="0" cy="-42" r="6.5" fill="${ink}" stroke="none" />
          <polygon points="-7,-32 7,-32 10,0 -10,0" fill="${ink}" stroke="none" />
        </g>
      </g>
    `;
  } else if (motif === 'coda-equilibrium') {
    const topY = safe.top + (isVertical ? 140 : 84);
    const botY = H - safe.bottom - (isVertical ? 140 : 84);
    const leftTitle = escXml(props.leftTitle || 'THESIS');
    const leftSub = escXml(props.leftSub || '');
    const rightTitle = escXml(props.rightTitle || 'ANTITHESIS');
    const rightSub = escXml(props.rightSub || '');
    const footer = escXml(props.footer || '');
    const R = unit * 0.22;
    const gap = isVertical ? 56 : 92;

    body = `
      <clipPath id="coda-l"><rect x="0" y="0" width="${cx}" height="${H}" /></clipPath>
      <clipPath id="coda-r"><rect x="${cx}" y="0" width="${W - cx}" height="${H}" /></clipPath>

      <g style="mix-blend-mode:${blend}" opacity="${(0.88 * pO).toFixed(3)}" transform="translate(${offsets.ochre[0]} ${offsets.ochre[1]})">
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="${shared.ochre}" clip-path="url(#coda-l)" />
      </g>
      <g style="mix-blend-mode:${blend}" opacity="${(0.86 * pC).toFixed(3)}" transform="translate(${offsets.cobalt[0]} ${offsets.cobalt[1]})">
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#ht-cobalt)" clip-path="url(#coda-r)" />
      </g>

      <polygon points="${cx},${cy - 18} ${cx + 18},${cy} ${cx},${cy + 18} ${cx - 18},${cy}" fill="${paper}" opacity="${pK.toFixed(3)}" />

      <g opacity="${pK.toFixed(3)}">
        <line x1="${cx}" y1="${topY}" x2="${cx}" y2="${botY}" stroke="${ink}" stroke-width="5" />
        <polygon points="${cx},${cy - 18} ${cx + 18},${cy} ${cx},${cy + 18} ${cx - 18},${cy}" fill="none" stroke="${ink}" stroke-width="4" />
        <circle cx="${cx}" cy="${cy}" r="4.5" fill="${ink}" />

        <text x="${cx - gap}" y="${cy - 8}" text-anchor="end" fill="${ink}" font-family="Futura, Avenir Next, sans-serif" font-size="${isVertical ? 48 : 60}" font-weight="700" letter-spacing="0.06em">${leftTitle}</text>
        <text x="${cx - gap}" y="${cy + 46}" text-anchor="end" fill="${shared.vermilion}" font-family="Kohinoor Devanagari, Noto Sans Devanagari, sans-serif" font-size="${isVertical ? 34 : 38}" font-weight="600">${leftSub}</text>

        <text x="${cx + gap}" y="${cy - 8}" text-anchor="start" fill="${shared.cobalt}" font-family="Futura, Avenir Next, sans-serif" font-size="${isVertical ? 48 : 60}" font-weight="700" letter-spacing="0.06em">${rightTitle}</text>
        <text x="${cx + gap}" y="${cy + 46}" text-anchor="start" fill="${surface.inkMuted}" font-family="Kohinoor Devanagari, Noto Sans Devanagari, sans-serif" font-size="${isVertical ? 34 : 38}" font-weight="600">${rightSub}</text>

        <text x="${cx}" y="${botY + 52}" text-anchor="middle" fill="${surface.inkMuted}" font-family="Futura, Avenir Next, sans-serif" font-size="18" font-weight="600" letter-spacing="0.34em">${footer}</text>
      </g>
    `;
  }

  svgRoot.innerHTML = `
    ${buildSharedDefs(shared, tokens.risograph)}
    ${renderRegMarks(W, H, safe, ink)}
    ${body}
  `;
}

// ---------- 3-ELEMENT MODERNIST BOOK-COVER THUMBNAIL RENDERER (Topic-Agnostic) ----------
function renderBauhausThumbnail({ svgRoot, W, H, safe, tokens, surface, shared, thumb, customSvgMarkup }) {
  const ink = surface.ink;
  const paper = surface.bg;
  const blend = surface.blendMode || 'multiply';
  const offsets = tokens.risograph.drumOffsets;
  const fDisplay = attrFont(tokens.typography?.display, "Futura, Avenir Next, Arial, sans-serif");
  const fSerif = attrFont(tokens.typography?.serif, "Georgia, Baskerville, serif");
  const fDev = attrFont(tokens.typography?.devanagari, "Kohinoor Devanagari, Noto Sans Devanagari, Nirmala UI, sans-serif");

  const splitX = Math.round(W * 0.62);
  const focalX = Math.round(W * 0.72);
  const cy = Math.round(H * 0.50);
  const R = Math.round(Math.min(W, H) * 0.30);

  const lines = Array.isArray(thumb.headline)
    ? thumb.headline
    : String(thumb.headline || 'UNTITLED').split('\n');
  const subLines = [];
  if (thumb.hindi) subLines.push(String(thumb.hindi));
  if (Array.isArray(thumb.subtitle)) subLines.push(...thumb.subtitle);
  else if (thumb.subtitle) subLines.push(...String(thumb.subtitle).split('\n'));
  const epiLines = Array.isArray(thumb.epigraph)
    ? thumb.epigraph
    : (thumb.epigraph ? String(thumb.epigraph).split('\n') : []);

  const headSize = lines.some((l) => String(l).length > 12) ? 108 : 136;
  const headStep = Math.round(headSize * 0.94);
  const headlineSvg = lines
    .map(
      (ln, idx) =>
        `<text x="${safe.x - 4}" y="${378 + idx * headStep}" fill="${ink}" font-family="${fDisplay}" font-size="${headSize}" font-weight="700" letter-spacing="-0.025em">${escXml(ln)}</text>`
    )
    .join('');

  const barY = 378 + (lines.length - 1) * headStep + 26;
  const subStartY = barY + 68;
  const subtitleSvg = subLines
    .map((ln, idx) => {
      const hasDev = /[\u0900-\u097F]/.test(ln);
      const ff = hasDev ? fDev : fSerif;
      return `<text x="${safe.x}" y="${subStartY + idx * 48}" fill="${idx === 1 ? surface.accentCool : ink}" font-family="${ff}" font-size="34" font-weight="${hasDev ? '600' : '400'}" ${hasDev ? 'letter-spacing="0"' : ''}>${escXml(ln)}</text>`;
    })
    .join('');
  const epigraphSvg = epiLines
    .map(
      (ln, idx) =>
        `<text x="${safe.x}" y="${858 + idx * 36}" fill="${surface.inkMuted}" font-family="${fSerif}" font-style="italic" font-size="25">${escXml(ln)}</text>`
    )
    .join('');
  const headerText = escXml(thumb.header || thumb.series || '');
  const kickerText = escXml(thumb.kicker || '');

  svgRoot.innerHTML = `
    ${buildSharedDefs(shared, tokens.risograph)}
    ${customSvgMarkup || `
      <!-- Drum 1: Ochre monumental solar mass -->
      <g style="mix-blend-mode:${blend}" opacity="0.90" transform="translate(${offsets.ochre[0]} ${offsets.ochre[1]})">
        <circle cx="${focalX}" cy="${cy - 18}" r="${R}" fill="${shared.ochre}" />
        <rect x="${safe.x}" y="704" width="360" height="96" fill="url(#ht-ochre)" opacity="0.50" />
        <circle cx="${safe.x + 16}" cy="${safe.top + 66}" r="14" fill="${shared.ochre}" />
      </g>

      <!-- Drum 2: Vermilion focal tension wedge & headline bar -->
      <g style="mix-blend-mode:${blend}" opacity="0.88" transform="translate(${offsets.vermilion[0]} ${offsets.vermilion[1]})">
        <path d="M ${focalX} ${cy - 18} L ${focalX} ${cy - 18 - R * 0.84} A ${R * 0.84} ${R * 0.84} 0 0 1 ${focalX + R * 0.84} ${cy - 18} Z" fill="${shared.vermilion}" />
        <rect x="${splitX - 92}" y="128" width="92" height="824" fill="url(#ht-vermilion)" opacity="0.62" />
        <rect x="${safe.x}" y="${barY}" width="380" height="20" fill="${shared.vermilion}" />
      </g>

      <!-- Drum 3: Cobalt architectural monolith & halftone plane -->
      <g style="mix-blend-mode:${blend}" opacity="0.90" transform="translate(${offsets.cobalt[0]} ${offsets.cobalt[1]})">
        <rect x="${splitX}" y="128" width="${W - splitX - safe.x}" height="824" fill="url(#ht-cobalt-light)" opacity="0.46" />
        <path d="M ${focalX - R * 0.56} ${H - 128} L ${focalX - R * 0.56} ${cy + 16} A ${R * 0.56} ${R * 0.56} 0 0 1 ${focalX + R * 0.56} ${cy + 16} L ${focalX + R * 0.56} ${H - 128} Z" fill="${shared.cobalt}" opacity="0.88" />
        <path d="M ${focalX - R * 0.28} ${H - 128} L ${focalX - R * 0.28} ${cy + 78} A ${R * 0.28} ${R * 0.28} 0 0 1 ${focalX + R * 0.28} ${cy + 78} L ${focalX + R * 0.28} ${H - 128} Z" fill="${paper}" />
      </g>

      <!-- Drum 4: Key architectural linework & compass registration -->
      <g stroke="${ink}" fill="none">
        <line x1="${safe.x}" y1="128" x2="${W - safe.x}" y2="128" stroke-width="2.5" />
        <line x1="${safe.x}" y1="952" x2="${W - safe.x}" y2="952" stroke-width="2.5" />
        <line x1="${splitX}" y1="74" x2="${splitX}" y2="958" stroke-width="5" />
        <circle cx="${focalX}" cy="${cy - 18}" r="${R}" stroke-width="3.2" />
        <circle cx="${focalX}" cy="${cy - 18}" r="${R * 0.68}" stroke-width="2.0" stroke-dasharray="10 10" />
        <circle cx="${focalX}" cy="${cy - 18}" r="14" fill="${paper}" stroke-width="3.5" />
        <circle cx="${focalX}" cy="${cy - 18}" r="4.5" fill="${ink}" stroke="none" />
      </g>

      <!-- Theme Ink Swatches -->
      <g transform="translate(${W - safe.x - 134} 976)">
        <rect x="0" y="0" width="26" height="16" fill="${shared.ochre}" />
        <rect x="34" y="0" width="26" height="16" fill="${shared.vermilion}" />
        <rect x="68" y="0" width="26" height="16" fill="${shared.cobalt}" />
        <rect x="102" y="0" width="26" height="16" fill="${ink}" />
      </g>

      <!-- 3rd Element: Modernist Book-Cover Typography -->
      <g>
        ${headerText ? `<text x="${safe.x + 48}" y="102" fill="${ink}" font-family="${fDisplay}" font-size="18" font-weight="600" letter-spacing="0.24em">${headerText}</text>` : ''}
        ${kickerText ? `<text x="${safe.x}" y="250" fill="${surface.accentPrimary}" font-family="${fDisplay}" font-size="22" font-weight="700" letter-spacing="0.24em">${kickerText}</text>` : ''}
        ${headlineSvg}
        ${subtitleSvg}
        ${epigraphSvg}
      </g>
    `}
    ${renderRegMarks(W, H, safe, ink)}
  `;
}

window.StudioRenderers = window.StudioRenderers || {};
window.StudioRenderers['bauhaus-svg'] = renderBauhausSvg;
window.StudioRenderers['bauhaus-thumbnail'] = renderBauhausThumbnail;
})();
