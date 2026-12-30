import * as MP from '../msgpack/msgpack'
import * as KVPut from '../kv/put'

export async function put(input:MP.MessagePackData):Promise<MP.MessagePackData|Error> {
 try {
  return MP.encode(await KVPut.put(input))
 }
 catch (e) {
  return e instanceof Error ? e : new Error('Storage operation failed')
 }
}
