// ============================================================================
// SWISS & MODERNIST EDITORIAL POSTER RENDERER (v3.0 — 4 Distinct Layouts)
// Layouts: "monument" | "editorial-split" | "vertical-spine" | "bleed-crop"
// Prevents repetitive centered chapter slides; pairs English + Devanagari
// ============================================================================

(function() {
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
// Escape HTML entities and protect Devanagari shirorekha top-bar & matras from Latin letter-spacing / uppercase transforms
const escHtml = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const fmtText = (s) =>
  escHtml(s).replace(
    /([\u0900-\u097F][\u0900-\u097F\s।॥]*)/g,
    '<span style="font-family:var(--font-devanagari);letter-spacing:0;text-transform:none;">$1</span>'
  );

function renderEditorialType({
  htmlRoot, W, H, safe, scale = 1, tokens, surface, shared, scene, t, progress,
}) {
  const props = scene.props || {};
  const isVertical = H > W;
  const sc = scale || 1;
  const px = (n) => Math.round(n * sc);
  const safeRight = safe.right ?? safe.x;
  const p1 = easeOutCubic(clamp(t / 0.45));
  const p2 = easeOutCubic(clamp((t - 0.12) / 0.50));
  const p3 = easeOutCubic(clamp((t - 0.26) / 0.52));

  const layout = props.layout || 'monument';
  const kicker = fmtText(props.kicker || '');
  const headline = fmtText(props.headline || '');
  const hindi = fmtText(props.hindi || '');
  const citation = fmtText(props.citation || '');
  const indexNum = escHtml(props.index || '');

  // Gentle optical camera drift so editorial posters feel alive, never frozen slides
  const driftX = (progress - 0.5) * 14 * sc;
  const driftScale = 1 + progress * 0.025;

  if (layout === 'editorial-split') {
    const numSize = px(isVertical ? 200 : 280);
    const headSize = px(isVertical ? 68 : 88);
    htmlRoot.innerHTML = `
      <div style="
        position:absolute; inset:0;
        display:flex; flex-direction:${isVertical ? 'column' : 'row'};
        align-items:center; justify-content:center;
        padding:${safe.top}px ${safeRight}px ${safe.bottom}px ${safe.x}px;
        gap:${px(isVertical ? 36 : 64)}px;
        transform:scale(${driftScale.toFixed(4)});
      ">
        <div style="
          flex:${isVertical ? '0 0 auto' : '0 0 34%'};
          display:flex; flex-direction:column; align-items:${isVertical ? 'center' : 'flex-end'};
          justify-content:center; text-align:${isVertical ? 'center' : 'right'};
          opacity:${p1.toFixed(3)}; transform:translateX(${((1 - p1) * -22 * sc).toFixed(1)}px);
        ">
          ${indexNum ? `
            <div style="
              font-family:var(--font-display); font-size:${numSize}px; font-weight:700;
              line-height:0.86; letter-spacing:-0.05em; color:${surface.accentPrimary};
              opacity:0.92;
            ">${indexNum}</div>
          ` : ''}
          ${hindi ? `
            <div style="
              font-family:var(--font-devanagari); font-size:${px(isVertical ? 30 : 32)}px;
              font-weight:500; color:${surface.inkMuted}; margin-top:${px(16)}px;
            ">${hindi}</div>
          ` : ''}
        </div>

        <div style="
          width:${isVertical ? Math.round(380 * sc * p2) + 'px' : Math.max(1, px(2)) + 'px'};
          height:${isVertical ? Math.max(1, px(2)) + 'px' : Math.round(320 * sc * p2) + 'px'};
          background:${surface.ink}; opacity:${(0.75 * p2).toFixed(3)};
        "></div>

        <div style="
          flex:1; display:flex; flex-direction:column;
          align-items:${isVertical ? 'center' : 'flex-start'};
          text-align:${isVertical ? 'center' : 'left'};
          opacity:${p2.toFixed(3)}; transform:translateX(${((1 - p2) * 24 * sc).toFixed(1)}px);
        ">
          ${kicker ? `
            <div style="
              font-family:var(--font-display); font-size:${px(18)}px; font-weight:700;
              letter-spacing:0.28em; text-transform:uppercase;
              color:${surface.accentCool}; margin-bottom:${px(20)}px;
            ">${kicker}</div>
          ` : ''}
          <div style="
            font-family:var(--font-serif); font-size:${headSize}px; font-weight:400;
            line-height:1.05; letter-spacing:0.06em; text-transform:uppercase;
            color:${surface.ink}; max-width:${px(900)}px;
          ">${headline}</div>
          ${citation ? `
            <div style="
              font-family:var(--font-serif); font-style:italic; font-size:${px(26)}px;
              color:${surface.inkMuted}; margin-top:${px(26)}px; opacity:${p3.toFixed(3)};
            ">${citation}</div>
          ` : ''}
        </div>
      </div>
    `;
    return;
  }

  if (layout === 'vertical-spine') {
    const headSize = px(isVertical ? 72 : 102);
    const barW = px(isVertical ? 14 : 18);
    const spineH = Math.round((isVertical ? H * 0.56 : H * 0.64) * p1);
    htmlRoot.innerHTML = `
      <div style="
        position:absolute; inset:0;
        padding:${safe.top}px ${safeRight}px ${safe.bottom}px ${safe.x}px;
        transform:translateX(${driftX.toFixed(1)}px);
      ">
        <div style="
          position:absolute; left:${isVertical ? safe.x : Math.round(W * 0.16)}px; top:${safe.top}px;
          width:${barW}px; height:${spineH}px;
          background:${surface.accentPrimary};
        "></div>
        <div style="
          position:absolute; left:${isVertical ? safe.x + px(28) : Math.round(W * 0.16) + px(34)}px; top:${safe.top}px;
          width:${Math.max(1, px(2))}px; height:${Math.round(spineH * 0.82)}px;
          background:${surface.ink}; opacity:0.55;
        "></div>

        <div style="
          position:absolute;
          left:${isVertical ? safe.x + px(54) : Math.round(W * 0.22)}px;
          right:${safeRight}px;
          top:${Math.round(H * 0.23)}px;
          text-align:left;
        ">
          ${indexNum ? `
            <div style="
              font-family:var(--font-display); font-size:${px(isVertical ? 54 : 62)}px; font-weight:700;
              line-height:0.95; letter-spacing:-0.03em; color:${surface.accentPrimary};
              margin-bottom:${px(12)}px; opacity:${(0.94 * p1).toFixed(3)};
            ">${indexNum}</div>
          ` : ''}
          ${kicker ? `
            <div style="
              font-family:var(--font-display); font-size:${px(18)}px; font-weight:700;
              letter-spacing:0.32em; text-transform:uppercase;
              color:${surface.inkMuted}; margin-bottom:${px(24)}px; opacity:${p1.toFixed(3)};
            ">${kicker}</div>
          ` : ''}
          <div style="
            font-family:var(--font-display); font-size:${headSize}px; font-weight:700;
            line-height:0.98; letter-spacing:-0.01em; text-transform:uppercase;
            color:${surface.ink}; max-width:${px(1120)}px;
            opacity:${p2.toFixed(3)}; transform:translateY(${((1 - p2) * 22 * sc).toFixed(1)}px);
          ">${headline}</div>
          ${hindi ? `
            <div style="
              font-family:var(--font-devanagari); font-size:${px(34)}px; font-weight:500;
              color:${surface.accentPrimary}; margin-top:${px(26)}px; opacity:${p3.toFixed(3)};
            ">${hindi}</div>
          ` : ''}
          ${citation ? `
            <div style="
              font-family:var(--font-serif); font-style:italic; font-size:${px(25)}px;
              color:${surface.inkMuted}; margin-top:${px(16)}px; opacity:${p3.toFixed(3)};
            ">${citation}</div>
          ` : ''}
        </div>
      </div>
    `;
    return;
  }

  if (layout === 'bleed-crop') {
    const giantSize = px(isVertical ? 148 : 206);
    const headSize = px(isVertical ? 60 : 74);
    htmlRoot.innerHTML = `
      <div style="position:absolute; inset:0; overflow:hidden;">
        <div style="
          position:absolute; left:${px(-24)}px; top:${Math.round(H * 0.08)}px;
          font-family:var(--font-display); font-size:${giantSize}px; font-weight:800;
          line-height:0.84; letter-spacing:-0.04em; text-transform:uppercase;
          color:${surface.ink}; opacity:${(0.085 * p1).toFixed(3)};
          white-space:nowrap; transform:translateX(${(-progress * 38 * sc).toFixed(1)}px);
        ">${headline}</div>

        <div style="
          position:absolute;
          left:${safe.x + px(20)}px; right:${safeRight}px;
          top:${Math.round(H * 0.30)}px;
          display:flex; flex-direction:column; align-items:flex-start; text-align:left;
        ">
          ${indexNum ? `
            <div style="
              font-family:var(--font-display); font-size:${px(isVertical ? 50 : 58)}px; font-weight:700;
              line-height:0.95; letter-spacing:-0.03em; color:${surface.accentPrimary};
              margin-bottom:${px(10)}px; opacity:${(0.94 * p1).toFixed(3)};
            ">${indexNum}</div>
          ` : ''}
          ${kicker ? `
            <div style="
              font-family:var(--font-display); font-size:${px(18)}px; font-weight:700;
              letter-spacing:0.32em; text-transform:uppercase;
              color:${surface.accentPrimary}; margin-bottom:${px(18)}px; opacity:${p1.toFixed(3)};
            ">${kicker}</div>
          ` : ''}
          <div style="
            font-family:var(--font-serif); font-size:${headSize}px; font-weight:400;
            line-height:1.08; letter-spacing:0.08em; text-transform:uppercase;
            color:${surface.ink}; max-width:${px(1180)}px;
            opacity:${p2.toFixed(3)}; transform:translateY(${((1 - p2) * 18 * sc).toFixed(1)}px);
          ">${headline}</div>
          <div style="
            width:${Math.round(420 * sc * p2)}px; height:${Math.max(2, px(4))}px; margin-top:${px(26)}px;
            background:${surface.accentPrimary}; opacity:${p2.toFixed(3)};
          "></div>
          ${hindi || citation ? `
            <div style="
              display:flex; gap:${px(24)}px; align-items:baseline; margin-top:${px(24)}px; opacity:${p3.toFixed(3)};
            ">
              ${hindi ? `<span style="font-family:var(--font-devanagari); font-size:${px(32)}px; color:${surface.ink};">${hindi}</span>` : ''}
              ${citation ? `<span style="font-family:var(--font-serif); font-style:italic; font-size:${px(24)}px; color:${surface.inkMuted};">${citation}</span>` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
    return;
  }

  // Default: "monument" (refined centered classic book plate with subtle optical drift)
  const headlineSize = px(isVertical ? 82 : 114);
  const ruleW = Math.round((isVertical ? 400 : 520) * sc * p2);

  htmlRoot.innerHTML = `
    <div style="
      position:absolute; inset:0;
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      padding: ${safe.top}px ${safeRight}px ${safe.bottom}px ${safe.x}px;
      text-align:center;
      transform:scale(${driftScale.toFixed(4)});
    ">
      ${indexNum ? `
        <div style="
          position:absolute;
          font-family:var(--font-display);
          font-size:${px(isVertical ? 320 : 380)}px;
          font-weight:700;
          color:${surface.ink};
          opacity:0.06;
          letter-spacing:-0.04em;
          transform:translateY(${px(-24)}px);
          user-select:none;
        ">${indexNum}</div>
        <div style="
          font-family:var(--font-display);
          font-size:${px(isVertical ? 48 : 54)}px;
          font-weight:700;
          line-height:0.95;
          letter-spacing:-0.02em;
          color:${surface.accentPrimary};
          margin-bottom:${px(12)}px;
          opacity:${(0.94 * p1).toFixed(3)};
          transform:translateY(${((1 - p1) * 12 * sc).toFixed(1)}px);
        ">${indexNum}</div>
      ` : ''}

      ${kicker ? `
        <div style="
          font-family:var(--font-display);
          font-size:${px(isVertical ? 22 : 19)}px;
          font-weight:700;
          letter-spacing:0.32em;
          text-transform:uppercase;
          color:${surface.accentPrimary};
          margin-bottom:${px(22)}px;
          opacity:${p1.toFixed(3)};
          transform:translateY(${((1 - p1) * 14 * sc).toFixed(1)}px);
        ">${kicker}</div>
      ` : ''}

      ${hindi ? `
        <div style="
          font-family:var(--font-devanagari);
          font-size:${px(isVertical ? 36 : 34)}px;
          font-weight:500;
          color:${surface.inkMuted};
          margin-bottom:${px(18)}px;
          opacity:${p1.toFixed(3)};
          transform:translateY(${((1 - p1) * 16 * sc).toFixed(1)}px);
        ">${hindi}</div>
      ` : ''}

      <div style="
        font-family:var(--font-serif);
        font-size:${headlineSize}px;
        font-weight:400;
        line-height:1.06;
        letter-spacing:${(0.18 - 0.06 * p2).toFixed(3)}em;
        padding-left:${(0.18 - 0.06 * p2).toFixed(3)}em;
        text-transform:uppercase;
        color:${surface.ink};
        opacity:${p2.toFixed(3)};
        transform:translateY(${((1 - p2) * 20 * sc).toFixed(1)}px);
      ">${headline}</div>

      <div style="
        width:${ruleW}px;
        height:${Math.max(2, px(3))}px;
        margin-top:${px(30)}px;
        background:linear-gradient(90deg, ${shared.ochre}, ${shared.vermilion}, ${shared.cobalt});
        opacity:${p2.toFixed(3)};
      "></div>

      ${citation ? `
        <div style="
          font-family:var(--font-serif);
          font-style:italic;
          font-size:${px(isVertical ? 28 : 25)}px;
          color:${surface.inkMuted};
          margin-top:${px(24)}px;
          max-width:${px(780)}px;
          opacity:${p3.toFixed(3)};
          transform:translateY(${((1 - p3) * 12 * sc).toFixed(1)}px);
        ">${citation}</div>
      ` : ''}
    </div>
  `;
}

window.StudioRenderers = window.StudioRenderers || {};
window.StudioRenderers['editorial-type'] = renderEditorialType;
})();
