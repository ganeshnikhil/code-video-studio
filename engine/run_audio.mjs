#!/usr/bin/env node
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT_DIR, detectHardwareProfile } from './hardware.mjs';

const hw = detectHardwareProfile();
const py = hw.pythonPath;
if (!py) {
  console.error('ERROR: Python not found. Create a .venv and install faster-whisper + numpy (see README.md).');
  process.exit(1);
}

const script = path.join(ROOT_DIR, 'engine', 'audio_pipeline.py');
const args = process.argv.slice(2);
const res = spawnSync(py, [script, ...args], { stdio: 'inherit', cwd: ROOT_DIR });
if (res.error) {
  console.error(`ERROR launching ${py}: ${res.error.message}`);
  process.exit(1);
}
process.exit(res.status ?? 0);
