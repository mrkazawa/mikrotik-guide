# Lab 13: IPv6

**IPv6** addresses are 128 bits long, written in hex: `2001:db8:1::1/64`. Every LAN is a `/64`. Hosts usually configure themselves: the router **advertises** the network prefix and each host builds its own address from it (**SLAAC**, stateless address autoconfiguration). No DHCP is needed.

This network has no IPv4 at all. R1 serves two LANs and sends everything else to R2, behind which sits a server.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 1000 380" role="img" aria-label="PC1 eth0 to R1 ether2: 2001:db8:1::/64; PC2 eth0 to R1 ether3: 2001:db8:2::/64; R1 ether4 to R2 ether2: 2001:db8:12::/64; R2 ether3 to SERVER eth0: 2001:db8:100::/64">
<line x1="70" y1="70" x2="370" y2="190"/>
<text class="port" x="141" y="89" text-anchor="middle">eth0</text>
<text class="port" x="302" y="154" text-anchor="middle">ether2</text>
<text class="net" x="206" y="170" text-anchor="middle">2001:db8:1::/64</text>
<line x1="70" y1="310" x2="370" y2="190"/>
<text class="port" x="131" y="276" text-anchor="middle">eth0</text>
<text class="port" x="292" y="212" text-anchor="middle">ether3</text>
<text class="net" x="234" y="290" text-anchor="middle">2001:db8:2::/64</text>
<line x1="370" y1="190" x2="600" y2="190"/>
<text class="port" x="443" y="182" text-anchor="middle">ether4</text>
<text class="port" x="527" y="182" text-anchor="middle">ether2</text>
<text class="net" x="485" y="230" text-anchor="middle">2001:db8:12::/64</text>
<line x1="600" y1="190" x2="880" y2="190"/>
<text class="port" x="673" y="182" text-anchor="middle">ether3</text>
<text class="port" x="815" y="182" text-anchor="middle">eth0</text>
<text class="net" x="740" y="230" text-anchor="middle">2001:db8:100::/64</text>
<rect class="box" x="24" y="47" width="92" height="46" rx="6"/>
<text class="box-t" x="70" y="76" text-anchor="middle">PC1</text>
<rect class="box" x="24" y="287" width="92" height="46" rx="6"/>
<text class="box-t" x="70" y="316" text-anchor="middle">PC2</text>
<rect class="rt" x="324" y="167" width="92" height="46" rx="10"/>
<text class="rt-t" x="370" y="196" text-anchor="middle">R1</text>
<rect class="rt" x="554" y="167" width="92" height="46" rx="10"/>
<text class="rt-t" x="600" y="196" text-anchor="middle">R2</text>
<rect class="box" x="834" y="167" width="92" height="46" rx="6"/>
<text class="box-t" x="880" y="196" text-anchor="middle">SERVER</text>
<text class="port" x="880" y="156" text-anchor="middle">2001:db8:100::10</text>
</svg>
</div>
<!-- /topo -->

| Router | Port | IPv6 address |
| --- | --- | --- |
| R1 | ether2 (PC1) | `2001:db8:1::1/64` |
| R1 | ether3 (PC2) | `2001:db8:2::1/64` |
| R1 | ether4 (to R2) | `2001:db8:12::1/64` |
| R2 | ether2 (to R1) | `2001:db8:12::2/64` |
| R2 | ether3 (SERVER) | `2001:db8:100::1/64` |

The server has the fixed address `2001:db8:100::10`.

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=13 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 13 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to R1 (<http://localhost:8081>) and R2 (<http://localhost:8082>).

The routers have no addresses yet. On PC1 (`docker exec -it mikrotik-lab pc1`), look at its IPv6 addresses. There is only a **link-local** address (`fe80::`), which every IPv6 interface makes for itself; it works only on its own cable.

```bash
ip -6 addr show eth0
```

## 1. Addresses

On **R1**, then **R2**, add the addresses of the table.

1. Click **IPv6 → Addresses**.

    [![IPv6 menu with Addresses](../img/v6-1-menu.png){ .shot }](../img/v6-1-menu.png)

2. Click **New**.

    [![IPv6 Addresses list, New](../img/v6-2-addresses.png){ .shot }](../img/v6-2-addresses.png)

3. **Address**: `2001:db8:1::1/64`. **Interface**: **ether2**. Keep **Advertise** ticked: R1 announces the prefix on that port, so PC1 can build its own address. Click **OK**.

    [![New IPv6 address form](../img/v6-3-address-form.png){ .shot }](../img/v6-3-address-form.png)

4. Repeat for every address of the router.

    [![R1 IPv6 addresses](../img/v6-4-r1-addresses.png){ .shot }](../img/v6-4-r1-addresses.png)

## 2. Routes

| Router | Dst. Address | Gateway |
| --- | --- | --- |
| R1 | `::/0` (everything else) | `2001:db8:12::2` |
| R2 | `2001:db8:1::/64` | `2001:db8:12::1` |
| R2 | `2001:db8:2::/64` | `2001:db8:12::1` |

`::/0` is IPv6's default route, like `0.0.0.0/0` in IPv4.

1. Click **IPv6 → Routes**, then **New**.
2. **Dst. Address** and **Gateway** from the table. Click **OK**.

    [![New IPv6 route form](../img/v6-5-route-form.png){ .shot }](../img/v6-5-route-form.png)

    [![R1 IPv6 routes](../img/v6-6-r1-routes.png){ .shot }](../img/v6-6-r1-routes.png)

## Check

1. On PC1 and PC2, look at the addresses again (within 10 seconds of section 1):

    ```bash
    ip -6 addr show eth0 scope global
    ```

    ```text
    inet6 2001:db8:1::ff:fe00:110/64 scope global dynamic mngtmpaddr
    ```

    PC1 built `2001:db8:1::ff:fe00:110` from R1's prefix and its own MAC address (`02:00:00:00:01:10`). PC2 has `2001:db8:2::ff:fe00:210`.

2. On PC1, reach the server and PC2:

    ```bash
    ping -6 -c 3 2001:db8:100::10
    traceroute -6 -n 2001:db8:100::10
    curl http://[2001:db8:100::10]
    ping -6 -c 3 2001:db8:2::ff:fe00:210
    ```

    ```text
    traceroute to 2001:db8:100::10 (2001:db8:100::10), 30 hops max, 80 byte packets
     1  2001:db8:1::1  2.264 ms  2.421 ms  2.414 ms
     2  2001:db8:12::2  4.208 ms  4.200 ms  4.302 ms
     3  2001:db8:100::10  4.865 ms  4.872 ms  4.820 ms
    ```

    In a URL, an IPv6 address goes in square brackets.

Next: [Lab 14: Site-to-site VPN](vpn.md).
