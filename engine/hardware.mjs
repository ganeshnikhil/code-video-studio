import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

function commandExists(bin, args = ['--version']) {
  try {
    execFileSync(bin, args, { stdio: 'ignore', timeout: 4000 });
    return true;
  } catch {
    return false;
  }
}

export function findChromeExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const platform = os.platform();
  const candidates = [];
  if (platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
    );
  } else if (platform === 'win32') {
    const pf = process.env['PROGRAMFILES'] || 'C:\\Program Files';
    const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    const local = process.env['LOCALAPPDATA'] || '';
    candidates.push(
      path.join(pf, 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(pf86, 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(local, 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(pf, 'Microsoft\\Edge\\Application\\msedge.exe')
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium'
    );
  }
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

export function findPythonExecutable() {
  const isWin = os.platform() === 'win32';
  const venvPy = isWin
    ? path.join(ROOT_DIR, '.venv', 'Scripts', 'python.exe')
    : path.join(ROOT_DIR, '.venv', 'bin', 'python');
  if (fs.existsSync(venvPy)) return venvPy;
  for (const bin of ['python3', 'python']) {
    if (commandExists(bin, ['--version'])) return bin;
  }
  return null;
}

function detectFfmpegEncoders() {
  try {
    const out = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], {
      encoding: 'utf-8',
      timeout: 5000,
    });
    return {
      videotoolbox: out.includes('h264_videotoolbox'),
      nvenc: out.includes('h264_nvenc'),
      vaapi: out.includes('h264_vaapi'),
      libx264: out.includes('libx264'),
    };
  } catch {
    return { videotoolbox: false, nvenc: false, vaapi: false, libx264: false };
  }
}

export function detectHardwareProfile(overrideTier = null) {
  const platform = os.platform();
  const arch = os.arch();
  const cores = os.cpus()?.length || 4;
  const totalRamGb = Math.round((os.totalmem() / (1024 ** 3)) * 10) / 10;
  const chromePath = findChromeExecutable();
  const pythonPath = findPythonExecutable();
  const hasFfmpeg = commandExists('ffmpeg', ['-version']);
  const encoders = hasFfmpeg ? detectFfmpegEncoders() : {};

  let tier = overrideTier || process.env.STUDIO_TIER || 'medium';
  if (!overrideTier && !process.env.STUDIO_TIER) {
    if (cores <= 4 || totalRamGb <= 8.5) tier = 'low';
    else if (cores >= 12 && totalRamGb >= 24) tier = 'high';
    else tier = 'medium';
  }

  const hwEncoder = encoders.nvenc
    ? 'h264_nvenc'
    : encoders.videotoolbox
      ? 'h264_videotoolbox'
      : 'libx264';

  const profiles = {
    low: {
      workers: Math.max(1, Math.min(2, Math.floor(cores / 2))),
      draftScale: 0.5,
      draftFps: 15,
      finalFps: 24,
      crf: 20,
      x264Preset: 'veryfast',
      draftEncoder: hwEncoder,
      finalEncoder: 'libx264',
      captureFormat: 'jpeg',
      jpegQuality: 92,
      whisperModel: 'base',
      particleScale: 0.5,
      grainEnabled: true,
    },
    medium: {
      workers: Math.max(2, Math.min(4, Math.floor(cores / 2))),
      draftScale: 0.6667,
      draftFps: 24,
      finalFps: 30,
      crf: 17,
      x264Preset: 'medium',
      draftEncoder: hwEncoder,
      finalEncoder: 'libx264',
      captureFormat: 'jpeg',
      jpegQuality: 96,
      whisperModel: 'small',
      particleScale: 1.0,
      grainEnabled: true,
    },
    high: {
      workers: Math.max(4, Math.min(6, Math.floor(cores / 2))),
      draftScale: 0.6667,
      draftFps: 30,
      finalFps: 30,
      crf: 16,
      x264Preset: 'slow',
      draftEncoder: hwEncoder,
      finalEncoder: 'libx264',
      captureFormat: 'png',
      jpegQuality: 98,
      whisperModel: 'small',
      particleScale: 1.35,
      grainEnabled: true,
    },
  };

  return {
    os: platform,
    arch,
    cores,
    totalRamGb,
    tier,
    chromePath,
    pythonPath,
    hasFfmpeg,
    encoders,
    settings: profiles[tier] || profiles.medium,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const profile = detectHardwareProfile();
  console.log(JSON.stringify(profile, null, 2));
}
