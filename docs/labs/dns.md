# Lab 12: DNS

**DNS** turns names into IP addresses. A MikroTik router can be the DNS server for its network: it answers names it knows from its own **static** list, asks an **upstream** DNS server for all others, and keeps the answers in a **cache**. DHCP tells the PCs which DNS server to use.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 960 330" role="img" aria-label="PC1 to SWITCH; PC2 to SWITCH; SWITCH  to R1 ether2: 192.168.1.0/24; R1 ether3 to SWITCH2 : 203.0.113.0/24; SWITCH2 to DNS; SWITCH2 to WEB">
<rect class="zone" x="560" y="20" width="380" height="290" rx="12"/>
<text class="zone-t" x="572" y="42" text-anchor="start">Internet</text>
<line x1="70" y1="90" x2="210" y2="170"/>
<line x1="70" y1="250" x2="210" y2="170"/>
<line x1="210" y1="170" x2="410" y2="170"/>
<text class="port" x="337" y="162" text-anchor="middle">ether2</text>
<text class="net" x="310" y="210" text-anchor="middle">192.168.1.0/24</text>
<line x1="410" y1="170" x2="650" y2="170"/>
<text class="port" x="483" y="162" text-anchor="middle">ether3</text>
<text class="net" x="530" y="210" text-anchor="middle">203.0.113.0/24</text>
<line x1="650" y1="170" x2="840" y2="90"/>
<line x1="650" y1="170" x2="840" y2="250"/>
<rect class="box" x="24" y="67" width="92" height="46" rx="6"/>
<text class="box-t" x="70" y="96" text-anchor="middle">PC1</text>
<rect class="box" x="24" y="227" width="92" height="46" rx="6"/>
<text class="box-t" x="70" y="256" text-anchor="middle">PC2</text>
<rect class="hub" x="174" y="155" width="72" height="30" rx="5"/>
<text class="hub-t" x="210" y="175" text-anchor="middle">switch</text>
<rect class="rt" x="364" y="147" width="92" height="46" rx="10"/>
<text class="rt-t" x="410" y="176" text-anchor="middle">R1</text>
<rect class="hub" x="614" y="155" width="72" height="30" rx="5"/>
<text class="hub-t" x="650" y="175" text-anchor="middle">switch</text>
<rect class="box" x="794" y="67" width="92" height="46" rx="6"/>
<text class="box-t" x="840" y="96" text-anchor="middle">DNS</text>
<rect class="box" x="794" y="227" width="92" height="46" rx="6"/>
<text class="box-t" x="840" y="256" text-anchor="middle">WEB</text>
<text class="port" x="840" y="135" text-anchor="middle">203.0.113.53</text>
<text class="port" x="840" y="295" text-anchor="middle">203.0.113.10</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | Address |
| --- | --- | --- |
| PC1, PC2 | eth0 | from DHCP (`192.168.1.100`–`200`) |
| R1 | ether2 | `192.168.1.1/24` |
| R1 | ether3 | `203.0.113.1/24` |
| DNS | eth0 | `203.0.113.53/24`, a DNS server that knows `www.example.lab` |
| WEB | eth0 | `203.0.113.10/24`, the web server `www.example.lab` |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=12 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 12 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to R1 (<http://localhost:8081>).

On PC1 (`docker exec -it mikrotik-lab pc1`), ping the web server by name. It fails: PC1 has no DNS server.

```bash
ping -c 1 www.example.lab
```

```text
ping: www.example.lab: Temporary failure in name resolution
```

## 1. R1 as DNS server

All steps on **R1**.

1. Click **IP → DNS**.
2. Click **+** next to **Servers** and type `203.0.113.53`: where R1 asks for names it does not know.
3. Tick **Allow Remote Requests**: R1 answers DNS questions from the network. Without it, R1 only resolves names for itself.
4. Click **Apply**.

    [![DNS settings](../img/dns-1-settings.png){ .shot }](../img/dns-1-settings.png)

!!! warning "On a real router"
    With **Allow Remote Requests**, R1 answers anybody who can reach it, also from the internet. A real router needs a firewall rule in the **input** chain that drops DNS (UDP and TCP port 53) coming in on the internet port.

## 2. A static name

Give the router itself a name.

1. Click **Static** on the right.

    [![Static link](../img/dns-2-static-link.png){ .shot }](../img/dns-2-static-link.png)

2. Click **New**.

    [![DNS Static list, New](../img/dns-3-static.png){ .shot }](../img/dns-3-static.png)

3. **Name**: `router.home`. **Address**: `192.168.1.1`. Click **OK**.

    [![New static DNS entry](../img/dns-4-static-form.png){ .shot }](../img/dns-4-static-form.png)

## 3. Tell the PCs

1. Click **IP → DHCP Server**, then the **Networks** tab. Click the network `192.168.1.0/24`.

    [![DHCP Networks tab](../img/dns-5-networks.png){ .shot }](../img/dns-5-networks.png)

2. Click **+** next to **DNS Servers** and type `192.168.1.1`. Click **OK**.

    [![DHCP network with DNS server](../img/dns-6-network-form.png){ .shot }](../img/dns-6-network-form.png)

## Check

1. On PC1, get a new lease, which now carries the DNS server, and look at the PC's DNS setting:

    ```bash
    dhclient -r eth0; dhclient eth0
    cat /etc/resolv.conf
    ```

    ```text
    nameserver 192.168.1.1
    ```

2. Use names:

    ```bash
    ping -c 3 www.example.lab
    curl http://www.example.lab
    ping -c 3 router.home
    ```

    ```text
    PING www.example.lab (203.0.113.10) 56(84) bytes of data.
    ...
    Hello from WEB
    PING router.home (192.168.1.1) 56(84) bytes of data.
    ```

    `www.example.lab` came from the upstream server, `router.home` from R1's static list.

3. Ask R1 directly with `dig` (on PC2, after `dhclient -r eth0; dhclient eth0`):

    ```bash
    dig +short www.example.lab
    ```

    ```text
    203.0.113.10
    ```

4. On R1, **IP → DNS**, click **Cache** on the right: `www.example.lab` is stored, so the next PC that asks gets the answer without a trip to the upstream server.

    [![DNS cache with www.example.lab](../img/dns-7-cache.png){ .shot }](../img/dns-7-cache.png)

Next: [Lab 13: IPv6](ipv6.md).
