import { eventDispatch } from '../src/request/dispatch'

// Adapt the legacy fetch handler to Wrangler's local module runtime.
export default {
  fetch(request, env) {
    globalThis.BOOTSTRAP = env.BOOTSTRAP
    return eventDispatch({ request })
  },
}
