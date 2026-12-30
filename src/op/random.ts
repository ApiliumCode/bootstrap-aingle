import * as MP from '../msgpack/msgpack'
import * as E from 'fp-ts/lib/Either'
import * as KVRandom from '../kv/random'

export async function random(input:MP.MessagePackData):Promise<MP.MessagePackData|Error> {
 try {
  const decoded = KVRandom.QuerySafe.decode(input)
  if (E.isLeft(decoded)) return new Error(JSON.stringify(decoded.left))
  return MP.encode(await KVRandom.random(decoded.right))
 }
 catch {
  return new Error('Peer discovery unavailable')
 }
}
