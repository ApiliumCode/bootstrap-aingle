import { strict as assert } from 'assert'
import { put } from '../../src/op/put'
import { random } from '../../src/op/random'
import { encode } from '../../src/msgpack/msgpack'
import { aliceAgentVaporSignedRaw as alice } from '../fixture/agents'
import { vaporChatSpace } from '../fixture/spaces'
import { agentKey } from '../../src/kv/kv'

describe('storage failures', () => {
 const previous = Object.getOwnPropertyDescriptor(globalThis, 'BOOTSTRAP')
 afterEach(() => {
  if (previous) Object.defineProperty(globalThis, 'BOOTSTRAP', previous)
  else Reflect.deleteProperty(globalThis, 'BOOTSTRAP')
 })

 it('never acknowledges a rejected KV write', async () => {
  let writes = 0
  Object.defineProperty(globalThis, 'BOOTSTRAP', { configurable: true, value: {
   async put() { writes++; throw new Error('KV write failed') },
  } })
  const result = await put(encode(alice))
  assert.equal(writes, 1)
  assert.ok(result instanceof Error)
  assert.doesNotMatch(result.message, /KV (read|write) failed/)
 })

 it('never returns a failed KV read as a peer', async () => {
  const name = agentKey(vaporChatSpace, alice.agent)
  Object.defineProperty(globalThis, 'BOOTSTRAP', { configurable: true, value: {
   async list() { return { list_complete: true, keys: [{ name }] } },
   async get() { throw new Error('KV read failed') },
  } })
  const result = await random(encode({ space: vaporChatSpace, limit: 1 }))
  assert.ok(result instanceof Error)
  assert.doesNotMatch(result.message, /KV (read|write) failed/)
 })
})
