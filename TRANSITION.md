# Peer discovery after Bootstrap

The retired HTTP directory stored signed peer advertisements. An HTTP URL
cannot serve as a libp2p contact or a QUIC socket address. Remove obsolete
directory URLs from configuration templates and select the discovery method
for the network you operate.

## Córtex 0.17 and Studio

| Network | How to connect |
| --- | --- |
| Witness groups and authorized federation | Enroll each member with a separate transport identity. Verify the public bundle out of band and share a reachable approved `aingle://connect/…/p2p/<PeerId>` contact. Prefer two independent contacts. |
| General P2P | Configure a reachable QUIC peer with `--p2p-peer IP:port`. Keep the network's `--p2p-seed` setting. LAN discovery requires the optional `p2p-mdns` build feature and flag. |
| Minimal nodes | Use the device's manual socket addresses or local discovery. |

Follow the [witness enrollment guide](https://github.com/ApiliumCode/aingle/blob/main/crates/aingle_cortex/WITNESSES.md)
for group membership. Keep signing keys separate from transport keys. A
witness invitation applies only to its group. Applications that supply their
own peer configuration need to update it independently.

## Verify the network

Start a node with an empty peer cache and confirm that it reaches an
approved contact. Restart it and check reconnection. For witness groups,
verify signed receipts, denied reads and revocation. Test NAT and relay
paths on the intended network. A loopback check covers local behavior only.

## Historical records

At [`340948d`](https://github.com/ApiliumCode/bootstrap-aingle/commit/340948d6f6cbc6c599e5ed97d30a3c60046aaba0),
the Worker expected a five-field signed record. Some historical Kitsune
clients required a sixth field, `meta_info`. Editing the signed payload
invalidates its signature. Old advertisements grant no membership in a
current witness group and should be excluded from enrollment.
