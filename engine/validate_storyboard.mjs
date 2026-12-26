import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT_DIR } from './hardware.mjs';
import { DEFAULT_THEME, listThemes } from './theme.mjs';
import { shouldAutoBindCaptions, buildAutoCaptionsForScene } from './captions.mjs';

const VALID_RENDERERS = new Set([
  'bauhaus-svg',
  'canvas-procedural',
  'editorial-type',
  'painting-parallax',
  'custom-js',
  'external-clip',
]);
const VALID_SURFACES = new Set(['parchment', 'charcoal']);
const VALID_FORMATS = new Set(['16:9', '9:16', '1:1']);
const VALID_TRANSITIONS = new Set(['dissolve', 'cut', 'ink-wipe', 'iris-dive', 'whip-left', 'whip-right', 'shutter']);

export function validateStoryboard(projectDir, themeOverride = null) {
  const sbPath = path.join(projectDir, 'storyboard.json');
  const tlPath = path.join(projectDir, 'build', 'timeline.json');
  const errors = [];
  const warnings = [];

  if (!fs.existsSync(sbPath)) {
    return { ok: false, errors: [`Missing storyboard.json at ${sbPath}`], warnings };
  }

  let sb;
  try {
    sb = JSON.parse(fs.readFileSync(sbPath, 'utf-8'));
  } catch (e) {
    return { ok: false, errors: [`Invalid JSON in storyboard.json: ${e.message}`], warnings };
  }

  if (!sb.project) errors.push('Missing top-level "project" name.');
  const themeId = themeOverride || sb.theme || DEFAULT_THEME;
  const availThemes = listThemes();
  if (!availThemes.includes(themeId)) {
    errors.push(`Unknown theme "${themeId}". Available themes in themes/: ${availThemes.join(', ')}`);
  }
  if (!VALID_FORMATS.has(sb.format)) errors.push(`Invalid format "${sb.format}". Must be 16:9, 9:16, or 1:1.`);
  if (!Array.isArray(sb.scenes) || sb.scenes.length === 0) {
    errors.push('storyboard.scenes must be a non-empty array.');
  }

  const fps = sb.fps || 30;
  const seenIds = new Set();
  let prevEnd = 0;
  let prevVisualSig = null;
  let prevVisualFamily = null;
  let prevEditorialLayout = null;
  let prevInnerState = null;
  let innerStateStreak = 0;
  let prevSurface = null;
  let surfaceFlips = 0;
  let bespokeCount = 0;
  let customJsCount = 0;
  let wideActorFloorCount = 0;
  let abstractGeoCount = 0;
  const motionUsage = new Map();
  const CAPPED_MOTIONS = ['flock', 'branchTree', 'verletRibbon', 'rippleRings', 'orbitalSystem', 'shatterDrift'];
  const CAPPED_FX = ['impactFlash', 'focusLines'];
  const fxUsage = new Map();

  if (!sb.creativeDirection?.protagonist) {
    warnings.push('Missing creativeDirection.protagonist — define 1 recurring visual actor for narrative cohesion.');
  }
  if (sb.thumbnail?.customSvg && !fs.existsSync(path.resolve(projectDir, sb.thumbnail.customSvg))) {
    errors.push(`thumbnail: missing customSvg file ${sb.thumbnail.customSvg}`);
  }
  if (sb.thumbnail?.customJs) {
    const tJsPath = path.resolve(projectDir, sb.thumbnail.customJs);
    if (!fs.existsSync(tJsPath)) errors.push(`thumbnail: missing customJs file ${sb.thumbnail.customJs}`);
    else {
      try {
        new Function('api', fs.readFileSync(tJsPath, 'utf-8'));
      } catch (err) {
        errors.push(`thumbnail: customJs (${sb.thumbnail.customJs}) failed compile check: ${err.message}`);
      }
    }
  }
  const libPath = path.join(projectDir, 'custom', '_lib.js');
  if (fs.existsSync(libPath)) {
    try {
      new Function('api', fs.readFileSync(libPath, 'utf-8'));
    } catch (err) {
      errors.push(`custom/_lib.js failed compile check: ${err.message}. Note: custom/_lib.js is a bare function body receiving 'api' and returning an object.`);
    }
  }
  const timelineObj = fs.existsSync(tlPath) ? JSON.parse(fs.readFileSync(tlPath, 'utf-8')) : null;

  for (let i = 0; i < (sb.scenes || []).length; i++) {
    const s = sb.scenes[i];
    const tag = `scenes[${i}] (${s.id || 'unnamed'})`;
    if (!s.id) errors.push(`${tag}: missing "id".`);
    else if (seenIds.has(s.id)) errors.push(`${tag}: duplicate scene id "${s.id}".`);
    else seenIds.add(s.id);

    if (!VALID_RENDERERS.has(s.renderer)) {
      errors.push(`${tag}: unknown renderer "${s.renderer}".`);
    }
    if (!VALID_SURFACES.has(s.surface)) {
      errors.push(`${tag}: invalid surface "${s.surface}" (use "parchment" or "charcoal").`);
    }
    if (s.transition && !VALID_TRANSITIONS.has(String(s.transition).toLowerCase())) {
      errors.push(`${tag}: unknown transition "${s.transition}" (use dissolve, cut, ink-wipe, iris-dive, whip-left, whip-right, or shutter).`);
    }

    // Creative variety & anti-slop checks
    if (!s.intent || s.intent.trim().length < 8) {
      warnings.push(`${tag}: missing concise "intent" (Force -> Visual Metaphor).`);
    }
    if (s.customJs || s.customSvg) bespokeCount++;

    const motifKey = s.customJs || s.customSvg || s.props?.motif || s.props?.mode || 'default';
    const visualSig = `${s.renderer}:${motifKey}`;
    if (prevVisualSig && visualSig === prevVisualSig && s.renderer !== 'editorial-type') {
      warnings.push(`${tag}: repeats exact same visual (${visualSig}) back-to-back — vary composition or invent custom/sXX.js.`);
    }
    prevVisualSig = visualSig;

    // v3.0 Visual-Family & Editorial Poster Diversity Checks
    if (s.visualFamily) {
      if (s.visualFamily === 'abstract-geometry') abstractGeoCount++;
      if (prevVisualFamily && s.visualFamily === prevVisualFamily) {
        warnings.push(`${tag}: repeats visualFamily="${s.visualFamily}" back-to-back — rotate shape grammar (human-silhouette, architecture, organic-nature, surreal-collage, kinetic-type).`);
      }
    }
    prevVisualFamily = s.visualFamily || null;
    if (s.renderer === 'editorial-type') {
      const edLayout = s.props?.layout || 'monument';
      if (prevEditorialLayout && edLayout === prevEditorialLayout) {
        warnings.push(`${tag}: repeats editorial-type layout="${edLayout}" — rotate among monument, editorial-split, vertical-spine, bleed-crop.`);
      }
      prevEditorialLayout = edLayout;
    }

    // Keep innerState open for future genres/evolution; only guard against 3+ scene emotional monotony
    if (s.renderer === 'custom-js' && s.innerState) {
      if (s.innerState === prevInnerState) {
        innerStateStreak++;
        if (innerStateStreak >= 3) {
          warnings.push(`${tag}: 3+ consecutive custom-js scenes share innerState="${s.innerState}" — vary emotional temperature, framing POV, or lighting shift.`);
        }
      } else {
        prevInnerState = s.innerState;
        innerStateStreak = 1;
      }
    }
    if (prevSurface && s.surface !== prevSurface) surfaceFlips++;
    prevSurface = s.surface;
    if (typeof s.start !== 'number' || typeof s.end !== 'number' || s.end <= s.start) {
      errors.push(`${tag}: invalid timing start=${s.start}, end=${s.end}.`);
    } else {
      if (i === 0 && Math.abs(s.start) > 0.05) {
        warnings.push(`${tag}: first scene starts at ${s.start}s instead of 0.0s.`);
      }
      if (i > 0 && Math.abs(s.start - prevEnd) > 0.05) {
        errors.push(`${tag}: timing discontinuity! Previous scene ended at ${prevEnd}s, this starts at ${s.start}s.`);
      }
      const dur = s.end - s.start;
      if (dur < 0.4) {
        warnings.push(`${tag}: very short scene (${dur.toFixed(2)}s) may feel jarring.`);
      }
      if (dur > 16.0 && (!Array.isArray(s.beats) || s.beats.length < 2)) {
        warnings.push(`${tag}: long scene (${dur.toFixed(1)}s) has no multi-beat choreography ("beats": [...]) — evolve camera/illustration mid-scene or split into shorter cuts.`);
      }
      prevEnd = s.end;
    }

    if (s.customSvg) {
      const svgFile = path.resolve(projectDir, s.customSvg);
      if (!fs.existsSync(svgFile)) errors.push(`${tag}: missing customSvg file ${s.customSvg}`);
    }
    if (s.renderer === 'custom-js') {
      if (!s.customJs) errors.push(`${tag}: renderer=custom-js requires "customJs" path.`);
      else {
        const jsPath = path.resolve(projectDir, s.customJs);
        if (!fs.existsSync(jsPath)) errors.push(`${tag}: missing customJs file ${s.customJs}`);
        else {
          const code = fs.readFileSync(jsPath, 'utf-8');
          customJsCount++;
          if (/\b(?:api\.)?actor\s*\(/.test(code) && /\b(?:api\.)?groundPlane\s*\(/.test(code) && !/framing\s*:\s*['"]bust['"]/.test(code)) {
            wideActorFloorCount++;
          }
          // Compile-check bare function body (catches `export default` / `import` / syntax bugs in <0.1s before Chrome!)
          try {
            new Function('api', code);
          } catch (err) {
            errors.push(`${tag}: customJs (${s.customJs}) failed compile check: ${err.message}. Note: custom/*.js is a bare function body receiving 'api' — do NOT use 'export default' or 'import'.`);
          }
          for (const m of CAPPED_MOTIONS) {
            if (new RegExp(`\\bmotion\\.${m}\\s*\\(`).test(code)) {
              if (!motionUsage.has(m)) motionUsage.set(m, []);
              motionUsage.get(m).push(s.id);
            }
          }
          for (const fx of CAPPED_FX) {
            if (new RegExp(`\\b(?:api\\.)?${fx}\\s*\\(`).test(code)) {
              if (!fxUsage.has(fx)) fxUsage.set(fx, []);
              fxUsage.get(fx).push(s.id);
            }
          }
          // Catch frantic cartoon walk cycles (walkPhase is in full cycles, NOT radians — >=2.0/sec looks fake!)
          const fastWalk = code.match(/walkPhase\s*:\s*[^,\n}]*\bt\s*\*\s*([0-9]+(?:\.[0-9]+)?)/);
          if (fastWalk && parseFloat(fastWalk[1]) >= 2.0) {
            warnings.push(
              `${tag}: customJs sets walkPhase at ${fastWalk[1]} cycles/sec (looks frantic/fake). Omit walkPhase to auto-lock stride to horizontal x, or keep <= 1.2 cycles/sec.`
            );
          }
        }
      }
    }
    if (s.renderer === 'painting-parallax' && s.props?.image) {
      const imgFile = path.resolve(projectDir, s.props.image);
      if (!fs.existsSync(imgFile)) errors.push(`${tag}: missing painting image ${s.props.image}`);
    }
    if (s.renderer === 'external-clip') {
      if (!s.externalClip) errors.push(`${tag}: renderer=external-clip requires "externalClip" path.`);
      else if (!fs.existsSync(path.resolve(projectDir, s.externalClip))) {
        errors.push(`${tag}: missing externalClip file ${s.externalClip}`);
      }
    }

    // Caption sanity checks (supports explicit captions[...] OR auto-bound captions from build/timeline.json)
    const sceneCaptions = shouldAutoBindCaptions(s, sb)
      ? (timelineObj ? buildAutoCaptionsForScene(s, timelineObj, sb) : [])
      : (Array.isArray(s.captions) ? s.captions : []);
    if (s.captions !== undefined && s.captions !== 'auto' && !Array.isArray(s.captions)) {
      errors.push(`${tag}: "captions" must be an array or "auto".`);
    }
    for (let c = 0; c < sceneCaptions.length; c++) {
      const cap = sceneCaptions[c];
      const capWords = Array.isArray(cap.words) ? cap.words : [];
      if (capWords.length === 0) {
        errors.push(`${tag} caption[${c}]: empty or missing "words" array.`);
        continue;
      }
      const missingText = capWords.find((w) => typeof w.text !== 'string' || w.text.trim() === '');
      if (missingText) {
        const hint = typeof missingText.word === 'string'
          ? ' (found "word" key — use "text" instead!)'
          : '';
        errors.push(`${tag} caption[${c}]: word entry missing non-empty "text" string${hint}.`);
      }
      const badWordTime = capWords.find((w) => typeof w.start !== 'number' || typeof w.end !== 'number' || w.end < w.start);
      if (badWordTime) {
        errors.push(`${tag} caption[${c}]: word "${badWordTime.text || badWordTime.word || '?'}" has invalid start/end timing.`);
      }
      const textLen = capWords.map((w) => w.text || w.word || '').join(' ').length;
      if (textLen > 78) {
        warnings.push(`${tag} caption[${c}]: ${textLen} chars may wrap past 2 lines; split into two captions.`);
      }
      if (typeof cap.start !== 'number' || typeof cap.end !== 'number' || cap.end <= cap.start) {
        errors.push(`${tag} caption[${c}]: invalid caption timing start=${cap.start}, end=${cap.end}.`);
      } else if (cap.end < s.start - 0.15 || cap.start > s.end + 0.15) {
        warnings.push(`${tag} caption[${c}]: caption [${cap.start}-${cap.end}] falls outside scene [${s.start}-${s.end}].`);
      }
    }
  }

  // Video-wide creative craft lint (zero token cost)
  const scCount = (sb.scenes || []).length;
  if (scCount >= 2 && sb.scenes[0]?.renderer === 'editorial-type') {
    warnings.push(
      `scenes[0] (${sb.scenes[0].id}) opens on a static editorial-type title card. Hook the first 5 seconds with living custom-js motion and place the title card after the hook.`
    );
  }
  if (scCount >= 4 && bespokeCount === 0) {
    warnings.push(
      `All ${scCount} scenes use built-in presets (0 bespoke custom/sXX.js or custom/sXX.svg). Invent at least 1–2 custom scenes for unmistakable originality.`
    );
  }
  if (scCount >= 4 && abstractGeoCount / scCount > 0.25) {
    warnings.push(
      `High abstract-geometry ratio (${abstractGeoCount}/${scCount} scenes = ${Math.round((abstractGeoCount / scCount) * 100)}%). Keep abstract-geometry <= 25% and favor expressive silhouettes, architecture, or nature.`
    );
  }
  if (customJsCount >= 6 && wideActorFloorCount / customJsCount > 0.75) {
    warnings.push(
      `Framing monotony check: ${wideActorFloorCount}/${customJsCount} custom-js scenes use full-body actor() + groundPlane() wide shots. Break 30–40% into Macro Close-Up / POV / actor({ framing: 'bust' }) or sculpted Path2D object shots.`
    );
  }
  if (scCount >= 5 && surfaceFlips > Math.floor(scCount * 0.6)) {
    warnings.push(
      `High surface flip rate (${surfaceFlips} parchment<->charcoal flips in ${scCount} scenes). Reserve surface flips for real emotional/structural turns.`
    );
  }
  for (const [mName, sceneIds] of motionUsage.entries()) {
    if (sceneIds.length > 2) {
      warnings.push(
        `Tool-bias check: motion.${mName}() is used in ${sceneIds.length} scenes (${sceneIds.join(', ')}). Cap distinctive motion helpers to 1–2 purposeful moments unless it is a core Leitmotif.`
      );
    }
  }
  for (const [fxName, sceneIds] of fxUsage.entries()) {
    if (sceneIds.length > 2) {
      warnings.push(
        `Restraint check: api.${fxName}() is used in ${sceneIds.length} scenes (${sceneIds.join(', ')}). Reserve manga/anime punctuation for 1–2 peak emotional turns.`
      );
    }
  }

  // Check against master timeline.json for exact A/V sync
  if (fs.existsSync(tlPath)) {
    const tl = JSON.parse(fs.readFileSync(tlPath, 'utf-8'));
    const audioDur = tl.masterDuration || tl.duration || 0;
    const diff = Math.abs(prevEnd - audioDur);
    if (audioDur > 0 && diff > 0.35) {
      warnings.push(
        `Storyboard ends at ${prevEnd.toFixed(2)}s while master audio is ${audioDur.toFixed(2)}s (delta ${diff.toFixed(2)}s).`
      );
    }
  } else {
    warnings.push(`build/timeline.json not found yet — run audio_pipeline.py before rendering.`);
  }

  return {
    ok: errors.length === 0,
    totalDuration: prevEnd,
    totalFrames: Math.round(prevEnd * fps),
    sceneCount: (sb.scenes || []).length,
    errors,
    warnings,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = process.argv[2];
  if (!target) {
    console.error('Missing project path. Usage: npm run validate -- projects/<name>');
    process.exit(1);
  }
  const projectDir = path.isAbsolute(target) ? target : path.join(ROOT_DIR, target);
  const res = validateStoryboard(projectDir);
  if (res.warnings.length) {
    console.warn('Warnings:\n  - ' + res.warnings.join('\n  - '));
  }
  if (!res.ok) {
    console.error('Validation FAILED:\n  - ' + res.errors.join('\n  - '));
    process.exit(1);
  }
  console.log(
    `Validation PASSED: ${res.sceneCount} scenes | ${res.totalDuration.toFixed(2)}s (${res.totalFrames} frames)`
  );
}
