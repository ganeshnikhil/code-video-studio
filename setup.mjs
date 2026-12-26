import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR, detectHardwareProfile } from './engine/hardware.mjs';
import { listThemes } from './engine/theme.mjs';
import { bakeGrainAssets } from './engine/bake_grain.mjs';

async function main() {
  console.log('=== Atelier Code Video Studio v3.6 — Cross-Platform Setup & Diagnostics ===\n');
  const hw = detectHardwareProfile();

  console.log(`OS / Arch     : ${hw.os} (${hw.arch})`);
  console.log(`CPU / RAM     : ${hw.cores} cores / ${hw.totalRamGb} GB RAM`);
  console.log(`Auto Tier     : ${hw.tier.toUpperCase()} (${hw.settings.workers} parallel Chrome workers, Whisper=${hw.settings.whisperModel})`);
  console.log(`FFmpeg        : ${hw.hasFfmpeg ? 'OK' : 'MISSING — install ffmpeg (brew install ffmpeg / apt install ffmpeg / winget install Gyan.FFmpeg)'}`);
  console.log(`HW Encoders   : ${Object.entries(hw.encoders).filter(([, v]) => v).map(([k]) => k).join(', ') || 'libx264 only'}`);
  console.log(`Chrome/Edge   : ${hw.chromePath || 'MISSING — install Chrome/Chromium or set CHROME_PATH'}`);
  console.log(`Python        : ${hw.pythonPath || 'MISSING — install Python 3.10–3.12'}`);

  // Check faster-whisper + numpy + cross-platform GPU/MLX backend availability in Python
  if (hw.pythonPath) {
    try {
      execFileSync(hw.pythonPath, [
        '-c',
        [
          'import importlib.util, platform, sys, faster_whisper, numpy, ctranslate2;',
          'cuda = ctranslate2.get_cuda_device_count();',
          'is_apple_silicon = (sys.platform == "darwin" and platform.machine() == "arm64");',
          'has_mlx = is_apple_silicon and (importlib.util.find_spec("mlx_whisper") is not None);',
          'backend = "faster-whisper on cuda (float16)" if cuda > 0 else ("mlx-whisper on Apple Silicon Metal GPU (float16) + faster-whisper CPU fallback" if has_mlx else ("faster-whisper on cpu (int8) [tip: pip install -r requirements.txt to enable Apple Silicon MLX GPU]" if is_apple_silicon else "faster-whisper on cpu (int8)"));',
          'print(f"Python deps   : OK | Whisper auto-backend: {backend}")',
        ].join(' '),
      ], {
        stdio: 'inherit',
      });
    } catch {
      console.log('Python deps   : MISSING (install with: pip install -r requirements.txt inside .venv)');
    }
  }

  // Check node_modules
  const hasPup = fs.existsSync(path.join(ROOT_DIR, 'node_modules', 'puppeteer-core'));
  console.log(`Node deps     : ${hasPup ? 'puppeteer-core OK' : 'MISSING — run: npm install'}`);
  console.log(`Themes        : ${listThemes().join(', ') || 'none'}`);

  // Ensure reusable archival grain overlay is baked once
  if (hw.chromePath && hw.hasFfmpeg && hasPup) {
    const grainFile = await bakeGrainAssets(false);
    console.log(`Archival Grain: ${path.relative(ROOT_DIR, grainFile)} OK`);
  }

  console.log('\nReady! Cross-platform workflow (macOS / Windows / Linux):');
  console.log('  1. Put audio in projects/<name>/input/ (1 file or numbered 01_*, 02_*, optional bgm.* & transcript.*)');
  console.log('  2. Ingest audio : npm run audio -- projects/<name> --lang auto --music auto --mood contemplative');
  console.log('  3. Author or edit projects/<name>/storyboard.json + projects/<name>/custom/sXX.js');
  console.log('  4. Validate     : npm run validate -- projects/<name>');
  console.log('  5. Preview QC   : npm run preview -- --project projects/<name> --motion');
  console.log('  6. Final MP4    : npm run final -- --project projects/<name> [--format 16:9|9:16|1:1] [--theme <id>]');
  console.log('  7. Animated GIF : npm run gif -- --project projects/<name> --scene <id>');
  console.log('  8. Static PNG   : npm run still -- --project projects/<name> --scene <id>');
  console.log('  9. Thumbnail    : npm run thumbnail -- --project projects/<name>');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
