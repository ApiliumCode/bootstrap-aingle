import * as Kitsune from '../kitsune/kitsune'
import * as Base64 from '../base64/base64'

// Restores a pubkey given a base64 prefix
function agentFromKey(prefix:Base64.Value, key:string):Kitsune.Agent {
 if (key.indexOf(prefix) === 0) {
  return Base64.toBytes(key.slice(prefix.length))
 }
 throw new Error(`${prefix} prefix not found at start of key ${key}`)
}

// Paginates through the kv list API using the space as a prefix.
// Returns all pubkeys for all agents currently registered in the space.
export async function list(space:Kitsune.Space):Promise<Kitsune.Agent[]> {
 const prefix = Base64.fromBytes(space)
 const keys: Kitsune.Agent[] = []
 let cursor: string | undefined
 for (;;) {
  const page = await BOOTSTRAP.list({ prefix, cursor })
  for (const key of page.keys) keys.push(agentFromKey(prefix, key.name))
  if (page.list_complete === true) return keys
  cursor = page.cursor
 }
}
