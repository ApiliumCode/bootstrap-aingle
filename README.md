<p align="center">
  <img src="https://raw.githubusercontent.com/ApiliumCode/aingle/main/assets/aingle.svg" alt="AIngle Logo" width="200"/>
</p>

<h1 align="center">bootstrap-aingle</h1>

<p align="center">
  <strong>CloudFlare Worker bootstrap service for AIngle networks</strong>
</p>

<p align="center">
  <a href="https://github.com/ApiliumCode/bootstrap-aingle/actions"><img src="https://github.com/ApiliumCode/bootstrap-aingle/workflows/CI/badge.svg" alt="CI Status"/></a>
  <a href="https://github.com/ApiliumCode/bootstrap-aingle/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License"/></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/node-24-brightgreen.svg" alt="Node.js"/></a>
</p>

---

## Overview

A [CloudFlare Worker](https://workers.cloudflare.com/) that enables AIngle networks to bootstrap securely. This service allows new nodes to discover existing peers and join the distributed network while mitigating eclipse attacks.

## Why Bootstrap?

AIngle uses a distributed Semantic Graph Data (SGD) architecture where:

- **Data is distributed** across all nodes on the network
- **Nodes communicate** peer-to-peer without central servers
- **New nodes need** a way to find honest peers initially

The bootstrap service provides a secure entry point by:
- Accepting signed agent information via POST API
- Storing data in CloudFlare's key/value store with automatic expiration
- Returning random agents to prevent targeted attacks
- Verifying all cryptographic signatures

## Local verification

Use Node.js 24 and the locked toolchain. Build the Worker and start it on
loopback with a disposable local KV namespace. No Cloudflare login is needed.

```bash
npm ci --ignore-scripts
npm run type-check
npm run build
npx --no-install wrangler dev --local --config test/wrangler.json --ip 127.0.0.1 --port 8787
```

In a second terminal, run `npm test`. The suite sends HTTP requests to the
compiled Worker and checks signed registrations, peer discovery and storage
failures. Stop the local Worker after testing.

## API Reference

All API requests use HTTP POST with MessagePack binary serialization.

### Operations

| Op Header | Description | Request | Response |
|-----------|-------------|---------|----------|
| `put` | Store signed agent info | `AgentInfoSigned` | `null` |
| `random` | Get random agents | `{space, limit}` | `AgentInfoSigned[]` |
| `now` | Get server timestamp | (none) | `number` (ms) |

### Health Check

```bash
# GET request returns "OK"
curl https://your-worker.workers.dev
```

### Data Structures

```typescript
// Signed agent information
interface AgentInfoSigned {
  signature: Uint8Array;  // Ed25519 signature (64 bytes)
  agent: Uint8Array;      // Public key (32 bytes)
  agent_info: Uint8Array; // Serialized AgentInfo
}

// Inner agent info (after validation)
interface AgentInfo {
  space: Uint8Array;      // SGD/SAF hash
  agent: Uint8Array;      // Public key
  urls: string[];         // Network locations
  signed_at_ms: number;   // Unix timestamp
  expires_after_ms: number;
}
```

## Security Considerations

### Mitigations Included

- **Cryptographic verification** - Ed25519 signatures on all data
- **Automatic expiration** - Agent info expires (1 min - 1 hour)
- **Random selection** - Prevents targeted eclipse attacks
- **CloudFlare protection** - Built-in DDoS mitigation

### Future Enhancements

- Trust delegation model (developer-approved keys)
- DPKI integration for identity verification
- Audit logging for cross-reference

## Deployment

1. Fork this repository
2. Configure `wrangler.toml` with your CloudFlare account
3. Deploy: `wrangler publish`
4. Point AIngle conductors to your bootstrap URL

## Part of AIngle

This service is part of the [AIngle](https://github.com/ApiliumCode/aingle) ecosystem - a Semantic DAG framework for IoT and distributed AI applications.

## License

This project retains its [Apache 2.0 license](LICENSE). AIngle Community 0.17 uses [MPL 2.0](https://www.mozilla.org/MPL/2.0/) for the engine. Separate Enterprise modules and services are offered by contract. Earlier engine releases keep their original terms.

---

<p align="center">
  <sub>Maintained by <a href="https://apilium.com">Apilium Technologies</a> - Tallinn, Estonia</sub>
</p>
