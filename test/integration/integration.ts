import fetch = require('node-fetch')
import * as Agents from '../fixture/agents'
import { vaporChatSpace, wikiSpace, emptySpace } from '../fixture/spaces'
import * as MP from '../../src/msgpack/msgpack'
import * as Crypto from '../../src/crypto/crypto'
import { strict as assert } from 'assert'
import * as Kitsune from '../../src/kitsune/kitsune'
import * as _ from 'lodash'

describe('integration tests', () => {

 const port = process.env.BOOTSTRAP_TEST_PORT
 if (!port || !/^\d{1,5}$/.test(port)) throw new Error('Run npm test with local KV')
 const url = 'http://127.0.0.1:' + port

 function post(op:string, body:unknown):Promise<fetch.Response> {
  return fetch(url, {
   redirect: 'error',
   method: 'post',
   body: Buffer.from(MP.encode(body)),
   headers: { 'Content-Type': 'application/octet', 'X-Op': op },
  })
 }

 it('should GET correctly', async function() {
  this.timeout(0)

  let ok = await fetch(url, { redirect: 'error' }).then(res => res.text())

  assert.deepEqual(
   'OK',
   ok,
  )

 })

 it('should handle POST errors', async function() {

  // needs an extended timeout to post everything
  this.timeout(0)

  // any bad signature must not POST
  let badSignature = _.cloneDeep(Agents.aliceAgentVaporSignedRaw)
  badSignature.signature = new Uint8Array(Array(Kitsune.signatureLength)).fill(1)

  let badSignatureErr = await post('put', badSignature)
  assert.deepEqual(
   badSignatureErr.status,
   500,
  )

  assert.ok(
   (await badSignatureErr.text())
   .includes('Signature does not verify for agent and agent_info data.')
  )

  let badSpace = Uint8Array.from([1, 2, 3])

  let badRandomQuery = {
   space: badSpace,
   limit: 5,
  }
  let badRandomQueryErr = await post('random', badRandomQuery)
  assert.deepEqual(
   badRandomQueryErr.status,
   500,
  )
  assert.ok(
   (await badRandomQueryErr.text())
   .includes('length must be exactly 36')
  )

 })

 it('keeps the original signed bytes when a six-field replacement is rejected', async () => {
  const space = new Uint8Array(Kitsune.spaceLength).fill(3)
  const { agent, urls, signed_at_ms, expires_after_ms } = Agents.aliceAgentVapor
  // Deliberately use a different key order from the decoder's schema.
  const info = { urls, agent, space, expires_after_ms, signed_at_ms }
  const sign = (agent_info:Uint8Array) => ({
   agent_info, agent, signature: Crypto.sign(agent_info, Agents.alice.secretKey),
  })
  const original = sign(MP.encode(info))
  const meta_info = MP.encode({ sgd_storage_arc_half_length: 1 })
  const replacement = sign(MP.encode({ ...info, meta_info }))
  assert.equal((await post('put', original)).status, 200)
  assert.equal((await post('put', replacement)).status, 500)
  const response = await post('random', { space, limit: 1 })
  assert.equal(response.status, 200)
  assert.deepEqual(MP.decode(Uint8Array.from(await response.buffer())), [MP.encode(original)])
 })

 it('should POST correctly', async function() {

  // needs an extended timeout to post everything
  this.timeout(0)

  let doApi = async (op:string, body:unknown):Promise<unknown> => {
   let buffer = await post(op, body)
   .then(res => {
    // For debugging errors.
    if (res.status !== 200) {
     console.log(res)
    }
    return res.buffer()
   })
   return MP.decode(Uint8Array.from(buffer))
  }

  // now
  let now = await doApi('now', null)
  if (typeof now === 'number') {
   assert.ok(Number.isInteger(now))
   assert.ok(now > 1604318591241)
  }
  else {
   assert.ok(false, 'now not a number')
  }

  // put alice and bob
  for (let agent of [Agents.aliceAgentVaporSignedRaw, Agents.aliceAgentWikiSignedRaw, Agents.bobAgentVaporSignedRaw]) {
   assert.deepEqual(
    await doApi('put', agent),
    null
   )
  }

  // random list
  let randomOne = await doApi('random', {
   space: vaporChatSpace,
   limit: 1,
  })
  // alice or bob is fine
  try {
   assert.deepEqual(
    randomOne,
    [ MP.encode(Agents.bobAgentVaporSignedRaw) ]
   )
  } catch (e) {
   assert.deepEqual(
    randomOne,
    [ MP.encode(Agents.aliceAgentVaporSignedRaw) ]
   )
  }

  let randomTwo = await doApi('random', {
   space: vaporChatSpace,
   limit: 2,
  })
  // either order is fine but we need both
  try {
   assert.deepEqual(
    randomTwo,
    [
     MP.encode(Agents.aliceAgentVaporSignedRaw),
     MP.encode(Agents.bobAgentVaporSignedRaw),
    ],
   )
  } catch (e) {
   assert.deepEqual(
    randomTwo,
    [
     MP.encode(Agents.bobAgentVaporSignedRaw),
     MP.encode(Agents.aliceAgentVaporSignedRaw),
    ],
   )
  }

  let randomOversubscribed = await doApi('random', {
   space: wikiSpace,
   limit: 2,
  })
  assert.deepEqual(
   randomOversubscribed,
   [ MP.encode(Agents.aliceAgentWikiSignedRaw) ],
  )
  let randomEmpty = await doApi('random', {
   space: emptySpace,
   limit: 2,
  })
  assert.deepEqual(
   randomEmpty,
   [ ],
  )

 })

})
