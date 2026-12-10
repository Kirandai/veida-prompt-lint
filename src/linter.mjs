/**
 * veida-prompt-lint — Zero-dependency static linter for AI image prompts,
 * invariant-preserving photo edit instructions, and MCP JSON-RPC requests.
 */

const ASPECT_RATIO_RE = /\b(1:1|4:5|5:4|3:2|2:3|16:9|9:16|4:3|3:4|21:9)\b/i;
const LIGHTING_RE = /\b(light|lighting|sunlight|sunlit|daylight|golden hour|window light|softbox|rim light|backlight|overcast|studio|ambient|neon|candlelight|shadow|shadows)\b/i;
const INVARIANT_RE = /\b(keep|preserve|maintain|unchanged|identical|same face|same pose|do not alter|don't alter|leave .* untouched|retain)\b/i;
const EDIT_VERB_RE = /\b(replace|change|swap|remove|add|recolor|adjust|turn into|make the background|change the background)\b/i;

const CONTRADICTIONS = [
  { id: 'lighting-conflict', a: /\b(pitch dark|midnight|nighttime|dark room)\b/i, b: /\b(bright midday|harsh noon sun|sunny midday)\b/i, msg: 'Contradictory lighting directives detected (dark/night vs. bright midday).' },
  { id: 'style-conflict', a: /\b(photorealistic|candid photograph|raw photo|35mm film)\b/i, b: /\b(flat vector icon|pixel art|8-bit sprite|line-art coloring page)\b/i, msg: 'Contradictory medium directives detected (photorealistic vs. flat/pixel illustration).' },
  { id: 'density-conflict', a: /\b(minimalist|clean empty background|sparse)\b/i, b: /\b(cluttered|maximalist|crowded busy scene)\b/i, msg: 'Contradictory composition density directives detected (minimalist vs. cluttered/maximalist).' }
];

export function lintPrompt(prompt, options = {}) {
  const mode = options.mode || 'text-to-image';
  const text = String(prompt || '').trim();
  const findings = [];

  if (!text) {
    findings.push({ rule: 'non-empty', severity: 'error', message: 'Prompt text must not be empty.' });
    return { mode, valid: false, score: 0, findings };
  }

  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 5) {
    findings.push({ rule: 'min-specificity', severity: 'warning', message: 'Prompt has fewer than 5 words; add concrete subject, setting, and framing details.' });
  }
  if (text.length > 1500) {
    findings.push({ rule: 'max-length', severity: 'warning', message: `Prompt length (${text.length} chars) exceeds 1500 chars; split multi-step edits into sequential passes.` });
  }

  if (!ASPECT_RATIO_RE.test(text)) {
    findings.push({ rule: 'explicit-aspect-ratio', severity: 'warning', message: 'No explicit aspect ratio found (e.g., 1:1, 4:5, 16:9, 9:16, 3:2).' });
  }

  if (!LIGHTING_RE.test(text)) {
    findings.push({ rule: 'lighting-specified', severity: 'info', message: 'No lighting cue detected; specifying lighting direction improves consistency.' });
  }

  if (mode === 'photo-edit') {
    if (!INVARIANT_RE.test(text)) {
      findings.push({ rule: 'photo-edit-invariants', severity: 'error', message: 'Photo-edit mode should explicitly name what must stay unchanged (e.g., face, pose, lighting, clothing) before describing the change.' });
    }
    if (!EDIT_VERB_RE.test(text)) {
      findings.push({ rule: 'photo-edit-action', severity: 'warning', message: 'Photo-edit prompt lacks an explicit edit verb (replace, swap, remove, adjust, recolor).' });
    }
  }

  for (const c of CONTRADICTIONS) {
    if (c.a.test(text) && c.b.test(text)) {
      findings.push({ rule: c.id, severity: 'error', message: c.msg });
    }
  }

  const commaParts = text.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const dupes = commaParts.filter((item, idx) => commaParts.indexOf(item) !== idx);
  if (dupes.length > 0) {
    findings.push({ rule: 'duplicate-clauses', severity: 'warning', message: `Duplicate prompt clauses found: ${[...new Set(dupes)].join(', ')}` });
  }

  const errors = findings.filter(f => f.severity === 'error').length;
  const warnings = findings.filter(f => f.severity === 'warning').length;
  const score = Math.max(0, 100 - errors * 35 - warnings * 15 - findings.filter(f => f.severity === 'info').length * 5);

  return { mode, valid: errors === 0, score, wordCount: words.length, findings };
}

export function validateMcpEnvelope(payload) {
  const issues = [];
  if (!payload || typeof payload !== 'object') {
    return { valid: false, issues: ['Payload must be a JSON object.'] };
  }
  if (payload.jsonrpc !== '2.0') issues.push('Field "jsonrpc" must equal "2.0".');
  if (typeof payload.method !== 'string' || !payload.method.trim()) issues.push('Field "method" must be a non-empty string.');
  if (payload.id === undefined || payload.id === null) issues.push('Field "id" is required for JSON-RPC requests.');
  return { valid: issues.length === 0, issues };
}

export function toSarif(result, sourceUri = 'prompt.txt') {
  return {
    version: '2.1.0',
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    runs: [
      {
        tool: {
          driver: {
            name: 'veida-prompt-lint',
            version: '0.1.0',
            informationUri: 'https://github.com/Kirandai/veida-prompt-lint'
          }
        },
        results: result.findings.map(f => ({
          ruleId: f.rule,
          level: f.severity === 'info' ? 'note' : f.severity,
          message: { text: f.message },
          locations: [{ physicalLocation: { artifactLocation: { uri: sourceUri } } }]
        }))
      }
    ]
  };
}
