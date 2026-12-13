# Static Routing

Start after the pings in [IP Addressing](ip-addressing.md) pass.

1. On the router listed below, open **IP → Routes → New**. If the route already exists, open its row.
2. Enter **Dst. Address** and **Gateway** from the table. Click **+** beside **Distance** if the field is collapsed, then enter `1`. Set **Routing Table** to `main`.

    [![WinBox 4 Route List in light mode with Gateway and Distance columns](https://media.licdn.com/dms/image/v2/D4D22AQFUwxJ3RrXCGQ/feedshare-shrink_800/feedshare-shrink_800/0/1725060699994?e=2147483647&t=EIoDj-kA0vlwPOf48lOaXPWU_fbnqTF9bBsPxPa4WxY&v=beta#only-light)](https://media.licdn.com/dms/image/v2/D4D22AQFUwxJ3RrXCGQ/feedshare-shrink_800/feedshare-shrink_800/0/1725060699994?e=2147483647&t=EIoDj-kA0vlwPOf48lOaXPWU_fbnqTF9bBsPxPa4WxY&v=beta){ .winbox-screenshot .winbox-screenshot--light }
    [![WinBox 4 Route dialog in dark mode with Dst. Address and Gateway fields](https://mikrotik.wiki/w/images/5/5d/Mikrotik_gre-ipsec_site-to-site_route-from-R2-to-R1_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/5/5d/Mikrotik_gre-ipsec_site-to-site_route-from-R2-to-R1_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

3. In the same dialog, enter `Lab static` in **Comment**, then click **OK**. Repeat for all six rows.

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

1. In **IP → Routes**, confirm each static route with a reachable next hop is **active**.
2. On the PC, run `ping 10.0.23.2` and `tracert -d 10.0.23.2`. Expect the path through R1 and R2 to R3. If the destination fails, check the local ping, each transit link, and both route directions.
3. Leave static routes enabled for the DHCP and Wi-Fi chapters. The [RIP exercise](rip.md#switch-to-rip-and-verify) shows how to disable them after verifying RIP.

[Route List screenshot by Marcelo Augusto](https://pt.linkedin.com/posts/marcelo-augusto-dls_explorando-essa-interface-linda-do-winbox-activity-7235429002197299201-PbRC) · [Route dialog screenshot from MikroTik Wiki](https://mikrotik.wiki/w/images/5/5d/Mikrotik_gre-ipsec_site-to-site_route-from-R2-to-R1_winbox4.png)
