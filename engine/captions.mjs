// ============================================================================
// AUTO-CAPTION BINDER (Slices build/timeline.json words into 2-line captions)
// Shrinks long storyboard.json files by ~85% while keeping explicit captions
// 100% backward compatible. Opt-in via scene.captions === "auto" OR
// storyboard.subtitles.autoFromTimeline === true (with scene.captions omitted).
// ============================================================================

const LATIN_RE = /^[A-Za-z0-9.,!?;:'"’\-–—()/%]+$/;
const END_PUNCT_RE = /[.!?।॥]$/;

// Bilingual English + Hindi/Hinglish stop-words automatically blocked from semantic accent highlighting
const STOP_WORDS = new Set([
  // English
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'so', 'as', 'at', 'by', 'for', 'from', 'in', 'into',
  'of', 'on', 'onto', 'out', 'to', 'up', 'with', 'about', 'than', 'then', 'that', 'this', 'these',
  'those', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being', 'do', 'does', 'did', 'has',
  'have', 'had', 'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'it', 'its',
  'we', 'us', 'our', 'you', 'your', 'they', 'them', 'their', 'he', 'him', 'his', 'she', 'her',
  'i', 'me', 'my', 'just', 'very', 'also', 'here', 'there', 'when', 'where', 'how', 'who', 'what',
  // Hindi (Devanagari) & Hinglish fillers/postpositions
  'का', 'की', 'के', 'को', 'में', 'से', 'पर', 'तक', 'ने', 'है', 'हैं', 'था', 'थी', 'थे', 'हो',
  'होता', 'होती', 'होते', 'होगा', 'होगी', 'और', 'या', 'तो', 'भी', 'ही', 'कि', 'जो', 'जब', 'तब',
  'यह', 'ये', 'वह', 'वे', 'इस', 'उस', 'इन', 'उन', 'हम', 'हमें', 'मैं', 'मुझे', 'तुम', 'एक',
  'कर', 'करना', 'करते', 'करता', 'करती', 'किया', 'गया', 'गई', 'रहा', 'रही', 'रहे', 'जाता', 'जाती',
  'नहीं', 'नही', 'ना', 'कि', 'कुछ', 'सब', 'अपना', 'अपने', 'अपनी', 'लिए', 'साथ', 'बाद', 'तरह',
  'ka', 'ki', 'ke', 'ko', 'mein', 'me', 'se', 'par', 'ne', 'hai', 'hain', 'tha', 'thi', 'the',
  'aur', 'ya', 'toh', 'to', 'bhi', 'hi', 'ye', 'yeh', 'woh', 'wo', 'is', 'us', 'hum', 'ek', 'nahi',
]);

function normalizeAccentSet(list) {
  const set = new Set();
  if (!Array.isArray(list)) return set;
  for (const item of list) {
    const k = String(item || '').trim().toLowerCase().replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');
    if (k && !STOP_WORDS.has(k)) set.add(k);
  }
  return set;
}

export function shouldAutoBindCaptions(scene, storyboard) {
  if (!scene) return false;
  if (scene.captions === 'auto') return true;
  if (scene.captions !== undefined) return false; // explicit [] or [...] always wins
  if (scene.renderer === 'editorial-type' && scene.showCaptions !== true) return false;
  return storyboard?.subtitles?.autoFromTimeline === true;
}

export function buildAutoCaptionsForScene(scene, timeline, storyboard = {}) {
  const allWords = Array.isArray(timeline?.words) ? timeline.words : [];
  if (!allWords.length) return [];

  const sStart = Number(scene.start) || 0;
  const sEnd = Number(scene.end) || sStart;
  const maxChars = Math.min(74, Number(storyboard?.subtitles?.maxChars) || 54);
  const maxWords = Number(storyboard?.subtitles?.maxWords) || 8;
  const pauseSplitSec = Number(storyboard?.subtitles?.pauseSplitSec) || 0.42;

  const accents = new Set([
    ...normalizeAccentSet(storyboard?.subtitles?.accentWords),
    ...normalizeAccentSet(scene.accentWords),
  ]);

  const inScene = [];
  for (const w of allWords) {
    const text = String(w.word ?? w.text ?? '').trim();
    if (!text) continue;
    const ws = Number(w.start);
    const we = Number(w.end);
    if (!Number.isFinite(ws) || !Number.isFinite(we)) continue;
    const mid = (ws + we) * 0.5;
    if (mid >= sStart - 0.02 && mid <= sEnd + 0.02) {
      const clean = text.toLowerCase().replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');
      const entry = {
        text,
        start: Math.max(sStart, ws),
        end: Math.min(sEnd, Math.max(ws, we)),
        en: LATIN_RE.test(text),
      };
      if (clean && accents.has(clean)) entry.accent = 'primary';
      inScene.push(entry);
    }
  }
  if (!inScene.length) return [];

  const captions = [];
  let bucket = [];
  let bucketChars = 0;

  const flush = () => {
    if (!bucket.length) return;
    captions.push({
      start: Number(bucket[0].start.toFixed(3)),
      end: Number(bucket[bucket.length - 1].end.toFixed(3)),
      words: bucket,
    });
    bucket = [];
    bucketChars = 0;
  };

  for (let i = 0; i < inScene.length; i++) {
    const w = inScene[i];
    const prev = bucket[bucket.length - 1];
    const nextChars = bucketChars + (bucket.length ? 1 : 0) + w.text.length;
    const gap = prev ? w.start - prev.end : 0;
    const span = bucket.length ? w.end - bucket[0].start : 0;

    if (
      bucket.length > 0 &&
      (gap >= pauseSplitSec ||
        nextChars > maxChars ||
        bucket.length >= maxWords ||
        (span > 4.2 && bucket.length >= 4))
    ) {
      flush();
    }

    bucket.push(w);
    bucketChars += (bucket.length > 1 ? 1 : 0) + w.text.length;

    if (END_PUNCT_RE.test(w.text) && bucket.length >= 2) {
      flush();
    }
  }
  flush();
  return captions;
}

export function resolveStoryboardCaptions(storyboard, timeline) {
  if (!storyboard || !Array.isArray(storyboard.scenes)) return storyboard;
  let anyAuto = false;
  const scenes = storyboard.scenes.map((s) => {
    if (shouldAutoBindCaptions(s, storyboard)) {
      anyAuto = true;
      return { ...s, captions: buildAutoCaptionsForScene(s, timeline, storyboard) };
    }
    return s;
  });
  return anyAuto ? { ...storyboard, scenes } : storyboard;
}
