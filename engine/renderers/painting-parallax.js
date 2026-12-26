// ============================================================================
// CLASSICAL PAINTING / RARE AI IMAGE + 2.5D PARALLAX RENDERER
// Shares exact channel palette, typography, and final FFmpeg grain pass
// ============================================================================

(function() {
const lerp = (a, b, t) => a + (b - a) * t;
const escHtml = (s) =>
  String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function renderPaintingParallax({
  htmlRoot, W, H, safe, scale = 1, tokens, surface, scene, progress, energy, assets,
}) {
  const props = scene.props || {};
  const src = props.image ? (assets[props.image] || props.image) : '';
  const scaleStart = props.scaleStart ?? 1.03;
  const scaleEnd = props.scaleEnd ?? 1.11;
  const panX = lerp(props.panXStart ?? 0, props.panXEnd ?? 0, progress);
  const panY = lerp(props.panYStart ?? 14, props.panYEnd ?? -14, progress);
  const sc = lerp(scaleStart, scaleEnd, progress);
  const bright = 0.92 + energy * 0.08;
  const titleSize = Math.round(44 * (scale || 1));

  htmlRoot.innerHTML = `
    <div style="position:absolute; inset:0; overflow:hidden; background:${surface.bg};">
      ${src ? `
        <img src="${escHtml(src)}" style="
          position:absolute; inset:0; width:100%; height:100%; object-fit:cover;
          transform:translate3d(${panX.toFixed(2)}px, ${panY.toFixed(2)}px, 0) scale(${sc.toFixed(4)});
          filter:brightness(${bright.toFixed(3)}) contrast(1.06);
        " />
      ` : ''}
      <!-- Unified editorial scrim ensuring identical subtitle & masthead legibility -->
      <div style="
        position:absolute; inset:0;
        background:linear-gradient(180deg,
          rgba(16,14,12,0.78) 0%,
          rgba(16,14,12,0.12) 24%,
          rgba(16,14,12,0.06) 58%,
          rgba(16,14,12,0.88) 88%,
          rgba(16,14,12,0.96) 100%);
      "></div>
      ${props.captionTitle ? `
        <div style="
          position:absolute; left:${safe.x}px; top:${safe.top + Math.round(88 * (scale || 1))}px;
          font-family:var(--font-serif);
          font-size:${titleSize}px; letter-spacing:0.12em; text-transform:uppercase;
          color:${surface.ink};
        ">${escHtml(props.captionTitle)}</div>
      ` : ''}
    </div>
  `;
}

window.StudioRenderers = window.StudioRenderers || {};
window.StudioRenderers['painting-parallax'] = renderPaintingParallax;
})();
