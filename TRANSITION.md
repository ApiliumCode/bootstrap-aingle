# Transition from the legacy HTTP directory

Bootstrap is retired from the current product. This repository retains the
Worker source, protocol fixtures and local verification only. It no longer
ships a manual publisher, deployment configuration or Wrangler. CI has
read-only permissions. External CI, dashboards and existing deployments
remain under the operator's control. The presence or absence of external
clients cannot be inferred from this repository.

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

## Recover an existing installation

Before any route change, record the responsible operator, rollback window,
last working deployment ID, exact route and DNS settings, Worker name,
account, `BOOTSTRAP` namespace binding and client configuration in the
operator's private inventory. Confirm access to the prior version. Defer
withdrawal if any of these are missing.

1. If a client fails to discover peers, register or retrieve signed records,
   pause migration. Restore the original endpoint and routing. If the Worker
   changed, select the recorded version in the operator account and verify
   its production KV binding independently. Never bind a staging Worker to
   that namespace.
2. Restore the affected client's previous URL and network mode. Run the
   [client checks](#check-an-existing-http-client) with an empty cache.
   Verify a fresh registration and signed read with two authorized test
   clients in isolation. Expired records require fresh signatures. Confirm
   the original route's aggregate success rates before resuming.
3. If an operator needs the historical build and release tools, inspect the
   last pre-retirement revision in a separate checkout. From a clone with
   that revision available, these commands only create a local checkout.

   ```sh
   git worktree add --detach ../bootstrap-recovery efc1bfe282d104deae54aca9f8d8b003feaf80a6
   cd ../bootstrap-recovery
   git rev-parse HEAD
   ```

   Verify the revision against your inventory. Follow that checkout's
   `TRANSITION.md` for local tests, separate staging and production bindings
   and dry runs. A rebuild requires separate operational authorization and
   staging validation with the actual client. The private deployment
   inventory identifies which version actually ran on each route.
