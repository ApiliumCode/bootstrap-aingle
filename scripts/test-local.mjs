import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { Miniflare } from 'miniflare'

async function run(args, env = process.env) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', env })
  const [code, signal] = await once(child, 'exit')
  if (code !== 0) throw new Error('Test process failed with ' + (signal ?? code))
}

const worker = new Miniflare({
  host: '127.0.0.1',
  port: 0,
  cf: false,
  telemetry: { enabled: false },
  workers: [{
    config: {
      name: 'bootstrap-local-test',
      compatibilityDate: '2025-09-01',
      env: { BOOTSTRAP: { type: 'kv', id: 'local-test' } },
    },
    legacy: {
      serviceWorkerScript: readFileSync('dist/worker.production.js', 'utf8'),
    },
  }],
})

try {
  const url = await worker.ready
  await run(['scripts/probe.mjs', new URL('/directory', url).href])
  // Isolate service-worker-mock's global navigator from the local runtime.
  await run([
    '--no-experimental-global-navigator', 'node_modules/mocha/bin/mocha.js',
    '--require', 'source-map-support/register', '--recursive', 'transpiled/test',
  ], { ...process.env, BOOTSTRAP_TEST_PORT: url.port })
} finally {
  await worker.dispose()
}
