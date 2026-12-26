import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './hardware.mjs';

export const THEMES_DIR = path.join(ROOT_DIR, 'themes');
export const DEFAULT_THEME = 'bauhaus-risograph';

export function listThemes() {
  if (!fs.existsSync(THEMES_DIR)) return [];
  return fs
    .readdirSync(THEMES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(THEMES_DIR, d.name, 'tokens.json')))
    .map((d) => d.name);
}

export function loadThemeTokens(themeId = DEFAULT_THEME) {
  const id = themeId || DEFAULT_THEME;
  const p = path.join(THEMES_DIR, id, 'tokens.json');
  if (!fs.existsSync(p)) {
    const avail = listThemes().join(', ') || 'none';
    throw new Error(`Theme "${id}" not found at ${p}. Available themes: ${avail}`);
  }
  const tokens = JSON.parse(fs.readFileSync(p, 'utf-8'));
  return { id, path: p, tokens };
}
