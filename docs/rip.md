# RIP Dynamic Routing

Replace the static routes with RIPv2 while preserving the interfaces, addressing, and DHCP servers. Use a direct WinBox management connection to the router you are editing whenever possible.

## Set up RIPv2

1. On each router, open **Routing → RIP → Instances**. Add or update one enabled instance named `lab-rip`. Choose IPv4 (**AFI ip**) and **main** for the VRF and routing table where shown. Under **Redistribute**, select only **connected**. Leave default-route origination off and use the default timers.
2. In **Interface Templates**, add a template for each interface below. In every template select instance `lab-rip`, set **Interfaces** to the specified port, leave **Mode** unset for regular multicast, and leave the default cost and split-horizon settings. Ensure the templates are enabled.

| Router | Transit interfaces |
| --- | --- |
| R1 | `ether3` |
| R2 | `ether2`, `ether3` |
| R3 | `ether2` |

Connected redistribution advertises the two endpoint LANs without running RIP on the LAN bridges. On reused routers, review connected prefixes first so you advertise only the isolated lab networks.

## Switch from static routes and verify

1. In **Routing → RIP → Neighbors**, watch for R1 to learn `10.0.12.2`, R2 to learn `10.0.12.1` and `10.0.23.2`, and R3 to learn `10.0.23.1`. Allow roughly one update interval, about 30 seconds, before troubleshooting.
2. In **IP → Routes**, disable the six `Lab static` entries on the three routers. Keep the entries available for recovery. Static routes at distance 1 can otherwise remain preferred over RIP.
3. Verify **active RIP** entries for `192.168.30.0/24` on R1 and R2, and for `192.168.88.0/24` on R2 and R3. R1 and R3 should also learn the nonadjacent transit subnet. Check the next hop against the [static route table](static-routing.md).
4. Repeat the PC ping and traceroute to `192.168.30.1`, then test the phone as in [Wireless LAN](wireless-lan.md). If routes are absent, check the active transit links, IPv4 instance, enabled templates, connected redistribution, and any lab firewall policy for UDP 520. Re-enable the six static routes if you need to recover the earlier state.

## Observe convergence

1. Start `ping -t 192.168.30.1` from the PC. Disconnect the R2–R3 cable once. Note when replies stop and what happens to the RIP route on R2 and R1. R2 can detect local link loss immediately. A remote route may age out if an update does not withdraw it.
2. Reconnect the cable. Record when the route returns and when the pings resume, then stop the PC test with **Ctrl+C**. Explain why the linear topology has no alternate path during the outage.

[MikroTik RIP instance reference](https://manual.mikrotik.com/docs/cli-reference/routing/rip/instance/) · [Interface template reference](https://manual.mikrotik.com/docs/cli-reference/routing/rip/interface-template/)
