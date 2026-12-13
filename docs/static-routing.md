# Static Routing

Add routes to remote networks in both directions. Start after the directly connected pings in [IP Addressing](ip-addressing.md) pass.

1. Open **IP → Routes → Add** on the router listed below. Set **Dst. Address**, **Gateway**, and **Distance** to `1`. Use the **main** routing table. Save each route.
2. Match existing routes against the table and update them if needed. Comment the six entries `Lab static` so you can identify them in [RIP](rip.md).

| Router | Dst. Address | Gateway |
| --- | --- | --- |
| R1 | `10.0.23.0/30` | `10.0.12.2` |
| R1 | `192.168.30.0/24` | `10.0.12.2` |
| R2 | `192.168.88.0/24` | `10.0.12.1` |
| R2 | `192.168.30.0/24` | `10.0.23.2` |
| R3 | `192.168.88.0/24` | `10.0.23.1` |
| R3 | `10.0.12.0/30` | `10.0.23.1` |

The routes for `192.168.30.0/24` are ready for the wireless chapter. Test that subnet after the R3 bridge has its address.

## Verify

1. Check that each static route with a reachable next hop is active. Look for the static and active flags in **IP → Routes**.
2. On the PC, run `ping 10.0.23.2` and `tracert -d 10.0.23.2`. Expect the path through R1 and R2 to R3. Individual hops may time out if they suppress traceroute replies.
3. If a test fails, ping R1 first, then test each transit link from its directly attached router. Check both the forward and return route. On a reused unit, have the instructor check any firewall rule dropping lab traffic. Keep the static routes enabled for the DHCP and wireless exercises.
