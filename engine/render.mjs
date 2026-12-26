import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { ROOT_DIR, detectHardwareProfile } from './hardware.mjs';
import { loadThemeTokens } from './theme.mjs';
import { validateStoryboard } from './validate_storyboard.mjs';
import { bakeGrainAssets } from './bake_grain.mjs';
import { resolveStoryboardCaptions } from './captions.mjs';

const STAGE_URL = pathToFileURL(path.join(ROOT_DIR, 'engine', 'stage.html')).href;

function parseArgs(argv) {
  const opts = {
    project: null,
    mode: 'final', // preview | draft | final | gif | still
    format: null,  // optional override: 16:9 | 9:16 | 1:1
    theme: null,   // optional override: theme id under themes/
    scene: null,   // optional single scene id (for --scene re-render, --mode gif, or --mode still)
    at: 0.62,      // normalized scene progress [0..1] for --mode still
    gifFps: 12,    // tactile hand-printed loop fps for --mode gif
    gifWidth: 720, // crisp web-ready width for --mode gif (~60-75% smaller LZW)
    keepSubs: false, // standalone GIFs hide subtitles by default unless --keep-subs
    motion: false, // --motion outputs a 3-frame (18%/55%/88%) strip per custom-js scene during preview
    thumbnail: false,
    force: false,
    tier: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--project' || a === '-p') opts.project = argv[++i];
    else if (a === '--mode' || a === '-m') opts.mode = argv[++i];
    else if (a === '--format' || a === '-f') opts.format = argv[++i];
    else if (a === '--theme') opts.theme = argv[++i];
    else if (a === '--scene' || a === '-s') opts.scene = argv[++i];
    else if (a === '--at') opts.at = parseFloat(argv[++i]);
    else if (a === '--gif-fps') opts.gifFps = parseInt(argv[++i], 10);
    else if (a === '--gif-width') opts.gifWidth = parseInt(argv[++i], 10);
    else if (a === '--keep-subs') opts.keepSubs = true;
    else if (a === '--no-subs') opts.keepSubs = false;
    else if (a === '--motion' || a === '--strip') opts.motion = true;
    else if (a === '--tier') opts.tier = argv[++i];
    else if (a === '--thumbnail') opts.thumbnail = true;
    else if (a === '--force') opts.force = true;
    else if (!a.startsWith('-')) opts.project = a;
  }
  return opts;
}

function sha8(obj) {
  return crypto.createHash('sha256').update(JSON.stringify(obj)).digest('hex').slice(0, 10);
}

function probeStreams(mp4Path) {
  const raw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', mp4Path],
    { encoding: 'utf-8' }
  );
  return JSON.parse(raw);
}

function loadProjectAssets(projectDir, storyboard) {
  const customSvgs = {};
  const customJsMap = {};
  const assets = {};
  const allCustomSvgs = new Set();
  const allCustomJs = new Set();
  if (storyboard.thumbnail?.customSvg) allCustomSvgs.add(storyboard.thumbnail.customSvg);
  if (storyboard.thumbnail?.customJs) allCustomJs.add(storyboard.thumbnail.customJs);
  for (const s of storyboard.scenes) {
    if (s.customSvg) allCustomSvgs.add(s.customSvg);
    if (s.customJs) allCustomJs.add(s.customJs);
    if (s.props?.image) {
      const abs = path.resolve(projectDir, s.props.image);
      if (fs.existsSync(abs)) assets[s.props.image] = pathToFileURL(abs).href;
    }
  }
  for (const rel of allCustomSvgs) {
    const abs = path.resolve(projectDir, rel);
    if (fs.existsSync(abs)) customSvgs[rel] = fs.readFileSync(abs, 'utf-8');
  }
  for (const rel of allCustomJs) {
    const abs = path.resolve(projectDir, rel);
    if (fs.existsSync(abs)) customJsMap[rel] = fs.readFileSync(abs, 'utf-8');
  }
  const libAbs = path.join(projectDir, 'custom', '_lib.js');
  const customLibCode = fs.existsSync(libAbs) ? fs.readFileSync(libAbs, 'utf-8') : '';
  return { customSvgs, customJsMap, customLibCode, assets };
}

async function openStagePage(browser, contextPayload) {
  const page = await browser.newPage();
  page.on('pageerror', (err) => console.error('[Stage PageError]', err.message));
  await page.setViewport({
    width: contextPayload.width,
    height: contextPayload.height,
    deviceScaleFactor: 1,
  });
  await page.goto(STAGE_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__STAGE_READY__ === true);
  await page.evaluate(async (ctx) => {
    window.initStudio(ctx);
    await document.fonts.ready;
  }, contextPayload);
  const cdp = await page.createCDPSession();
  return { page, cdp };
}

async function renderSceneSegment(worker, scene, startFrame, endFrame, fps, outClip, captureFormat, jpegQuality, fadeOpts = {}) {
  const { page, cdp } = worker;
  const total = endFrame - startFrame;
  const vcodec = captureFormat === 'jpeg' ? 'mjpeg' : 'png';

  const vfParts = [];
  if (fadeOpts.fadeInSec > 0 && total > 8) {
    vfParts.push(`fade=t=in:st=0:d=${fadeOpts.fadeInSec.toFixed(2)}`);
  }
  if (fadeOpts.fadeOutSec > 0 && total > 8) {
    const durSec = total / fps;
    const st = Math.max(0, durSec - fadeOpts.fadeOutSec);
    vfParts.push(`fade=t=out:st=${st.toFixed(2)}:d=${fadeOpts.fadeOutSec.toFixed(2)}`);
  }

  const ffArgs = [
    '-y', '-v', 'error',
    '-f', 'image2pipe',
    '-vcodec', vcodec,
    '-framerate', String(fps),
    ...(captureFormat === 'jpeg' ? ['-color_range', 'pc'] : []),
    '-i', 'pipe:0',
  ];
  if (vfParts.length) ffArgs.push('-vf', vfParts.join(','));
  ffArgs.push(
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '15',
    '-pix_fmt', 'yuv420p',
    outClip
  );

  const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });

  const ffDone = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg clip ${scene.id} exit ${code}`))));
  });

  try {
    for (let f = startFrame; f < endFrame; f++) {
      const globalT = f / fps;
      await page.evaluate(
        ({ t, id }) => window.renderFrame(t, id),
        { t: globalT, id: scene.id }
      );
      const shotParams =
        captureFormat === 'jpeg'
          ? { format: 'jpeg', quality: jpegQuality }
          : { format: 'png' };
      const { data } = await cdp.send('Page.captureScreenshot', shotParams);
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }
    }
    ff.stdin.end();
    await ffDone;
  } catch (err) {
    try { ff.stdin.end(); } catch {}
    try { ff.kill('SIGKILL'); } catch {}
    throw err;
  }
  return total;
}

function normalizeExternalClip(srcClip, outClip, width, height, fps, durationSec) {
  execFileSync('ffmpeg', [
    '-y', '-v', 'error',
    '-i', srcClip,
    '-t', String(durationSec),
    '-vf', `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=${fps}`,
    '-an',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', '-pix_fmt', 'yuv420p',
    outClip,
  ]);
}

async function runThumbnail(browser, projectDir, storyboard, tokens, grainLoop, customSvgs, customJsMap, customLibCode, assets) {
  const outDir = path.join(projectDir, 'output');
  const buildDir = path.join(projectDir, 'build');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(buildDir, { recursive: true });
  const rawPng = path.join(buildDir, 'thumb_raw.png');
  const finalPng = path.join(outDir, `${storyboard.project}_thumbnail.png`);

  const ctx = {
    storyboard,
    tokens,
    width: 1920,
    height: 1080,
    formatKey: '16:9',
    totalDuration: 1,
    rms30fps: [],
    particleScale: 1,
    customSvgs,
    customJsMap,
    customLibCode,
    assets,
  };
  const { page } = await openStagePage(browser, ctx);
  await page.evaluate(() => window.renderThumbnail());
  await page.screenshot({ path: rawPng, type: 'png' });
  await page.close();

  // Apply unified archival grain + vignette and Lanczos-supersample 1920x1080 -> YouTube native 1280x720 (<2MB limit!)
  const grainFrame = path.join(ROOT_DIR, 'design', 'grain', 'grain_0.png');
  if (fs.existsSync(grainFrame)) {
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', rawPng,
      '-i', grainFrame,
      '-filter_complex',
      '[1:v]scale=1920:1080:flags=bicubic[g];[0:v][g]blend=all_mode=overlay:all_opacity=0.22,vignette=PI/9,scale=1280:720:flags=lanczos[out]',
      '-map', '[out]',
      '-compression_level', '9',
      '-frames:v', '1',
      '-update', '1',
      finalPng,
    ]);
  } else {
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', rawPng,
      '-vf', 'scale=1280:720:flags=lanczos',
      '-compression_level', '9',
      '-frames:v', '1',
      '-update', '1',
      finalPng,
    ]);
  }

  // Hard YouTube 2.0 MB safety guard: if a dense PNG still exceeds 1.95 MB, also emit crisp <2MB JPEG
  const pngBytes = fs.statSync(finalPng).size;
  let ytNote = `${(pngBytes / 1024).toFixed(0)} KB, 1280x720, YouTube <2MB OK`;
  if (pngBytes > 1950000) {
    const fallbackJpg = path.join(outDir, `${storyboard.project}_thumbnail.jpg`);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', finalPng,
      '-q:v', '2',
      '-frames:v', '1',
      '-update', '1',
      fallbackJpg,
    ]);
    const jpgBytes = fs.statSync(fallbackJpg).size;
    ytNote = `PNG ${(pngBytes / 1024).toFixed(0)} KB > 1.95MB; YouTube-ready JPG -> ${fallbackJpg} (${(jpgBytes / 1024).toFixed(0)} KB)`;
  }

  // Always emit a 320x180 mobile-feed preview for mandatory YouTube squint-test inspection
  const mobilePng = path.join(buildDir, 'thumb_320px.png');
  execFileSync('ffmpeg', [
    '-y', '-v', 'error',
    '-i', finalPng,
    '-vf', 'scale=320:180:flags=lanczos',
    '-frames:v', '1',
    '-update', '1',
    mobilePng,
  ]);
  console.log(`Thumbnail rendered -> ${finalPng} (${ytNote} | mobile preview -> ${mobilePng})`);
}

async function runPreviewContactSheet(browser, projectDir, storyboard, contextPayload, formatTag, motion = false, sceneFilter = null) {
  const outDir = path.join(projectDir, 'output');
  const buildDir = path.join(projectDir, 'build');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(buildDir, { recursive: true });

  const { page } = await openStagePage(browser, contextPayload);

  if (motion) {
    // 3-frame motion progression strip (18% arrival / 55% hold / 88% late-beat) for custom-js scenes (supports comma-separated --scene s02,s05,s16!)
    const sceneSet = sceneFilter
      ? new Set(String(sceneFilter).split(',').map((s) => s.trim()).filter(Boolean))
      : null;
    let targets = sceneSet
      ? storyboard.scenes.filter((s) => sceneSet.has(s.id))
      : storyboard.scenes.filter((s) => s.renderer === 'custom-js');
    if (targets.length === 0) targets = storyboard.scenes;

    const pcts = [0.18, 0.55, 0.88];
    let idx = 0;
    for (const s of targets) {
      for (const p of pcts) {
        const ts = s.start + (s.end - s.start) * p;
        await page.evaluate(({ t, id }) => window.renderFrame(t, id), { t: ts, id: s.id });
        const fp = path.join(buildDir, `mstrip_${formatTag}_${String(idx++).padStart(3, '0')}.png`);
        await page.screenshot({ path: fp, type: 'png' });
      }
    }
    const tileW = contextPayload.height > contextPayload.width ? 320 : 480;
    const tileH = Math.round((tileW * contextPayload.height) / contextPayload.width);
    const maxScenesPerPage = 6;
    const totalPages = Math.ceil(targets.length / maxScenesPerPage);
    const outPaths = [];

    // Clean any stale motion strip sheets from prior scene counts
    for (const f of fs.readdirSync(outDir)) {
      if (f === `motion_strip_${formatTag}.png` || (f.startsWith(`motion_strip_${formatTag}_`) && f.endsWith('.png'))) {
        fs.unlinkSync(path.join(outDir, f));
      }
    }

    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      const startScene = pageIdx * maxScenesPerPage;
      const rows = Math.min(maxScenesPerPage, targets.length - startScene);
      const startFrame = startScene * 3;
      const stripPath = totalPages === 1
        ? path.join(outDir, `motion_strip_${formatTag}.png`)
        : path.join(outDir, `motion_strip_${formatTag}_${String(pageIdx + 1).padStart(3, '0')}.png`);
      execFileSync('ffmpeg', [
        '-y', '-v', 'error',
        '-framerate', '1',
        '-start_number', String(startFrame),
        '-i', path.join(buildDir, `mstrip_${formatTag}_%03d.png`),
        '-vf', `scale=${tileW}:${tileH},tile=3x${rows}:padding=10:color=0x3A3631`,
        '-frames:v', '1',
        '-update', '1',
        stripPath,
      ]);
      outPaths.push(stripPath);
    }
    // Clean temporary strip frames
    for (let k = 0; k < idx; k++) {
      const fp = path.join(buildDir, `mstrip_${formatTag}_${String(k).padStart(3, '0')}.png`);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    console.log(`Motion strip (${targets.length} scenes x 3 beats [18%/55%/88%], ${totalPages} page${totalPages > 1 ? 's' : ''}) -> ${outPaths.join(', ')}`);
    if (sceneFilter) {
      await page.close();
      return;
    }
  }

  const framePaths = [];
  for (let i = 0; i < storyboard.scenes.length; i++) {
    const s = storyboard.scenes[i];
    const midT = s.start + (s.end - s.start) * 0.55;
    await page.evaluate(({ t, id }) => window.renderFrame(t, id), { t: midT, id: s.id });
    const fp = path.join(buildDir, `prev_${formatTag}_${String(i).padStart(3, '0')}.png`);
    await page.screenshot({ path: fp, type: 'png' });
    framePaths.push(fp);
  }
  await page.close();

  const cols = Math.min(4, framePaths.length);
  const rows = Math.ceil(framePaths.length / cols);
  const tileW = contextPayload.height > contextPayload.width ? 360 : 640;
  const tileH = Math.round((tileW * contextPayload.height) / contextPayload.width);
  const sheetPath = path.join(outDir, `contact_sheet_${formatTag}.png`);

  execFileSync('ffmpeg', [
    '-y', '-v', 'error',
    '-framerate', '1',
    '-i', path.join(buildDir, `prev_${formatTag}_%03d.png`),
    '-vf', `scale=${tileW}:${tileH},tile=${cols}x${rows}:padding=10:color=0x1A1917`,
    '-frames:v', '1',
    '-update', '1',
    sheetPath,
  ]);
  for (const fp of framePaths) {
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  }
  console.log(`Preview contact sheet (${framePaths.length} scenes) -> ${sheetPath}`);
}

async function runStillExport(browser, projectDir, storyboard, contextPayload, sceneId, atProgress, formatTag) {
  const outDir = path.join(projectDir, 'output');
  const buildDir = path.join(projectDir, 'build');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(buildDir, { recursive: true });

  const firstId = sceneId ? String(sceneId).split(',')[0].trim() : null;
  const scene = firstId
    ? storyboard.scenes.find((s) => s.id === firstId)
    : storyboard.scenes[0];
  if (!scene) throw new Error(`Scene "${sceneId}" not found for --mode still`);

  const t = scene.start + (scene.end - scene.start) * Math.max(0, Math.min(1, atProgress));
  const rawPng = path.join(buildDir, `still_${scene.id}_raw.png`);
  const outPng = path.join(outDir, `${storyboard.project}_${scene.id}_${formatTag}.png`);

  const { page } = await openStagePage(browser, contextPayload);
  await page.evaluate(({ sec, id }) => window.renderFrame(sec, id), { sec: t, id: scene.id });
  await page.screenshot({ path: rawPng, type: 'png' });
  await page.close();

  const grainFrame = path.join(ROOT_DIR, 'design', 'grain', 'grain_0.png');
  if (fs.existsSync(grainFrame)) {
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', rawPng,
      '-i', grainFrame,
      '-filter_complex',
      `[1:v]scale=${contextPayload.width}:${contextPayload.height}:flags=bicubic[g];[0:v][g]blend=all_mode=overlay:all_opacity=0.22,vignette=PI/9[out]`,
      '-map', '[out]',
      '-frames:v', '1',
      '-update', '1',
      outPng,
    ]);
  } else {
    fs.copyFileSync(rawPng, outPng);
  }
  console.log(`Code-generated static artwork -> ${outPng}`);
}

async function runGifExport(browser, projectDir, storyboard, contextPayload, sceneId, gifFps, gifWidth, keepSubs, formatTag) {
  const outDir = path.join(projectDir, 'output');
  const buildDir = path.join(projectDir, 'build');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(buildDir, { recursive: true });

  let targets = [];
  if (sceneId) {
    const ids = new Set(String(sceneId).split(',').map((s) => s.trim()).filter(Boolean));
    targets = storyboard.scenes.filter((s) => ids.has(s.id));
    if (targets.length === 0) throw new Error(`Scene "${sceneId}" not found for --mode gif`);
  } else {
    targets = storyboard.scenes.filter((s) => s.gifHighlight);
    if (targets.length === 0) targets = [storyboard.scenes[0]];
  }

  // Standalone art GIFs omit subtitles by default unless --keep-subs is passed
  const gifContext = keepSubs
    ? contextPayload
    : {
        ...contextPayload,
        storyboard: { ...contextPayload.storyboard, subtitles: { enabled: false, style: 'none' } },
      };

  // Static archival grain keeps LZW inter-frame compression super efficient (~65% smaller GIFs!)
  const grainFrame = path.join(ROOT_DIR, 'design', 'grain', 'grain_0.png');
  const hasGrain = fs.existsSync(grainFrame);

  const worker = await openStagePage(browser, gifContext);
  try {
    for (const targetScene of targets) {
      const dur = Math.min(8.0, Math.max(0.5, targetScene.end - targetScene.start));
      const totalFrames = Math.max(6, Math.round(dur * gifFps));
      const tmpMp4 = path.join(buildDir, `gif_src_${targetScene.id}.mp4`);
      const outGif = path.join(outDir, `${storyboard.project}_${targetScene.id}_${formatTag}.gif`);

      const startF = Math.round(targetScene.start * gifFps);
      await renderSceneSegment(worker, targetScene, startF, startF + totalFrames, gifFps, tmpMp4, 'jpeg', 94);

      const ffArgs = ['-y', '-v', 'error', '-i', tmpMp4];
      if (hasGrain) ffArgs.push('-i', grainFrame);

      const filter = hasGrain
        ? `[0:v]scale=${gifWidth}:-2:flags=lanczos[v];[1:v]scale=${gifWidth}:-2:flags=bicubic[g];[v][g]blend=all_mode=overlay:all_opacity=0.14,split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`
        : `scale=${gifWidth}:-2:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`;

      ffArgs.push('-filter_complex', filter, '-loop', '0', outGif);
      execFileSync('ffmpeg', ffArgs, { stdio: 'inherit' });
      const sizeKb = (fs.statSync(outGif).size / 1024).toFixed(0);
      console.log(`Code-generated animated GIF (${totalFrames} frames @ ${gifFps}fps, ${sizeKb} KB, subs=${keepSubs ? 'on' : 'off'}) -> ${outGif}`);
    }
  } finally {
    await worker.page.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv);
  if (!opts.project) {
    console.error('Missing project path. Usage: npm run final -- --project projects/<name>');
    process.exit(1);
  }
  const projectDir = path.isAbsolute(opts.project) ? opts.project : path.join(ROOT_DIR, opts.project);
  const hw = detectHardwareProfile(opts.tier);

  if (!hw.chromePath) throw new Error('Chrome/Chromium not found. Run `npm run setup` or set CHROME_PATH.');
  if (!hw.hasFfmpeg) throw new Error('FFmpeg not found on PATH.');

  const storyboard = JSON.parse(fs.readFileSync(path.join(projectDir, 'storyboard.json'), 'utf-8'));
  const { id: themeId, tokens } = loadThemeTokens(opts.theme || storyboard.theme);
  const formatKey = opts.format || storyboard.format || '16:9';
  const formatTag = formatKey.replace(':', 'x');
  const fmt = tokens.formats[formatKey];
  if (!fmt) throw new Error(`Unsupported format: ${formatKey}`);

  const val = validateStoryboard(projectDir, themeId);
  if (!val.ok) {
    console.error('Storyboard validation failed:\n  - ' + val.errors.join('\n  - '));
    process.exit(1);
  }
  if (val.warnings.length) {
    console.warn('Warnings:\n  - ' + val.warnings.join('\n  - '));
  }

  // Ensure archival grain loop exists for final FFmpeg texture pass
  const grainLoop = await bakeGrainAssets(false);
  const { customSvgs, customJsMap, customLibCode, assets } = loadProjectAssets(projectDir, storyboard);

  const tlPath = path.join(projectDir, 'build', 'timeline.json');
  const timeline = fs.existsSync(tlPath) ? JSON.parse(fs.readFileSync(tlPath, 'utf-8')) : {};
  const resolvedStoryboard = resolveStoryboardCaptions(storyboard, timeline);
  const totalDuration = resolvedStoryboard.scenes[resolvedStoryboard.scenes.length - 1].end;

  const isDraft = opts.mode === 'draft';
  const scaleFactor = isDraft ? hw.settings.draftScale : 1.0;
  // Ensure even dimensions for H.264 yuv420p
  const width = Math.round((fmt.width * scaleFactor) / 2) * 2;
  const height = Math.round((fmt.height * scaleFactor) / 2) * 2;
  const fps = isDraft ? hw.settings.draftFps : (resolvedStoryboard.fps || hw.settings.finalFps);

  const contextPayload = {
    storyboard: { ...resolvedStoryboard, format: formatKey, theme: themeId },
    tokens,
    width,
    height,
    formatKey,
    totalDuration,
    rms30fps: timeline.rms_30fps || [],
    tone30fps: timeline.tone_30fps || [],
    stillness30fps: timeline.stillness_30fps || [],
    particleScale: hw.settings.particleScale,
    customSvgs,
    customJsMap,
    customLibCode,
    assets,
  };

  console.log(
    `[Atelier v3.6] project=${storyboard.project} | theme=${themeId} | mode=${opts.mode} | format=${formatKey} (${width}x${height} @ ${fps}fps) | tier=${hw.tier} (${hw.settings.workers} workers)`
  );

  async function launchBrowser() {
    const launchOpts = {
      executablePath: hw.chromePath,
      headless: 'new',
      pipe: true,
      timeout: 20000,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--font-render-hinting=none',
        '--force-color-profile=srgb',
        `--window-size=${width},${height}`,
      ],
    };
    try {
      return await puppeteer.launch(launchOpts);
    } catch (err) {
      console.warn(`[Atelier v3.6] Chrome launch stalled/failed (${err.message}); retrying once...`);
      return await puppeteer.launch(launchOpts);
    }
  }
  const browser = await launchBrowser();

  try {
    if (opts.thumbnail) {
      await runThumbnail(browser, projectDir, resolvedStoryboard, tokens, grainLoop, customSvgs, customJsMap, customLibCode, assets);
      return;
    }

    if (opts.mode === 'preview') {
      await runPreviewContactSheet(browser, projectDir, resolvedStoryboard, contextPayload, formatTag, opts.motion, opts.scene);
      return;
    }

    if (opts.mode === 'still') {
      await runStillExport(browser, projectDir, resolvedStoryboard, contextPayload, opts.scene, opts.at, formatTag);
      return;
    }

    if (opts.mode === 'gif') {
      await runGifExport(browser, projectDir, resolvedStoryboard, contextPayload, opts.scene, opts.gifFps, opts.gifWidth, opts.keepSubs, formatTag);
      return;
    }

    // Build exact frame-locked scene jobs + SHA-256 content hashes (hashes tokens + engine renderer code so upgrades never serve stale cache!)
    const sceneCacheDir = path.join(projectDir, 'build', 'scenes');
    fs.mkdirSync(sceneCacheDir, { recursive: true });
    const tokensHash = sha8(tokens);
    const stageHash = sha8(fs.readFileSync(path.join(ROOT_DIR, 'engine', 'stage.html'), 'utf-8'));
    const rendererHashCache = new Map();
    const getRendererHash = (rName) => {
      if (!rendererHashCache.has(rName)) {
        const p = path.join(ROOT_DIR, 'engine', 'renderers', `${rName}.js`);
        const extras = rName === 'custom-js'
          ? [
              path.join(ROOT_DIR, 'engine', 'renderers', 'motion-kit.js'),
              path.join(ROOT_DIR, 'engine', 'renderers', 'space3d.js'),
            ]
          : [];
        let src = fs.existsSync(p) ? fs.readFileSync(p, 'utf-8') : 'ext';
        for (const ex of extras) {
          if (fs.existsSync(ex)) src += fs.readFileSync(ex, 'utf-8');
        }
        rendererHashCache.set(rName, sha8(src));
      }
      return rendererHashCache.get(rName);
    };

    const forceSceneSet = opts.scene
      ? new Set(String(opts.scene).split(',').map((s) => s.trim()).filter(Boolean))
      : null;
    const customLibHash = customLibCode ? sha8(customLibCode) : null;
    const jobs = resolvedStoryboard.scenes.map((scene, idx) => {
      const startFrame = Math.round(scene.start * fps);
      const endFrame = Math.round(scene.end * fps);
      const prevScene = idx > 0 ? resolvedStoryboard.scenes[idx - 1] : null;
      const nextScene = idx < resolvedStoryboard.scenes.length - 1 ? resolvedStoryboard.scenes[idx + 1] : null;
      // Surface-flip dissolves are now owned solely by stage.html's transition curtain (eliminates double-fade muddiness!)
      const prevSurface = prevScene ? prevScene.surface : null;
      const nextSurface = nextScene ? nextScene.surface : null;
      const nextTransition = nextScene ? (nextScene.transition || 'dissolve') : null;
      const fadeInSec = 0;
      const fadeOutSec = 0;
      const assetRef = scene.props?.image || scene.externalClip || null;
      let assetSig = null;
      if (assetRef) {
        const abs = path.resolve(projectDir, assetRef);
        if (fs.existsSync(abs)) {
          const st = fs.statSync(abs);
          assetSig = `${st.size}:${Math.round(st.mtimeMs)}`;
        }
      }
      const effectiveSubtitles = storyboard.subtitles || {
        enabled: storyboard.showSubtitles !== false,
        style: 'kinetic',
      };
      const hash = sha8({
        scene,
        themeId,
        tokensHash,
        stageHash,
        rendererHash: getRendererHash(scene.renderer),
        fadeInSec,
        fadeOutSec,
        prevSurface,
        nextSurface,
        nextTransition,
        customSvg: scene.customSvg ? customSvgs[scene.customSvg] : null,
        customJs: scene.customJs ? customJsMap[scene.customJs] : null,
        customLibHash: scene.renderer === 'custom-js' ? customLibHash : null,
        assetSig,
        formatKey,
        width,
        height,
        fps,
        subtitles: effectiveSubtitles,
        particleScale: hw.settings.particleScale,
        captureFormat: hw.settings.captureFormat,
      });
      const clipPath = path.join(sceneCacheDir, `${formatTag}_${width}x${height}_${fps}fps_${scene.id}_${hash}.mp4`);
      const forceThis = opts.force || (forceSceneSet && forceSceneSet.has(scene.id));
      const cached = !forceThis && fs.existsSync(clipPath) && fs.statSync(clipPath).size > 1000;
      return { idx, scene, startFrame, endFrame, fadeInSec, fadeOutSec, clipPath, cached };
    });

    const toRender = jobs.filter((j) => !j.cached);
    const cacheHits = jobs.length - toRender.length;
    console.log(`Scenes: ${jobs.length} total | ${cacheHits} cached | ${toRender.length} to render`);

    const t0 = Date.now();

    if (toRender.length > 0) {
      const numWorkers = Math.min(hw.settings.workers, toRender.length);
      const workers = [];
      for (let w = 0; w < numWorkers; w++) {
        workers.push(await openStagePage(browser, contextPayload));
      }

      let cursor = 0;
      await Promise.all(
        workers.map(async (worker, wi) => {
          while (cursor < toRender.length) {
            const job = toRender[cursor++];
            const ts = Date.now();
            if (job.scene.renderer === 'external-clip') {
              const extSrc = path.resolve(projectDir, job.scene.externalClip);
              normalizeExternalClip(extSrc, job.clipPath, width, height, fps, job.scene.end - job.scene.start);
            } else {
              await renderSceneSegment(
                worker,
                job.scene,
                job.startFrame,
                job.endFrame,
                fps,
                job.clipPath,
                hw.settings.captureFormat,
                hw.settings.jpegQuality,
                { fadeInSec: job.fadeInSec, fadeOutSec: job.fadeOutSec }
              );
            }
            const dt = ((Date.now() - ts) / 1000).toFixed(1);
            console.log(
              `  [W${wi + 1}] Rendered ${job.scene.id} (${job.scene.renderer}, ${job.endFrame - job.startFrame} frames) in ${dt}s`
            );
          }
          await worker.page.close();
        })
      );
    }

    // Prune orphaned old-hash clips for this format/resolution/fps so draft & final never wipe each other's cache!
    const activeClipNames = new Set(jobs.map((j) => path.basename(j.clipPath)));
    const prefix = `${formatTag}_${width}x${height}_${fps}fps_`;
    let pruned = 0;
    for (const file of fs.readdirSync(sceneCacheDir)) {
      if (file.startsWith(prefix) && file.endsWith('.mp4') && !activeClipNames.has(file)) {
        fs.unlinkSync(path.join(sceneCacheDir, file));
        pruned++;
      }
    }
    if (pruned > 0) console.log(`Pruned ${pruned} stale cached scene clip(s).`);

    // Concatenate cached scene clips (forward-slash normalized for Windows FFmpeg safety!)
    const concatListPath = path.join(projectDir, 'build', `concat_${formatTag}.txt`);
    const listContent = jobs
      .map((j) => `file '${j.clipPath.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
      .join('\n');
    fs.writeFileSync(concatListPath, listContent, 'utf-8');

    const masterAudio = path.join(projectDir, 'build', 'master_audio.wav');
    const outDir = path.join(projectDir, 'output');
    fs.mkdirSync(outDir, { recursive: true });
    const outName = isDraft
      ? `${storyboard.project}_draft_${formatTag}.mp4`
      : `${storyboard.project}_${formatTag}.mp4`;
    const outMp4 = path.join(outDir, outName);

    const grainCfg = storyboard.grain || { enabled: true, strength: 0.26, vignette: true };
    const useGrain = !isDraft && grainCfg.enabled && hw.settings.grainEnabled && fs.existsSync(grainLoop);

    const ffArgs = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', concatListPath];
    const hasAudio = fs.existsSync(masterAudio);
    if (hasAudio) ffArgs.push('-i', masterAudio);
    if (useGrain) ffArgs.push('-stream_loop', '-1', '-i', grainLoop);

    const audioIdx = hasAudio ? 1 : -1;
    const grainIdx = useGrain ? (hasAudio ? 2 : 1) : -1;

    if (useGrain) {
      const vig = grainCfg.vignette !== false ? ',vignette=PI/9' : '';
      const op = Number(grainCfg.strength ?? 0.26).toFixed(2);
      ffArgs.push(
        '-filter_complex',
        `[${grainIdx}:v]scale=${width}:${height}:flags=bicubic,format=yuv420p[g];[0:v]format=yuv420p[v];[v][g]blend=all_mode=overlay:all_opacity=${op}:shortest=1${vig}[vout]`,
        '-map', '[vout]'
      );
    } else {
      ffArgs.push('-map', '0:v:0');
    }

    if (hasAudio) ffArgs.push('-map', `${audioIdx}:a:0`);

    const buildEncodeArgs = (useHwDraft) => {
      const args = [...ffArgs];
      if (useHwDraft && isDraft && hw.settings.draftEncoder === 'h264_videotoolbox') {
        args.push('-c:v', 'h264_videotoolbox', '-b:v', '6M', '-pix_fmt', 'yuv420p');
      } else if (useHwDraft && isDraft && hw.settings.draftEncoder === 'h264_nvenc') {
        args.push('-c:v', 'h264_nvenc', '-preset', 'p4', '-cq', '22', '-pix_fmt', 'yuv420p');
      } else {
        args.push(
          '-c:v', 'libx264',
          '-preset', isDraft ? 'veryfast' : hw.settings.x264Preset,
          '-crf', String(isDraft ? 22 : hw.settings.crf),
          '-pix_fmt', 'yuv420p',
          '-profile:v', 'high'
        );
      }
      if (hasAudio) {
        args.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
      }
      args.push('-movflags', '+faststart', '-shortest', outMp4);
      return args;
    };

    console.log(`Assembling final MP4 (${useGrain ? 'unified FFmpeg archival grain + vignette' : 'fast draft'})...`);
    try {
      execFileSync('ffmpeg', buildEncodeArgs(true), { stdio: 'inherit' });
    } catch (encErr) {
      if (isDraft && hw.settings.draftEncoder !== 'libx264') {
        console.warn(`[Atelier] Hardware draft encoder (${hw.settings.draftEncoder}) unavailable at runtime; falling back to libx264...`);
        execFileSync('ffmpeg', buildEncodeArgs(false), { stdio: 'inherit' });
      } else {
        throw encErr;
      }
    }

    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    const info = probeStreams(outMp4);
    const vStream = info.streams.find((s) => s.codec_type === 'video');
    const aStream = info.streams.find((s) => s.codec_type === 'audio');
    const vDur = parseFloat(vStream?.duration || '0');
    const aDur = parseFloat(aStream?.duration || '0');
    const delta = Math.abs(vDur - aDur);
    const sizeMb = (parseInt(info.format.size, 10) / (1024 * 1024)).toFixed(2);

    console.log(
      `DONE in ${elapsed}s -> ${outMp4} (${sizeMb} MB | ${vStream.width}x${vStream.height} @ ${fps}fps | video=${vDur.toFixed(3)}s, audio=${aDur.toFixed(3)}s, sync_delta=${delta.toFixed(3)}s)`
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
