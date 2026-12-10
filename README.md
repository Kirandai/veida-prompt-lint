# veida-prompt-lint

Unlimited free AI image generator. Sign in with Google to make pictures and edit your own photos on Veida AI Image v1 with no limit and no card.

`veida-prompt-lint` is a zero-dependency MIT-licensed static linter and CLI for AI image generation prompts, invariant-preserving natural-language photo editing instructions (built for [Veida AI ChatGPT Photo Editor](https://veida.ai/image/chatgpt-image-editor) workflows on [Veida AI](https://veida.ai/)), and Model Context Protocol (MCP) JSON-RPC 2.0 request envelopes.

## Why It Exists

Prompt failures in image generation and photo editing usually come from preventable structural omissions:

- **Missing invariants in photo edits**: Asking a model to swap a background without declaring what must stay fixed (face, pose, wardrobe, subject lighting) causes unwanted identity drift.
- **Unbounded framing**: Omitting explicit aspect ratios (`1:1`, `4:5`, `16:9`, `9:16`, `3:2`) produces inconsistent crops across multi-pass iterations.
- **Contradictory directives**: Mixing incompatible lighting (`pitch dark` + `harsh noon sun`) or mediums (`35mm film` + `8-bit sprite`) degrades visual coherence.

`veida-prompt-lint` catches these issues locally offline in milliseconds and emits plain text, JSON, or SARIF 2.1.0 for CI pipelines and AI coding agents.

## Quick Start

Requires Node.js 20+. Zero external dependencies.

```bash
git clone https://github.com/Kirandai/veida-prompt-lint.git
cd veida-prompt-lint
npm test

# Lint a text-to-image prompt
node bin/veida-prompt-lint.mjs "Editorial portrait of a potter in warm morning window light, 85mm lens, aspect ratio 4:5"

# Lint a photo-edit instruction (enforces invariant preservation)
node bin/veida-prompt-lint.mjs --mode photo-edit "Keep the subject face, hair, and pose unchanged. Replace the indoor background with a sunlit gallery wall, aspect ratio 4:5."

# Emit SARIF 2.1.0 for CI or agent tooling
node bin/veida-prompt-lint.mjs --sarif "minimalist ceramic lamp"
```

## Programmatic API

```js
import { lintPrompt, validateMcpEnvelope, toSarif } from './src/linter.mjs';

const report = lintPrompt(
  'Keep the subject face and jacket unchanged. Replace the street backdrop with soft warm studio lighting, aspect ratio 4:5.',
  { mode: 'photo-edit' }
);
console.log(report);
```

## Running Validated Prompts

- Natural-language photo editing: [Veida AI ChatGPT Photo Editor](https://veida.ai/image/chatgpt-image-editor)
- Unlimited free image generation and photo editing on Veida AI Image v1 after Google sign-in: [Veida AI](https://veida.ai/)
- Hosted MCP endpoint: `https://veida.ai/api/mcp`
- Companion MCP toolkit & Agent Skill: [Kirandai/veida-image-studio](https://github.com/Kirandai/veida-image-studio)

## License

MIT
