# Lab 7: NAT

Your home network uses private addresses like `192.168.1.0/24`, and the internet does not route them. **NAT masquerade** on your home router fixes that: packets leaving to the internet get the router's own outside address as source, and replies are translated back. All PCs at home share that one address.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 980 330" role="img" aria-label="PC1 to SWITCH; PC2 to SWITCH; SWITCH  to HOME ether2: 192.168.1.0/24; HOME ether3 to ISP ether2: 100.64.0.0/30; ISP ether3 to WEB eth0: 203.0.113.0/24">
<rect class="zone" x="20" y="20" width="490" height="290" rx="12"/>
<text class="zone-t" x="32" y="42" text-anchor="start">Home</text>
<rect class="zone" x="560" y="20" width="400" height="290" rx="12"/>
<text class="zone-t" x="572" y="42" text-anchor="start">Internet</text>
<line x1="80" y1="90" x2="220" y2="170"/>
<line x1="80" y1="250" x2="220" y2="170"/>
<line x1="220" y1="170" x2="400" y2="170"/>
<text class="port" x="327" y="162" text-anchor="middle">ether2</text>
<text class="net" x="310" y="210" text-anchor="middle">192.168.1.0/24</text>
<line x1="400" y1="170" x2="650" y2="170"/>
<text class="port" x="473" y="162" text-anchor="middle">ether3</text>
<text class="port" x="577" y="162" text-anchor="middle">ether2</text>
<text class="net" x="525" y="210" text-anchor="middle">100.64.0.0/30</text>
<line x1="650" y1="170" x2="870" y2="170"/>
<text class="port" x="723" y="162" text-anchor="middle">ether3</text>
<text class="port" x="805" y="162" text-anchor="middle">eth0</text>
<text class="net" x="760" y="210" text-anchor="middle">203.0.113.0/24</text>
<rect class="box" x="34" y="67" width="92" height="46" rx="6"/>
<text class="box-t" x="80" y="96" text-anchor="middle">PC1</text>
<rect class="box" x="34" y="227" width="92" height="46" rx="6"/>
<text class="box-t" x="80" y="256" text-anchor="middle">PC2</text>
<rect class="hub" x="184" y="155" width="72" height="30" rx="5"/>
<text class="hub-t" x="220" y="175" text-anchor="middle">switch</text>
<rect class="rt" x="354" y="147" width="92" height="46" rx="10"/>
<text class="rt-t" x="400" y="176" text-anchor="middle">HOME</text>
<rect class="rt" x="604" y="147" width="92" height="46" rx="10"/>
<text class="rt-t" x="650" y="176" text-anchor="middle">ISP</text>
<rect class="box" x="824" y="147" width="92" height="46" rx="6"/>
<text class="box-t" x="870" y="176" text-anchor="middle">WEB</text>
<text class="port" x="870" y="215" text-anchor="middle">203.0.113.10</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | Address |
| --- | --- | --- |
| PC1, PC2 | eth0 | from DHCP (`192.168.1.100`–`200`) |
| HOME | ether2 | `192.168.1.1/24` |
| HOME | ether3 | `100.64.0.2/30`, default route to the ISP |
| ISP | ether2 | `100.64.0.1/30` |
| ISP | ether3 | `203.0.113.1/24` |
| WEB | eth0 | `203.0.113.10/24` |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=7 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 7 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to HOME (<http://localhost:8081>) and ISP (<http://localhost:8082>).

Everything is set up except NAT: HOME has a default route to the ISP, and the two PCs at home have their addresses.

## The problem

1. On PC1 (`docker exec -it mikrotik-lab pc1`), ping the web server. It fails.

    ```bash
    ping -c 3 203.0.113.10
    ```

2. On **ISP**, click **IP → Routes**. It knows only its own two networks: `100.64.0.0/30` and `203.0.113.0/24`. Nothing for `192.168.1.0/24`.

    [![ISP routes: no 192.168.1.0/24](../img/nat-1-isp-routes.png){ .shot }](../img/nat-1-isp-routes.png)

    PC1's ping reaches the server, but the server's reply to `192.168.1.200` dies at the ISP. That is the real internet too: no provider routes private addresses.

## Masquerade on HOME

All steps on **HOME**.

1. Click **IP → Firewall**.

    [![IP menu with Firewall](../img/nat-2-menu.png){ .shot }](../img/nat-2-menu.png)

2. Click the **NAT** tab, then **New**.

    [![NAT tab, New](../img/nat-3-nat-tab.png){ .shot }](../img/nat-3-nat-tab.png)

3. **Chain**: **srcnat** (change the source address).
4. Click **+** next to **Out. Interface** and choose **ether3**: only packets that leave towards the ISP.

    [![New NAT rule, General section](../img/nat-4-general.png){ .shot }](../img/nat-4-general.png)

5. Click **Action** to open that section. **Action**: **masquerade** (use the address of the out interface).
6. Click **OK**.

    [![New NAT rule, Action masquerade](../img/nat-5-action.png){ .shot }](../img/nat-5-action.png)

## Check

1. On PC1, ping the server again. It works.

    ```bash
    ping -c 3 203.0.113.10
    ```

2. See what the server sees. Open the server in a second terminal (`docker exec -it mikrotik-lab web`) and capture pings:

    ```bash
    tcpdump -n -i eth0 icmp
    ```

    Ping again from PC1. The server sees HOME's outside address, not PC1:

    ```text
    03:10:51.971596 IP 100.64.0.2 > 203.0.113.10: ICMP echo request, id 291, seq 1, length 64
    03:10:51.971613 IP 203.0.113.10 > 100.64.0.2: ICMP echo reply, id 291, seq 1, length 64
    ```

    Stop `tcpdump` with ++ctrl+c++.

3. On PC2, open the web page: PC2 shares the same address.

    ```bash
    curl http://203.0.113.10
    ```

    ```text
    Hello from WEB
    ```

4. On **HOME**, the NAT rule's **Packets** and **Bytes** counters count the translated connections.

    [![NAT rule counters](../img/nat-6-counters.png){ .shot }](../img/nat-6-counters.png)

The server cannot start a connection to PC1: `192.168.1.200` is invisible from outside. [Lab 8](port-forwarding.md) opens a door for one service.

Next: [Lab 8: Port forwarding](port-forwarding.md).
