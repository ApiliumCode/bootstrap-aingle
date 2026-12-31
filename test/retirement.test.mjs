import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import test from 'node:test'

const read = (file) => readFileSync(file, 'utf8')
const releaseCommand =
  /\b(?:wrangler|cloudflared|deploy|publish|manual-release|CLOUDFLARE_\w+|CF_API_\w+|secrets|api\.cloudflare\.com)\b/i

test('the compatibility package is private and has no release tooling', () => {
  const manifest = JSON.parse(read('package.json'))
  const lock = JSON.parse(read('package-lock.json'))
  assert.equal(manifest.private, true)
  assert.doesNotMatch(JSON.stringify(manifest.scripts), releaseCommand)
  assert.deepEqual(Object.keys(lock.packages).filter((key) => key.endsWith('/wrangler')), [])
  for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    assert.equal(manifest[section]?.wrangler, undefined)
  }
})

test('no Worker configuration or release helper ships with the archive', () => {
  const files = globSync(
    ['**/wrangler*.{toml,json,jsonc}', 'deploy/targets.example.json', 'scripts/manual-release.mjs'],
    { exclude: ['node_modules', 'dist', 'transpiled'] },
  )
  assert.deepEqual(files, [])
  for (const file of globSync(['scripts/*.*', 'shell.nix', 'Dockerfile'])) {
    assert.doesNotMatch(read(file), releaseCommand, file)
  }
})

test('workflows only verify compatibility with read-only permissions', () => {
  const workflows = globSync('.github/workflows/*.{yml,yaml}')
  assert.ok(workflows.length > 0)
  for (const file of workflows) {
    const workflow = read(file)
    assert.match(workflow, /^permissions:\s+contents: read\s*$/m, file)
    assert.doesNotMatch(workflow, /:\s*write(?:-all)?\b/i, file)
    assert.doesNotMatch(workflow, releaseCommand, file)
  }
  assert.match(read('.github/workflows/test.yml'), /node --test test\/retirement\.test\.mjs/)
})
