// ============================================================================
// ATELIER VISUAL & FUNCTIONAL SMOKE TEST (Zero Extra Dependencies, ~2s)
// Usage:
//   npm run test:smoke             # Run checks + compare SSIM vs golden PNG
//   npm run test:smoke -- --update # Approve & save new golden PNG baseline
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { ROOT_DIR, detectHardwareProfile } from './hardware.mjs';
import { loadThemeTokens } from './theme.mjs';
import { resolveStoryboardCaptions } from './captions.mjs';

const UPDATE_GOLDEN = process.argv.includes('--update');
const GOLDEN_PNG = path.join(ROOT_DIR, 'design', 'smoke_golden.png');
const LATEST_PNG = path.join(ROOT_DIR, 'design', 'smoke_latest.png');

const LIB_CODE = `
return {
  badge(cx, cy, r, col) {
    api.paperCut((c) => c.arc(cx, cy, r, 0, Math.PI * 2), { fill: col, shadowX: 5, shadowY: 6 });
  }
};
`;

const SCENE_CODE = `
const { ctx, W, H, shared, surface, motion, lib } = api;
ctx.fillStyle = surface.bg;
ctx.fillRect(0, 0, W, H);

// Row 1: Actor poses + emotions + emotes + ground-lock line
const y1 = 300;
api.handLine(60, y1, W - 60, y1, { color: shared.vermilion, width: 1.5, wobble: 0, alpha: 0.65 });
const row1 = [
  ['kneel', 'sad', 'woodblock'],
  ['collapse', 'shame', 'woodblock'],
  ['celebrate', 'happy', 'woodblock'],
  ['guarded', 'cold', 'woodblock'],
  ['confront', 'angry', 'woodblock'],
  ['bow', 'serene', 'ink'],
  ['run', 'passion', 'woodblock'],
];
row1.forEach(([p, em, st], i) => {
  const x = 140 + i * 215;
  const a = api.actor(x, y1, { pose: p, emotion: em, style: st, scale: 1.3, walkPhase: p === 'run' ? 0.25 : null });
  if (p === 'collapse') api.emote(a.head.x, a.head.y - 34, 'weight', { color: shared.charcoal });
  if (p === 'guarded') api.emote(a.head.x + 26, a.head.y - 10, 'chill', { color: shared.cobalt });
});
const a1 = api.actor(1690, y1, { pose: 'embrace', emotion: 'love', facing: 1, scale: 1.3 });
const a2 = api.actor(1772, y1, { pose: 'embrace', emotion: 'love', facing: -1, scale: 1.3, accent: shared.ochre });
api.emote((a1.chest.x + a2.chest.x) * 0.5, a1.head.y - 24, 'warmth', { color: shared.vermilion });

// Row 2: Composable ink emotions + sit->stand blend + api.lib badge
const y2 = 620;
api.handLine(60, y2, W - 60, y2, { color: shared.cobalt, width: 1.5, wobble: 0, alpha: 0.65 });
['neutral', 'awe', 'curious', 'anxious', 'fear', 'defiant'].forEach((em, i) => {
  api.actor(160 + i * 200, y2, { pose: 'stand', emotion: em, style: 'ink', scale: 1.3 });
});
[0, 0.5, 1].forEach((mx, i) => {
  api.actor(1380 + i * 115, y2, { pose: 'sit', poseTo: 'stand', mix: mx, scale: 1.15 });
});
lib.badge(1785, 535, 36, shared.ochre);

// Row 3: Printcraft + Painter's 3D + Motion Kit (multi-verlet + tilted orbit)
const y3 = 960;
api.handLine(60, y3, W - 60, y3, { color: shared.charcoal, width: 1.2, wobble: 0, alpha: 0.4 });

api.halftoneFill((c) => c.arc(210, 825, 86, 0, Math.PI * 2), { color: shared.cobalt, spacing: 9, angle: 32, dotR: 2.2, alpha: 0.72 });
api.woodcutShade((c) => c.rect(345, 750, 140, 150), { color: shared.charcoal, angle: -35, step: 7, cross: true, alpha: 0.6 });

const s3 = api.space3d({ camZ: 460, cx: 710, cy: 830, pitch: 0.25 });
s3.stairs(6, 105, 115, 145, { rot: [0, 0.55, 0], shade: 'woodcut', fill: shared.parchment, stroke: shared.charcoal });

const orbs = motion.orbitalSystem(1110, 830, [
  { rx: 105, ry: 46, speed: 1, phase: 0.6, size: 7, color: shared.cobalt },
  { rx: 64, ry: 30, speed: 1.5, phase: 2.3, size: 6, color: shared.ochre },
], { tilt: 0.42, orbitColor: shared.charcoal });
for (const o of orbs) {
  ctx.strokeStyle = shared.vermilion;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(o.x, o.y, 13, 0, Math.PI * 2);
  ctx.stroke();
}

// Two default-key verletRibbons must remain distinct (no simCache collision)
const rA = motion.verletRibbon(() => [1410, 745], { nodes: 8, segLen: 18, color: shared.vermilion, width: 3.5 });
const rB = motion.verletRibbon(() => [1520, 745], { nodes: 8, segLen: 18, color: shared.cobalt, width: 3.5 });
if (Math.abs(rA[0][0] - rB[0][0]) < 50) throw new Error('verletRibbon default key collision!');

api.signalArc(1610, 890, 1810, 770, { curve: -0.25, color: shared.cobalt, pulseColor: shared.vermilion });
`;

function computeSsim(imgA, imgB) {
  const out = execFileSync(
    'ffmpeg',
    ['-i', imgA, '-i', imgB, '-lavfi', 'ssim=stats_file=-', '-f', 'null', '-'],
    { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const m = out.match(/All:([0-9.]+)/);
  return m ? parseFloat(m[1]) : NaN;
}

async function main() {
  // 1. Unit-check auto-caption binding
  const mockTimeline = {
    words: [
      { word: 'The', start: 0.2, end: 0.4 },
      { word: 'illusion', start: 0.4, end: 0.9 },
      { word: 'of', start: 0.9, end: 1.1 },
      { word: 'morality.', start: 1.1, end: 1.7 },
      { word: 'सत्य', start: 2.4, end: 2.9 },
      { word: 'अंदर', start: 2.9, end: 3.4 },
      { word: 'है।', start: 3.4, end: 3.9 },
    ],
  };
  const resolved = resolveStoryboardCaptions({
    subtitles: { enabled: true, style: 'kinetic', autoFromTimeline: true, accentWords: ['morality'] },
    scenes: [
      { id: 's01', start: 0, end: 5, renderer: 'custom-js' },
      { id: 's02', start: 5, end: 8, renderer: 'custom-js', captions: [] },
    ],
  }, mockTimeline);
  if (resolved.scenes[0].captions.length !== 2) throw new Error('Auto-caption phrase split failed');
  if (resolved.scenes[0].captions[0].words[3].accent !== 'primary') throw new Error('Auto-caption accent matching failed');
  if (resolved.scenes[1].captions.length !== 0) throw new Error('Explicit empty captions [] should stay empty');

  // 2. Headless Chrome render + performance + zero-error check
  const hw = detectHardwareProfile();
  if (!hw.chromePath) throw new Error('Chrome not found for smoke test.');
  const { tokens } = loadThemeTokens('bauhaus-risograph');

  const browser = await puppeteer.launch({
    executablePath: hw.chromePath,
    headless: 'new',
    pipe: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1920,1080'],
  });

  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(ROOT_DIR, 'engine', 'stage.html')).href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__STAGE_READY__ === true);

    const payload = {
      storyboard: {
        project: 'smoke',
        format: '16:9',
        subtitles: { enabled: false, style: 'none' },
        thumbnail: { surface: 'charcoal', customJs: 'thumb.js' },
        scenes: [
          { id: 's01', start: 0, end: 5, renderer: 'custom-js', customJs: 's01.js', surface: 'parchment', transition: 'cut', props: { hideProgress: true }, captions: [] },
          { id: 's02', start: 5, end: 8, renderer: 'editorial-type', surface: 'charcoal', props: { layout: 'editorial-split', index: 'I', headline: 'SMOKE TEST', hindi: 'परीक्षण' }, captions: [] },
        ],
      },
      tokens,
      width: 1920,
      height: 1080,
      formatKey: '16:9',
      totalDuration: 8,
      rms30fps: [], tone30fps: [], stillness30fps: [],
      particleScale: 1,
      customSvgs: {},
      customJsMap: {
        's01.js': SCENE_CODE,
        'thumb.js': 'if (typeof api.tone !== "number" || typeof api.stillness !== "number") throw new Error("thumb missing tone/stillness"); api.lib.badge(960, 540, 120, api.shared.ochre);',
      },
      customLibCode: LIB_CODE,
      assets: {},
    };

    await page.evaluate(async (ctx) => {
      window.initStudio(ctx);
      await document.fonts.ready;
      window.renderFrame(6.5, 's02'); // editorial-type + Devanagari check
      window.renderThumbnail();       // thumbnail + lastSceneId reset check
      window.renderFrame(2.0, 's01'); // custom-js sheet check
    }, payload);

    await page.screenshot({ path: LATEST_PNG, type: 'png' });

    const benchMs = await page.evaluate(() => {
      const t0 = performance.now();
      for (let i = 0; i < 30; i++) window.renderFrame(0.5 + i * 0.033, 's01');
      return +(performance.now() - t0).toFixed(1);
    });

    if (errors.length) {
      throw new Error(`Stage pageerrors during smoke test:\n  - ${errors.join('\n  - ')}`);
    }

    if (UPDATE_GOLDEN || !fs.existsSync(GOLDEN_PNG)) {
      fs.copyFileSync(LATEST_PNG, GOLDEN_PNG);
      console.log(`SMOKE PASS | Saved golden baseline -> ${path.relative(ROOT_DIR, GOLDEN_PNG)} | 30 frames in ${benchMs}ms (${(benchMs / 30).toFixed(2)}ms/frame)`);
      return;
    }

    const ssim = computeSsim(LATEST_PNG, GOLDEN_PNG);
    if (!Number.isFinite(ssim) || ssim < 0.995) {
      throw new Error(`Visual regression detected! SSIM=${ssim} (< 0.995). Inspect design/smoke_latest.png vs design/smoke_golden.png (or run with --update if intentional).`);
    }
    console.log(`SMOKE PASS | SSIM=${ssim.toFixed(5)} (>= 0.995) | 30 frames in ${benchMs}ms (${(benchMs / 30).toFixed(2)}ms/frame)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
