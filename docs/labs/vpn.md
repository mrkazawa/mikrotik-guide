# Lab 14: Site-to-site VPN

Two branch offices want their private networks to talk across the internet, which does not route private addresses. A **site-to-site VPN** builds an encrypted tunnel between the two branch routers; private traffic travels inside it. You use **WireGuard**: each side has a key pair and lists the other side's public key.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 1000 300" role="img" aria-label="PC1 eth0 to BRANCH1 ether2: 192.168.1.0/24; BRANCH1 ether3 to ISP ether2: 100.64.1.0/30; ISP ether3 to BRANCH2 ether3: 100.64.2.0/30; BRANCH2 ether2 to PC2 eth0: 192.168.2.0/24; BRANCH1 to BRANCH2: WireGuard tunnel 10.99.0.0/24">
<line x1="60" y1="190" x2="260" y2="190"/>
<text class="port" x="125" y="182" text-anchor="middle">eth0</text>
<text class="port" x="187" y="182" text-anchor="middle">ether2</text>
<text class="net" x="160" y="230" text-anchor="middle">192.168.1.0/24</text>
<line x1="260" y1="190" x2="500" y2="190"/>
<text class="port" x="333" y="182" text-anchor="middle">ether3</text>
<text class="port" x="427" y="182" text-anchor="middle">ether2</text>
<text class="net" x="380" y="230" text-anchor="middle">100.64.1.0/30</text>
<line x1="500" y1="190" x2="740" y2="190"/>
<text class="port" x="573" y="182" text-anchor="middle">ether3</text>
<text class="port" x="667" y="182" text-anchor="middle">ether3</text>
<text class="net" x="620" y="230" text-anchor="middle">100.64.2.0/30</text>
<line x1="740" y1="190" x2="940" y2="190"/>
<text class="port" x="813" y="182" text-anchor="middle">ether2</text>
<text class="port" x="875" y="182" text-anchor="middle">eth0</text>
<text class="net" x="840" y="230" text-anchor="middle">192.168.2.0/24</text>
<path class="tun" d="M260,167 Q500,80 740,167"/>
<text class="net" x="500" y="116" text-anchor="middle">WireGuard tunnel 10.99.0.0/24</text>
<rect class="box" x="14" y="167" width="92" height="46" rx="6"/>
<text class="box-t" x="60" y="196" text-anchor="middle">PC1</text>
<rect class="rt" x="214" y="167" width="92" height="46" rx="10"/>
<text class="rt-t" x="260" y="196" text-anchor="middle">BRANCH1</text>
<rect class="rt" x="454" y="167" width="92" height="46" rx="10"/>
<text class="rt-t" x="500" y="196" text-anchor="middle">ISP</text>
<rect class="rt" x="694" y="167" width="92" height="46" rx="10"/>
<text class="rt-t" x="740" y="196" text-anchor="middle">BRANCH2</text>
<rect class="box" x="894" y="167" width="92" height="46" rx="6"/>
<text class="box-t" x="940" y="196" text-anchor="middle">PC2</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | Address |
| --- | --- | --- |
| PC1 | eth0 | from DHCP (`192.168.1.100`–`200`) |
| BRANCH1 | ether2 / ether3 | `192.168.1.1/24` / `100.64.1.2/30`, default route to the ISP |
| ISP | ether2 / ether3 | `100.64.1.1/30` / `100.64.2.1/30` |
| BRANCH2 | ether2 / ether3 | `192.168.2.1/24` / `100.64.2.2/30`, default route to the ISP |
| PC2 | eth0 | from DHCP (`192.168.2.100`–`200`) |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=14 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 14 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to BRANCH1 (<http://localhost:8081>) and BRANCH2 (<http://localhost:8083>).

The branches can reach each other's outside address (`100.64.1.2` and `100.64.2.2`) through the ISP, but the **ISP knows no private network**. On PC1 (`docker exec -it mikrotik-lab pc1`), ping PC2. It fails.

```bash
ping -c 3 192.168.2.200
```

| | BRANCH1 | BRANCH2 |
| --- | --- | --- |
| WireGuard interface | `wg1`, port `13231` | `wg1`, port `13231` |
| Peer name | `to-BRANCH2` | `to-BRANCH1` |
| Peer public key | BRANCH2's public key | BRANCH1's public key |
| Endpoint, port | `100.64.2.2`, `13231` | `100.64.1.2`, `13231` |
| Allowed Address | `10.99.0.2/32`, `192.168.2.0/24` | `10.99.0.1/32`, `192.168.1.0/24` |
| Tunnel address on wg1 | `10.99.0.1/24` | `10.99.0.2/24` |
| Route | `192.168.2.0/24` via `10.99.0.2` | `192.168.1.0/24` via `10.99.0.1` |

## 1. WireGuard interface

Do this on **BRANCH1** and on **BRANCH2**.

1. Click **WireGuard** in the left menu, then **New**.

    [![WireGuard list, New](../img/vpn-1-wireguard.png){ .shot }](../img/vpn-1-wireguard.png)

2. **Name**: `wg1`. Click **+** next to **Listen Port** and type `13231`. Click **OK**. The router makes the key pair.

    [![New WireGuard interface](../img/vpn-2-interface-form.png){ .shot }](../img/vpn-2-interface-form.png)

3. Click the **wg1** row. Select the **Public Key** and copy it (++ctrl+c++). Click **Cancel**. Keep it for the other branch.

    [![wg1 with its public key](../img/vpn-3-public-key.png){ .shot }](../img/vpn-3-public-key.png)

## 2. Peer

Do this on **BRANCH1**, then on **BRANCH2** with its column. Paste the *other* router's public key.

1. In **WireGuard**, click the **Peers** tab, then **New**.

    [![WireGuard Peers tab, New](../img/vpn-4-peers.png){ .shot }](../img/vpn-4-peers.png)

2. Click **+** next to **Name** and type `to-BRANCH2`.
3. **Interface**: **wg1**.
4. **Public Key**: paste BRANCH2's public key.
5. Click **+** next to **Endpoint** and type `100.64.2.2`. Click **+** next to **Endpoint Port** and type `13231`.
6. Click **+** next to **Allowed Address** and type `10.99.0.2/32`. Click the **+** at the end of that row and type `192.168.2.0/24`. These are the addresses that may use the tunnel.
7. Click **OK**.

    [![New WireGuard peer on BRANCH1](../img/vpn-5-peer-form.png){ .shot }](../img/vpn-5-peer-form.png)

## 3. Tunnel address and route

On **BRANCH1**, then on **BRANCH2** with its column.

1. Click **IP → Addresses**, **New**. **Address**: `10.99.0.1/24`. **Interface**: **wg1**. Click **OK**.

    [![Tunnel address on wg1](../img/vpn-6-address-form.png){ .shot }](../img/vpn-6-address-form.png)

2. Click **IP → Routes**, **New**. **Dst. Address**: `192.168.2.0/24`. **Gateway**: `10.99.0.2`. Click **OK**.

    [![Route to branch 2 through the tunnel](../img/vpn-7-route-form.png){ .shot }](../img/vpn-7-route-form.png)

## Check

1. On PC1, ping and trace PC2. The first packet makes the routers start the tunnel (the **handshake**).

    ```bash
    ping -c 3 192.168.2.200
    traceroute -n 192.168.2.200
    ```

    ```text
     1  192.168.1.1  2.024 ms  2.134 ms  2.118 ms
     2  10.99.0.2  6.789 ms  7.400 ms  8.005 ms
     3  192.168.2.200  8.180 ms  8.523 ms  8.613 ms
    ```

    The ISP is not in the path: the packets cross it inside the tunnel, as encrypted WireGuard traffic between `100.64.1.2` and `100.64.2.2`.

2. On **BRANCH1**, **WireGuard → Peers**: **to-BRANCH2** now shows a **Last Handshake** time and **Rx**/**Tx** traffic.

    [![Peer to-BRANCH2 with handshake](../img/vpn-8-handshake.png){ .shot }](../img/vpn-8-handshake.png)

Next: [Lab 15: Physical routers meet the Docker lab](physical.md).
