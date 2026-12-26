import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './hardware.mjs';
import { DEFAULT_THEME } from './theme.mjs';

const name = process.argv[2];
if (!name || name.startsWith('-')) {
  console.error('Usage: npm run new -- <project-name> [--theme <theme-id>]');
  process.exit(1);
}

const themeIdx = process.argv.indexOf('--theme');
const theme = themeIdx > -1 && process.argv[themeIdx + 1] ? process.argv[themeIdx + 1] : DEFAULT_THEME;

const slug = name.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
const projDir = path.join(ROOT_DIR, 'projects', slug);
fs.mkdirSync(path.join(projDir, 'input'), { recursive: true });
fs.mkdirSync(path.join(projDir, 'custom'), { recursive: true });

const sbPath = path.join(projDir, 'storyboard.json');
if (!fs.existsSync(sbPath)) {
  const starter = {
    project: slug,
    title: name,
    theme,
    creativeDirection: {
      protagonist: 'Define 1 recurring geometric actor that evolves across scenes',
      visualArc: 'Setup -> Complication / Turn -> Resolution',
    },
    format: '16:9',
    fps: 30,
    language: 'en',
    outroTailSec: 1.5,
    subtitles: { enabled: true, style: 'kinetic', autoFromTimeline: true },
    audio: { music: 'auto', mood: 'contemplative', bgmGainDb: -26, tactileFoley: false },
    grain: { enabled: true, strength: 0.26, vignette: true },
    scenes: [],
  };
  fs.writeFileSync(sbPath, JSON.stringify(starter, null, 2) + '\n', 'utf-8');
}

console.log(`Created project scaffold -> projects/${slug}/`);
console.log(`  1. Drop voice audio (or 01_*, 02_* chunks) + optional bgm.* & transcript.* into projects/${slug}/input/`);
console.log(`  2. Run: npm run audio -- projects/${slug} --lang auto --music auto`);
console.log(`  3. Fill scenes in projects/${slug}/storyboard.json (and optional custom/sXX.js)`);
