# RIP Dynamic Routing

Complete the [static routing](static-routing.md) and [wireless](wireless-lan.md) checks first. Keep the static routes enabled while you set up RIP. Use a direct WinBox management connection for the route change.

## Set up RIPv2

1. On each router, open **Routing → RIP → Instances → New**. The tab may be labeled **Instance**. Set **Name** to `lab-rip`, **AFI** to **IPv4**, and **Redistribute** to **connected** only. Use **main** where VRF or Routing Table is shown. Keep default-route origination off and click **OK**. Reuse an existing lab instance if present.
2. Open **Interface Templates → New**. Set **Instance** to `lab-rip`, select one port from the table in **Interfaces**, leave **Mode** unset, and click **OK**. Repeat for each listed port. Confirm the instance and templates are enabled.

    [![WinBox 3 with RouterOS 7, showing RIP Interface Templates and the Instance and Interfaces fields](https://miro.medium.com/v2/resize%3Afit%3A1400/1%2A3hF-zDvWK7raDCrHygj4WA.png)](https://miro.medium.com/v2/resize%3Afit%3A1400/1%2A3hF-zDvWK7raDCrHygj4WA.png)

    *WinBox 3 screenshot on RouterOS 7. In WinBox 4, use **New** in place of the toolbar **+**.*

| Router | Transit interfaces |
| --- | --- |
| R1 | `ether3` |
| R2 | `ether2`, `ether3` |
| R3 | `ether2` |

The **connected** setting advertises the two LANs. Run RIP on the listed transit ports only.

## Which route wins?

**Static routes and RIP can coexist.** For the same destination prefix in the same routing table, RouterOS prefers the eligible route with the lower administrative distance. The static route at **1** wins over RIP at **120** as long as its next hop is usable. A more-specific prefix wins for matching packets even if it has a higher distance. RIP's hop count is a separate metric used to compare RIP paths.

| R2 routes to `192.168.30.0/24` | Active route |
| --- | --- |
| Static enabled at distance `1`, RIP learned at `120` | Static |
| Static disabled, RIP learned at `120` | RIP |
| Static re-enabled at distance `130`, RIP learned at `120` | RIP. The static route can serve as a backup if its next hop is still usable. |

## Switch to RIP and verify

1. In **Routing → RIP → Neighbors**, confirm R1 sees `10.0.12.2`, R2 sees both `10.0.12.1` and `10.0.23.2`, and R3 sees `10.0.23.1`. Allow about 30 seconds. If neighbors are missing, check both ends of the transit link, the enabled templates and UDP 520 before proceeding.

    [![WinBox 3 with RouterOS 7, showing RIP Neighbors and dynamic RIP routes](https://miro.medium.com/v2/resize%3Afit%3A1400/1%2APXSY-wi9qn6R0S4w1Z9tuw.png)](https://miro.medium.com/v2/resize%3Afit%3A1400/1%2APXSY-wi9qn6R0S4w1Z9tuw.png)

    *WinBox 3 screenshot on RouterOS 7. Look for the **A** (active) and **r** (RIP) flags when checking routes.*

2. On R2, open **IP → Routes**. Find `192.168.30.0/24`. Record the active **static** entry and its distance. To inspect both route candidates, use **Routing → Routes**. Start with R2 because it learns this prefix directly from R3.
3. Select that static entry and click **Disable**. Check that the **RIP** entry becomes active through `10.0.23.2`. If it does not, re-enable the static entry and check R3's bridge address and **Redistribute → connected**. A ping or traceroute can look identical before and after because both routes use the same next hop.
4. In **IP → Routes** on each router, disable the remaining `Lab static` entries from the [route table](static-routing.md). Keep them disabled for the RIP exercise. Verify active RIP routes to the remote LANs on all three routers. Check the next hops against the static-route table.
5. From the PC, run `ping 192.168.30.1` and `tracert -d 192.168.30.1`. Repeat the phone check in [Wireless LAN](wireless-lan.md). Re-enable the lab static entries if you need to roll back.

## Observe convergence

1. Start `ping -t 192.168.30.1` from the PC. Disconnect the R2–R3 cable once. Note when replies stop and what happens to the RIP route on R2 and R1. R2 can detect local link loss immediately. A remote route may age out if an update does not withdraw it.
2. Reconnect the cable. Record when the route returns and when the pings resume, then stop the PC test with **Ctrl+C**. Explain why the linear topology has no alternate path during the outage.

[RouterOS route selection](https://manual.mikrotik.com/docs/user-guides/routing-and-networking-protocols/routing-decision/) · [RIP instance](https://manual.mikrotik.com/docs/cli-reference/routing/rip/instance/) · [RIP interface template](https://manual.mikrotik.com/docs/cli-reference/routing/rip/interface-template/) · [RIP screenshots by AbaddonSD](https://medium.com/advanced-mikrotik-setups/mikrotik-setting-up-rip-routing-with-wan-failover-81ad2d3f10d6)
