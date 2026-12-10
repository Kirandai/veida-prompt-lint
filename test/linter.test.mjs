import test from 'node:test';
import assert from 'node:assert/strict';
import { lintPrompt, validateMcpEnvelope, toSarif } from '../src/linter.mjs';

test('passes well-structured text-to-image prompt', () => {
  const r = lintPrompt('Editorial portrait of a potter in warm morning window light, 85mm lens, shallow depth of field, aspect ratio 4:5');
  assert.equal(r.valid, true);
  assert.equal(r.score, 100);
  assert.equal(r.findings.length, 0);
});

test('flags missing invariants in photo-edit mode', () => {
  const r = lintPrompt('Replace the background with a sunlit studio wall, warm window light, aspect ratio 4:5', { mode: 'photo-edit' });
  assert.equal(r.valid, false);
  assert.ok(r.findings.some(f => f.rule === 'photo-edit-invariants'));
});

test('passes invariant-preserving photo-edit prompt', () => {
  const r = lintPrompt('Keep the subject face, hair, and pose unchanged. Replace the indoor background with a warm sunlit plaster gallery wall, aspect ratio 4:5.', { mode: 'photo-edit' });
  assert.equal(r.valid, true);
  assert.equal(r.score, 100);
});

test('catches contradictory lighting directives', () => {
  const r = lintPrompt('Portrait in pitch dark midnight studio with harsh noon sun, aspect ratio 1:1');
  assert.equal(r.valid, false);
  assert.ok(r.findings.some(f => f.rule === 'lighting-conflict'));
});

test('validates MCP JSON-RPC 2.0 envelope and emits SARIF', () => {
  const ok = validateMcpEnvelope({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(ok.valid, true);
  const bad = validateMcpEnvelope({ jsonrpc: '1.0', method: '' });
  assert.equal(bad.valid, false);
  const sarif = toSarif(lintPrompt('minimalist chair'));
  assert.equal(sarif.version, '2.1.0');
  assert.ok(sarif.runs[0].results.length > 0);
});
