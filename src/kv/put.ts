import * as MP from '../msgpack/msgpack'
import * as AgentSigned from '../agent_info/signed'
import * as KV from './kv'
import * as E from 'fp-ts/lib/Either'

// Verify first and store the exact signed bytes. Only acknowledge a completed write.
export async function put(input:MP.MessagePackData):Promise<null> {
 const checked = AgentSigned.AgentInfoSignedSafe.decode(input)
 if (E.isLeft(checked)) throw new Error(JSON.stringify(checked.left))
 const info = checked.right.agent_info
 const key = KV.agentKey(info.space, info.agent)
 const expiration = Math.floor((info.expires_after_ms + info.signed_at_ms) / 1000)
 try {
  await BOOTSTRAP.put(key, input, { expiration })
 }
 catch {
  throw new Error('Peer registration unavailable')
 }
 return null
}
