<p align="center">
  <img src="https://raw.githubusercontent.com/ApiliumCode/aingle/main/assets/aingle.svg" alt="AIngle Logo" width="200"/>
</p>

<h1 align="center">bootstrap-aingle</h1>

<p align="center">
  <strong>Retired from AIngle 0.17 · Legacy HTTP compatibility only</strong>
</p>

<p align="center">
  <a href="https://github.com/ApiliumCode/bootstrap-aingle/actions"><img src="https://github.com/ApiliumCode/bootstrap-aingle/workflows/CI/badge.svg" alt="CI Status"/></a>
  <a href="https://github.com/ApiliumCode/bootstrap-aingle/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License"/></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/node-24-brightgreen.svg" alt="Node.js"/></a>
</p>

---

## Overview

This repository preserves the Cloudflare Worker and its signed HTTP protocol
for historical clients. The package is private. There is no release workflow,
deployment CLI or manual publisher. Córtex 0.17 uses its own discovery
mechanisms. Its libp2p groups require enrolled members and cannot accept HTTP
registrations.

See the [transition guide](TRANSITION.md) for wire formats, client checks,
operator procedures and rollback criteria. A repository change alone leaves
any running services, DNS and KV data in place.

## Local verification

Use Node.js 24. The checks require no Cloudflare account or credentials.

```bash
node --test test/retirement.test.mjs
npm ci --ignore-scripts --no-audit --no-fund
npm audit --include=dev --audit-level=high
npm run type-check
npm test
```

The retirement checks cover package publication, release tooling and CI.
The audit queries the npm registry and includes the local test runtime.
Miniflare currently pins `ws` 8.23.1. Keep the scoped override until the
runtime ships a patched version and the complete dependency audit passes.
`npm test` builds the Worker, starts Miniflare on a temporary loopback port
with disposable KV, runs the read-only probe and tests signed registrations,
peer discovery and storage failures. It stops the runtime on completion.

## API Reference

Use HTTP POST with MessagePack, `Content-Type: application/octet` and the
`X-Op` header. The response to `random` is an array of binary blobs. Decode
each blob separately to recover the original signed envelope.

### Operations

| Op Header | Description | Request | Response |
|-----------|-------------|---------|----------|
| `put` | Store signed agent info | `AgentInfoSigned` | `null` |
| `random` | Get random agents | `{space, limit}` | `Uint8Array[]` |
| `now` | Get server timestamp | MessagePack nil | `number` (ms) |

GET returns `OK`. The [client checks](TRANSITION.md#check-an-existing-http-client)
explain how to verify an authorized endpoint before changing a client URL.

### Data Structures

```typescript
// Signed agent information
interface AgentInfoSigned {
  signature: Uint8Array;  // Ed25519 signature (64 bytes)
  agent: Uint8Array;      // 32-byte public key + 4 location bytes
  agent_info: Uint8Array; // Serialized AgentInfo
}

// Inner agent info (after validation)
interface AgentInfo {
  space: Uint8Array;      // 36 bytes
  agent: Uint8Array;      // Same 36 bytes as the outer agent
  urls: string[];         // Network locations
  signed_at_ms: number;   // Unix timestamp
  expires_after_ms: number;
}
```

## Security Considerations

The Worker verifies Ed25519 registrations and accepts advertised lifetimes
of one minute to one hour. Sampling uses `Math.random()`. Peers still need
to validate received records and apply their own trust policy. A signed
registration grants no membership in a Córtex group.

## Existing installations

Keep the last working HTTP endpoint available until its owner confirms that
all dependent clients have migrated. In particular, historical Rust clients
that require a signed `meta_info` field need a compatible endpoint. See the
[rollback procedure](TRANSITION.md#recover-an-existing-installation).

## License

This project retains its [Apache 2.0 license](LICENSE). AIngle Community 0.17 uses [MPL 2.0](https://www.mozilla.org/MPL/2.0/) for the engine. Separate Enterprise modules and services are offered by contract. Earlier engine releases keep their original terms.

---

<p align="center">
  <sub>Maintained by <a href="https://apilium.com">Apilium Technologies</a> - Tallinn, Estonia</sub>
</p>
