# Transition from the legacy HTTP directory

## What can move

Córtex 0.17 and Studio can form enrolled witness groups without this Worker.
Keep an HTTP service available for any remaining clients that require it.
An HTTP redirect to a libp2p address cannot translate the two protocols.

| Consumer | Discovery and data | Migration decision |
| --- | --- | --- |
| Córtex witness groups and authorized federation | Separate enrolled transport identities, `aingle://connect/…/p2p/<PeerId>`, Kademlia and rendezvous. Witness receipts and scoped reads use separate protocols. | Enroll members and give each new group at least one reachable approved contact. Prefer two independent contacts. |
| Córtex general P2P | QUIC, explicit `--p2p-peer IP:port`, optional LAN mDNS with the `p2p-mdns` build feature and flag. `--p2p-seed` isolates networks. | Keep peer addresses and network isolation settings. A witness invitation cannot configure these peers. |
| Minimal nodes | Manual socket addresses and local discovery | Keep the existing device configuration. |
| Go, JS, Kotlin, Python and Swift SDKs | No direct Worker references found in the reviewed sources. | Review applications that supply their own network configuration separately. |
| Historical Kitsune conductor and sandbox | Optional `network.bootstrap_service` URL with `QuicBootstrap`. The default URL option is empty. The legacy crates are excluded from the 0.17 workspace. | Check each installed version against a compatible HTTP implementation before changing URLs. |

The relevant engine sources are `Cargo.toml`, `crates/aingle_cortex/WITNESSES.md`,
`crates/aingle_cortex/src/rest/witness/group/internet.rs`, `crates/aingle_cortex/src/p2p/config.rs`,
and `crates/kitsune_p2p/kitsune_p2p/src/spawn/actor/bootstrap.rs`.

## Check an existing HTTP client

1. Inventory the actual configured URL, network mode and build of each client.
   The example hostnames in the old conductor and the historical Worker route
   differ. Verify ownership and routing independently.
2. Run `node scripts/probe.mjs https://directory.example.org/path` with an
   authorized endpoint. The probe checks `now` and `random` for a fresh empty
   36-byte space. It sends no registration and refuses redirects. Plain HTTP
   is limited to loopback. A passing result says nothing about write compatibility.
3. Use a disposable staging namespace and the actual client to register a
   short-lived test identity, retrieve it from a second client and verify the
   signature over the original bytes. Check space isolation and expiration.
   Repeat with a fresh client cache. Avoid copying production KV records.
4. Compare the signed inner map. This Worker accepts exactly the five fields
   in the [API reference](README.md#data-structures). The Rust source in
   `crates/kitsune_p2p/types/src/agent_info.rs` also requires binary
   `meta_info` containing a MessagePack `sgd_storage_arc_half_length`.
   The Worker rejects that six-field map even with a valid signature. The
   Rust decoder requires the missing field on reads. The regression fixture
   in `test/agent_info/signed.ts` models the Rust schema in TypeScript.
   Preserve the client's compatible service if this check fails. Editing any
   signed field invalidates the original signature.

## Cutover and rollback

1. Freeze automatic releases. Inventory active routes, custom domains,
   workers.dev endpoints, deployments and KV bindings in the operator account.
   The previous configuration reused one namespace across both environments.
   Treat it as production until ownership is resolved. Isolate staging in a
   fresh namespace. Keep the existing production namespace and previous
   deployment available for rollback.
2. For Córtex, follow the engine's `WITNESSES.md` enrollment procedure.
   Verify the public bundle out of band. Keep signing keys and transport keys
   separate. Share only approved contact links. Keep HTTP on loopback.
   Start with three disposable nodes and verify discovery, signed receipts,
   restart, denied reads, revocation and reconnection. Studio's
   `tools/test_internet.py` and `tools/test_mesh.py` take a Córtex binary path
   and run these checks on loopback. Test real NAT and relay paths separately
   before a WAN migration.
3. Move one client cohort at a time. Track aggregate counts by route, operation
   and status without collecting payloads, peer IDs or full URLs. Check
   successful and rejected registrations. Observe at least one full expected
   offline/reconnect cycle for every supported cohort. KV expiration alone
   cannot establish that all clients migrated.
4. If discovery, receipts or registrations regress, stop the cutover. Restore
   the last working client URL or contact configuration and the previously
   verified Worker version and KV binding as appropriate. Verify with a
   cold-start client before continuing.
5. Once owners confirm no remaining dependency and the observation window is
   clean, schedule a reversible route withdrawal with a rollback window.
   Archive the repository separately. Retiring secrets, services or stored
   data requires a separate operational decision.

## Manual release

Use Node.js 24 and the locked dependencies. Complete the local tests in the
README first. Copy `deploy/targets.example.json` to the ignored
`deploy/targets.private.json`. Replace all placeholders with reviewed account
IDs, distinct Worker names and distinct KV IDs. Supply credentials through a
scoped operator session only. Ensure the intended account is selected.

```sh
npm run build
node --test test/manual-release.test.mjs
node scripts/manual-release.mjs staging
node scripts/manual-release.mjs production
```

Both commands run Wrangler in dry-run mode. Compare each binding with the
operator inventory. The generated configuration disables workers.dev and
preview URLs and declares no public routes. Manage any approved route
separately. Review existing exposure and rollback settings before updating
an active Worker.

For a live release, supply the exact configured Worker name as confirmation.
Release staging first and run the client checks above. Only after a separate
production review, repeat for production with its own name.

```sh
node scripts/manual-release.mjs staging --publish "$STAGING_WORKER_NAME"
node scripts/manual-release.mjs production --publish "$PRODUCTION_WORKER_NAME"
```

The script guards this release path. It cannot restrict direct dashboard
access, external CI or callers invoking Wrangler independently.
