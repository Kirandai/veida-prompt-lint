#!/usr/bin/env node
import fs from 'node:fs';
import { lintPrompt, toSarif } from '../src/linter.mjs';

const args = process.argv.slice(2);
let mode = 'text-to-image';
let format = 'text';
let file = '';
const positional = [];

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--mode' && args[i + 1]) { mode = args[++i]; }
  else if (args[i] === '--json') { format = 'json'; }
  else if (args[i] === '--sarif') { format = 'sarif'; }
  else if (args[i] === '--file' && args[i + 1]) { file = args[++i]; }
  else if (args[i] === '--help' || args[i] === '-h') {
    console.log('Usage: veida-prompt-lint [--mode text-to-image|photo-edit|image-to-image] [--json|--sarif] [--file path | "prompt text"]');
    process.exit(0);
  } else {
    positional.push(args[i]);
  }
}

const input = file ? fs.readFileSync(file, 'utf8') : positional.join(' ');
const result = lintPrompt(input, { mode });

if (format === 'json') {
  console.log(JSON.stringify(result, null, 2));
} else if (format === 'sarif') {
  console.log(JSON.stringify(toSarif(result, file || 'stdin'), null, 2));
} else {
  console.log(`[${result.valid ? 'PASS' : 'FAIL'}] mode=${result.mode} score=${result.score}/100`);
  for (const f of result.findings) {
    console.log(`  - (${f.severity}) ${f.rule}: ${f.message}`);
  }
}

process.exit(result.valid ? 0 : 1);
