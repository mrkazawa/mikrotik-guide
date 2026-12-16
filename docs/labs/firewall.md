# Lab 10: Firewall

A **firewall** decides which packets may pass. This company's firewall FW has three networks: the **LAN** with the staff PCs, the **DMZ** (demilitarised zone) with a public web server, and the **internet**. The policy:

| From \ To | LAN | DMZ web server | Internet |
| --- | --- | --- | --- |
| LAN | — | allowed | allowed |
| DMZ | blocked | — | blocked |
| Internet | blocked | web (TCP port 80) only | — |

The DMZ is blocked from the LAN on purpose: if someone breaks into the public server, they still cannot reach the staff PCs.

Filter rules are checked **from top to bottom**; the first rule that matches decides. Rules in the **forward** chain see packets that pass *through* the router.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 1000 450" role="img" aria-label="PC1 eth0 to FW ether2: 192.168.1.0/24; FW ether3 to SERVER eth0: 172.16.0.0/24; FW ether4 to ISP ether2: 100.64.0.0/30; ISP ether3 to LAPTOP eth0: 203.0.113.0/24">
<rect class="zone" x="20" y="100" width="270" height="200" rx="12"/>
<text class="zone-t" x="32" y="122" text-anchor="start">LAN</text>
<rect class="zone" x="330" y="290" width="260" height="150" rx="12"/>
<text class="zone-t" x="342" y="312" text-anchor="start">DMZ</text>
<rect class="zone" x="620" y="100" width="360" height="200" rx="12"/>
<text class="zone-t" x="632" y="122" text-anchor="start">Internet</text>
<line x1="100" y1="200" x2="460" y2="200"/>
<text class="port" x="165" y="192" text-anchor="middle">eth0</text>
<text class="port" x="387" y="192" text-anchor="middle">ether2</text>
<text class="net" x="280" y="240" text-anchor="middle">192.168.1.0/24</text>
<line x1="460" y1="200" x2="460" y2="380"/>
<text class="port" x="447" y="240" text-anchor="middle">ether3</text>
<text class="port" x="447" y="350" text-anchor="middle">eth0</text>
<text class="net" x="474" y="296" text-anchor="start">172.16.0.0/24</text>
<line x1="460" y1="200" x2="700" y2="200"/>
<text class="port" x="533" y="192" text-anchor="middle">ether4</text>
<text class="port" x="627" y="192" text-anchor="middle">ether2</text>
<text class="net" x="580" y="240" text-anchor="middle">100.64.0.0/30</text>
<line x1="700" y1="200" x2="890" y2="200"/>
<text class="port" x="773" y="192" text-anchor="middle">ether3</text>
<text class="port" x="825" y="192" text-anchor="middle">eth0</text>
<text class="net" x="795" y="240" text-anchor="middle">203.0.113.0/24</text>
<rect class="box" x="54" y="177" width="92" height="46" rx="6"/>
<text class="box-t" x="100" y="206" text-anchor="middle">PC1</text>
<rect class="rt" x="414" y="177" width="92" height="46" rx="10"/>
<text class="rt-t" x="460" y="206" text-anchor="middle">FW</text>
<rect class="box" x="414" y="357" width="92" height="46" rx="6"/>
<text class="box-t" x="460" y="386" text-anchor="middle">SERVER</text>
<rect class="rt" x="654" y="177" width="92" height="46" rx="10"/>
<text class="rt-t" x="700" y="206" text-anchor="middle">ISP</text>
<rect class="box" x="844" y="177" width="92" height="46" rx="6"/>
<text class="box-t" x="890" y="206" text-anchor="middle">LAPTOP</text>
<text class="port" x="600" y="395" text-anchor="middle">172.16.0.10</text>
<text class="port" x="890" y="166" text-anchor="middle">203.0.113.50</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | Address |
| --- | --- | --- |
| PC1 | eth0 | from DHCP (`192.168.1.100`–`200`) |
| FW | ether2 (LAN) | `192.168.1.1/24` |
| FW | ether3 (DMZ) | `172.16.0.1/24` |
| FW | ether4 (internet) | `100.64.0.2/30`, default route to the ISP |
| SERVER | eth0 | `172.16.0.10/24` |
| ISP | ether2 / ether3 | `100.64.0.1/30` / `203.0.113.1/24`, routes to the LAN and DMZ |
| LAPTOP | eth0 | `203.0.113.50/24`, somewhere on the internet |

There is no NAT in this lab: the ISP routes both company networks to FW, so only the firewall decides.

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=10 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 10 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to FW (<http://localhost:8081>).

Everything is routed and nothing is filtered yet. On the laptop (`docker exec -it mikrotik-lab laptop`), ping PC1: anybody on the internet can reach the staff PCs.

```bash
ping -c 3 192.168.1.200
```

## Filter rules

Create four rules on **FW**, in this order. Every rule: **Chain** **forward**.

| # | Comment | Match | Action |
| --- | --- | --- | --- |
| 1 | `allow replies` | **Connection State**: established, related | accept |
| 2 | `LAN to anywhere` | **In. Interface**: ether2 | accept |
| 3 | `web to DMZ server` | **Dst. Address** `172.16.0.10`, **Protocol** tcp, **Dst. Port** `80` | accept |
| 4 | `drop the rest` | nothing: matches every packet | drop |

Rule 1 makes the firewall **stateful**: once a connection is allowed, its replies come back without needing their own rule.

1. Click **IP → Firewall**. In the **Filter Rules** tab, click **New**.

    [![Filter Rules tab, New](../img/fw-1-filter-tab.png){ .shot }](../img/fw-1-filter-tab.png)

2. Rule 1: **Comment** `allow replies`. **Chain**: **forward**. Click **+** next to **Connection State** and tick **established** and **related**.

    [![Rule 1, General section](../img/fw-2-rule1-general.png){ .shot }](../img/fw-2-rule1-general.png)

3. Click **Action** to open that section. **Action**: **accept**. Click **OK**.

    [![Rule 1, Action accept](../img/fw-3-rule1-action.png){ .shot }](../img/fw-3-rule1-action.png)

4. Rule 2: **New**. **Comment** `LAN to anywhere`. **Chain** **forward**. **In. Interface**: **ether2** (click **+** first). **Action**: **accept**. Click **OK**.

    [![Rule 2, General section](../img/fw-4-rule2-general.png){ .shot }](../img/fw-4-rule2-general.png)

5. Rule 3: **New**. **Comment** `web to DMZ server`. **Chain** **forward**. **Dst. Address** `172.16.0.10`, **Protocol** **tcp**, **Dst. Port** `80` (click **+** before each). **Action**: **accept**. Click **OK**.

    [![Rule 3, General section](../img/fw-5-rule3-general.png){ .shot }](../img/fw-5-rule3-general.png)

6. Rule 4: **New**. **Comment** `drop the rest`. **Chain** **forward**. **Action**: **drop**. Click **OK**.

    [![Rule 4, Action drop](../img/fw-6-rule4.png){ .shot }](../img/fw-6-rule4.png)

The list must be in this order. If not, drag the rows by the handle in the **#** column.

[![Four filter rules in order](../img/fw-7-rules.png){ .shot }](../img/fw-7-rules.png)

!!! warning "On a real router"
    These rules are in the **forward** chain, so they never block your own access to the router. Rules in the **input** chain protect the router itself and can lock you out: turn on **Safe Mode** (top bar) before you change them. In this lab you manage the routers through ether1, which no rule touches.

## Check

Test every cell of the policy table:

| From | Command | Result |
| --- | --- | --- |
| PC1 | `curl http://172.16.0.10` | `Hello from SERVER` |
| PC1 | `ping -c 3 203.0.113.50` | replies |
| LAPTOP | `curl http://172.16.0.10` | `Hello from SERVER` |
| LAPTOP | `ping -c 3 -W 2 172.16.0.10` | no replies: only web is open |
| LAPTOP | `ping -c 3 -W 2 192.168.1.200` | no replies |
| SERVER | `ping -c 3 -W 2 192.168.1.200` | no replies: the DMZ cannot reach the LAN |

Open the server with `docker exec -it mikrotik-lab server`.

On FW, the **drop the rest** rule counts what it blocked:

[![Counters of the drop rule](../img/fw-8-counters.png){ .shot }](../img/fw-8-counters.png)

Try it: move rule 4 to the top and test again. Everything is blocked, even PC1: the first match decides. Move it back to the bottom.

Next: [Lab 11: Bandwidth limit](bandwidth.md).
