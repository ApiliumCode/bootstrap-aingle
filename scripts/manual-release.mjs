import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export function plan(targets, args) {
  const [environment, flag, confirmation] = args
  const names = ['staging', 'production']
  if (!names.includes(environment)) throw new Error('Choose staging or production')
  const id = /^[a-f0-9]{32}$/i
  for (const key of names) {
    const target = targets[key]
    if (!target || typeof target.name !== 'string' || !/^[a-z][a-z0-9-]{0,62}$/.test(target.name)
      || target.name.startsWith('replace-') || typeof target.account !== 'string'
      || !id.test(target.account) || typeof target.kv !== 'string' || !id.test(target.kv)) {
      throw new Error('Configure both Worker names, account IDs and KV IDs in deploy/targets.private.json')
    }
  }
  const { staging, production } = targets
  if (staging.name === production.name || staging.kv.toLowerCase() === production.kv.toLowerCase()) {
    throw new Error('Staging and production require distinct Workers and KV namespaces')
  }
  const { name, account, kv } = targets[environment]
  const dryRun = args.length === 1
  if (!dryRun && !(args.length === 3 && flag === '--publish' && confirmation === name)) {
    throw new Error('For a live release supply --publish followed by the selected Worker name')
  }
  return {
    dryRun,
    config: {
      name, account_id: account, main: './worker.production.js',
      compatibility_date: '2025-09-01', workers_dev: false, preview_urls: false,
      kv_namespaces: [{ binding: 'BOOTSTRAP', id: kv }],
    },
  }
}

if (import.meta.main) {
  const targets = JSON.parse(readFileSync(new URL('../deploy/targets.private.json', import.meta.url), 'utf8'))
  const { config, dryRun } = plan(targets, process.argv.slice(2))
  const path = fileURLToPath(new URL('../dist/release-' + randomUUID() + '.json', import.meta.url))
  const wrangler = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url))
  writeFileSync(path, JSON.stringify(config), { flag: 'wx', mode: 0o600 })
  try {
    const args = [wrangler, 'deploy', '--config', path]
    if (dryRun) args.push('--dry-run')
    const result = spawnSync(process.execPath, args, { stdio: 'inherit' })
    if (result.error) throw result.error
    process.exitCode = result.status ?? 1
  } finally {
    unlinkSync(path)
  }
}
