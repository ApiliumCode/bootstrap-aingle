import test from 'node:test'
import assert from 'node:assert/strict'
import { plan } from '../scripts/manual-release.mjs'

const targets = {
  staging: { name: 'test-stage', account: 'a'.repeat(32), kv: 'b'.repeat(32) },
  production: { name: 'test-prod', account: 'a'.repeat(32), kv: 'c'.repeat(32) },
}

test('requires a target, defaults to dry run and binds only that target', () => {
  assert.throws(() => plan(targets, []))
  assert.throws(() => plan(targets, ['other']))
  const { config, dryRun } = plan(targets, ['staging'])
  assert.equal(dryRun, true)
  assert.equal(config.name, targets.staging.name)
  assert.equal(config.workers_dev, false)
  assert.equal(config.preview_urls, false)
  assert.deepEqual(config.kv_namespaces, [{ binding: 'BOOTSTRAP', id: targets.staging.kv }])
})

test('rejects shared KV, reused service names and missing identifiers', () => {
  for (const change of [{ kv: targets.staging.kv.toUpperCase() }, { name: targets.staging.name }, { kv: '' }, { account: 'TODO' }]) {
    const bad = { ...targets, production: { ...targets.production, ...change } }
    assert.throws(() => plan(bad, ['staging']))
    assert.throws(() => plan(bad, ['production']))
  }
})

test('publishing requires the exact environment and Worker name', () => {
  assert.throws(() => plan(targets, ['production', '--publish']))
  assert.throws(() => plan(targets, ['production', '--publish', 'test-stage']))
  assert.throws(() => plan(targets, ['production', '--publish', 'test-prod', '--route']))
  assert.equal(plan(targets, ['production', '--publish', 'test-prod']).dryRun, false)
})
