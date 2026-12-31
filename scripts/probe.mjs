// Read-only compatibility check against a caller-selected HTTP directory.
import { randomBytes } from 'node:crypto'
import { encode, decode } from '@msgpack/msgpack'

const endpoint = new URL(process.argv[2])
const loopback = ['127.0.0.1', '[::1]'].includes(endpoint.hostname)
if (endpoint.username || endpoint.password || endpoint.hash || endpoint.search ||
    !(endpoint.protocol === 'https:' || (loopback && endpoint.protocol === 'http:'))) {
  throw new Error('Supply an HTTPS endpoint or loopback HTTP URL without credentials, query or fragment')
}

async function post(op, input) {
  const response = await fetch(endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
    headers: { 'X-Op': op, 'Content-Type': 'application/octet' }, body: encode(input),
  })
  if (!response.ok) throw new Error(op + ' returned HTTP ' + response.status)
  const chunks = []
  let length = 0
  for await (const chunk of response.body) {
    length += chunk.length
    if (length > 4096) throw new Error('Oversized response')
    chunks.push(chunk)
  }
  return decode(Buffer.concat(chunks))
}

const now = await post('now', null)
if (!Number.isSafeInteger(now) || now < 1_000_000_000_000) throw new Error('Expected Unix milliseconds')
const peers = await post('random', { space: randomBytes(36), limit: 1 })
if (!Array.isArray(peers) || peers.length !== 0) throw new Error('Expected an empty random space')
console.log('HTTP MessagePack now and random passed. No registration was sent.')
