<p align="center">
  <img src="https://raw.githubusercontent.com/ApiliumCode/aingle/main/assets/aingle.svg" alt="AIngle Logo" width="200"/>
</p>

<h1 align="center">bootstrap-aingle</h1>

<p align="center">
  <strong>Legacy HTTP peer directory for AIngle</strong>
</p>

<p align="center">
  <a href="https://github.com/ApiliumCode/bootstrap-aingle/actions"><img src="https://github.com/ApiliumCode/bootstrap-aingle/workflows/CI/badge.svg" alt="CI Status"/></a>
  <a href="https://github.com/ApiliumCode/bootstrap-aingle/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License"/></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/node-24-brightgreen.svg" alt="Node.js"/></a>
</p>

---

## Overview

This Cloudflare Worker stores signed, expiring peer records for legacy HTTP
clients. Córtex 0.17 uses its own discovery mechanisms. Its libp2p groups
require enrolled members and cannot accept HTTP registrations.

See the [transition guide](TRANSITION.md) for wire formats, client checks,
operator procedures and rollback criteria. A repository change alone leaves
any running services, DNS and KV data in place.

## Local verification

Use Node.js 24 and the locked toolchain. Build the Worker and start it on
loopback with a disposable local KV namespace. No Cloudflare login is needed.

```bash
npm ci --ignore-scripts
npm run type-check
npm run build
npx --no-install wrangler dev --local --config test/wrangler.json --ip 127.0.0.1 --port 8787
```

In a second terminal, run `npm test` and `node --test test/manual-release.test.mjs`.
The suite sends HTTP requests to the
compiled Worker and checks signed registrations, peer discovery and storage
failures. Stop the local Worker after testing.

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

### Health Check

```bash
# GET request returns "OK"
curl http://127.0.0.1:8787
node scripts/probe.mjs http://127.0.0.1:8787/directory
```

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

## Deployment

CI only builds and tests. The [manual release procedure](TRANSITION.md#manual-release)
requires separate staging and production KV namespaces. No account IDs,
production routes or credentials are required for local verification.

## Part of AIngle

This service is part of the [AIngle](https://github.com/ApiliumCode/aingle) ecosystem - a Semantic DAG framework for IoT and distributed AI applications.

## License

This project retains its [Apache 2.0 license](LICENSE). AIngle Community 0.17 uses [MPL 2.0](https://www.mozilla.org/MPL/2.0/) for the engine. Separate Enterprise modules and services are offered by contract. Earlier engine releases keep their original terms.

---

<p align="center">
  <sub>Maintained by <a href="https://apilium.com">Apilium Technologies</a> - Tallinn, Estonia</sub>
</p>
