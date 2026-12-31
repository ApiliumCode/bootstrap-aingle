// Copyright 2026 Apilium Technologies OÜ
// SPDX-License-Identifier: Apache-2.0

import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const read = (file) => git('show', ':' + file)
const files = [
  '.github/verify-retirement.mjs',
  '.github/workflows/test.yml',
  '.gitignore',
  'LICENSE',
  'README.md',
  'TRANSITION.md',
]

// The archive has no Worker, deployment credentials, package manifest or symlinks.
assert.deepEqual(
  git('ls-files', '-z', '--format=%(objectmode) %(path)').split('\0').slice(0, -1),
  files.map((name) => '100644 ' + name),
)

const workflow = read('.github/workflows/test.yml')
assert.deepEqual(
  workflow.split('\n').map((line) => line.trim()).filter((line) => /^(?:- )?(?:uses|run):/.test(line)),
  [
    '- uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6',
    'run: node .github/verify-retirement.mjs',
  ],
)
assert.match(workflow, /^  contents: read$/m)
assert.match(workflow, /^ +persist-credentials: false$/m)
assert.doesNotMatch(workflow, /:\s*write(?:-all)?\b|\bsecrets[.\[]|\b(?:npm|npx|wrangler|cloudflared)\b/i)
assert.equal(
  createHash('sha256').update(read('LICENSE')).digest('hex'),
  '62c7a1e35f56406896d7aa7ca52d0cc0d272ac022b5d2796e7d6905db8a3636a',
)
const readme = read('README.md')
for (const notice of [
  '[Apache 2.0 license](LICENSE)', 'AIngle Community', '[MPL 2.0](https://www.mozilla.org/MPL/2.0/)',
  'Apilium Technologies', 'Cloudflare, Inc.', '340948d6f6cbc6c599e5ed97d30a3c60046aaba0',
]) {
  assert.ok(readme.includes(notice), 'Missing notice: ' + notice)
}
