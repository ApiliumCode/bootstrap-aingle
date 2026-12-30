import * as MP from '../msgpack/msgpack'
import { Key, agentKey } from '../kv/kv'
import * as Kitsune from '../kitsune/kitsune'

// A missing record is MessagePack null. A failed read must reject the lookup.
export async function get(key:Key):Promise<MP.MessagePackData> {
 const space = key.slice(0, Kitsune.spaceLength)
 const agent = key.slice(Kitsune.spaceLength)
 const value = await BOOTSTRAP.get(agentKey(space, agent), 'arrayBuffer')
 return value === null ? MP.encode(null) : new Uint8Array(value)
}
