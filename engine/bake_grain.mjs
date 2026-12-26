import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { ROOT_DIR, findChromeExecutable } from './hardware.mjs';

const GRAIN_DIR = path.join(ROOT_DIR, 'design', 'grain');

function buildGrainHtml(seed) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><style>*{margin:0;padding:0}html,body{width:960px;height:540px;overflow:hidden;background:#808080}</style></head>
<body>
<canvas id="c" width="960" height="540"></canvas>
<script>
const W = 960, H = 540;
const c = document.getElementById('c');
const ctx = c.getContext('2d');
const img = ctx.createImageData(W, H);
const d = img.data;
let s = ${seed} >>> 0;
const rand = () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296; };

// Neutral 128 mid-gray overlay map: fine archival cotton-paper tooth + subtle risograph stochastic grain
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const weave = (Math.sin(x * 1.15) * 0.5 + Math.sin(y * 1.15) * 0.5) * 7;
    const n1 = (rand() - 0.5) * 56;
    const n2 = (rand() - 0.5) * 28;
    const v = Math.max(0, Math.min(255, Math.round(128 + weave + n1 + n2)));
    const idx = (y * W + x) * 4;
    d[idx] = v;
    d[idx + 1] = Math.max(0, v - 1);
    d[idx + 2] = Math.max(0, v - 3);
    d[idx + 3] = 255;
  }
}
ctx.putImageData(img, 0, 0);

// Delicate recycled cotton paper pulp fibers & micro flecks (gives tactile book-cover authenticity)
for (let i = 0; i < 120; i++) {
  const x = rand() * W, y = rand() * H;
  const len = 3 + rand() * 11;
  const ang = rand() * Math.PI * 2;
  ctx.strokeStyle = rand() < 0.65 ? 'rgba(65, 55, 42, 0.24)' : 'rgba(215, 200, 175, 0.20)';
  ctx.lineWidth = 0.6 + rand() * 0.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + Math.cos(ang)*len*0.5 + (rand()-0.5)*3, y + Math.sin(ang)*len*0.5, x + Math.cos(ang)*len, y + Math.sin(ang)*len);
  ctx.stroke();
}
for (let i = 0; i < 180; i++) {
  ctx.fillStyle = rand() < 0.7 ? 'rgba(52, 44, 34, 0.28)' : 'rgba(220, 208, 188, 0.22)';
  ctx.beginPath();
  ctx.arc(rand() * W, rand() * H, 0.4 + rand() * 0.9, 0, Math.PI * 2);
  ctx.fill();
}
window.__GRAIN_DONE__ = true;
</script>
</body></html>`;
}

export async function bakeGrainAssets(force = false) {
  fs.mkdirSync(GRAIN_DIR, { recursive: true });
  const loopFile = path.join(GRAIN_DIR, 'archival_grain_12fps.mp4');
  if (!force && fs.existsSync(loopFile)) {
    return loopFile;
  }

  const chromePath = findChromeExecutable();
  if (!chromePath) throw new Error('Chrome/Chromium not found. Set CHROME_PATH or install Chrome.');

  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    pipe: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 });
    const seeds = [192301, 192302, 192303, 192304, 192305, 192306];
    for (let i = 0; i < seeds.length; i++) {
      await page.setContent(buildGrainHtml(seeds[i]));
      await page.waitForFunction(() => window.__GRAIN_DONE__ === true);
      await page.screenshot({ path: path.join(GRAIN_DIR, `grain_${i}.png`), type: 'png' });
    }
  } finally {
    await browser.close();
  }

  // Encode a tiny 0.5-second (6 frames @ 12fps) lossless-looking grain loop for ultra-fast FFmpeg overlay
  execFileSync('ffmpeg', [
    '-y', '-v', 'warning',
    '-framerate', '12',
    '-i', path.join(GRAIN_DIR, 'grain_%d.png'),
    '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p',
    loopFile,
  ]);
  console.log(`Baked reusable archival paper/film grain loop -> ${loopFile}`);
  return loopFile;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  bakeGrainAssets(process.argv.includes('--force')).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
