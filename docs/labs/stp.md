# Lab 6: Spanning tree (STP)

Switches in a loop are useful: if one cable breaks, there is another way. But a loop is also dangerous: a broadcast frame would go around it forever and multiply until the network stops. **Spanning Tree Protocol** (STP; here its fast version, RSTP) solves this: the switches elect a **root bridge**, keep one path to it from every switch, and **block** the ports that would close a loop. When a cable breaks, a blocked port opens.

In this lab four MikroTik routers work as switches, cabled in a diamond. The diamond is one loop: SW1 → SW2 → SW4 → SW3 → SW1.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 960 450" role="img" aria-label="PC1 to SW1; SW4 to PC2; SW1 to SW2; SW1 to SW3; SW2 to SW4; SW3 to SW4">
<line x1="200" y1="70" x2="480" y2="70"/>
<text class="port" x="265" y="62" text-anchor="middle">eth0</text>
<text class="port" x="407" y="62" text-anchor="middle">ether2</text>
<line x1="480" y1="380" x2="760" y2="380"/>
<text class="port" x="553" y="372" text-anchor="middle">ether2</text>
<text class="port" x="695" y="372" text-anchor="middle">eth0</text>
<line x1="480" y1="70" x2="250" y2="225"/>
<text class="port" x="409" y="107" text-anchor="middle">ether3</text>
<text class="port" x="306" y="177" text-anchor="middle">ether2</text>
<line x1="480" y1="70" x2="710" y2="225"/>
<text class="port" x="551" y="107" text-anchor="middle">ether4</text>
<text class="port" x="654" y="177" text-anchor="middle">ether2</text>
<line x1="250" y1="225" x2="480" y2="380"/>
<text class="port" x="321" y="262" text-anchor="middle">ether3</text>
<text class="port" x="424" y="332" text-anchor="middle">ether3</text>
<line x1="710" y1="225" x2="480" y2="380"/>
<text class="port" x="639" y="262" text-anchor="middle">ether3</text>
<text class="port" x="536" y="332" text-anchor="middle">ether4</text>
<rect class="box" x="154" y="47" width="92" height="46" rx="6"/>
<text class="box-t" x="200" y="76" text-anchor="middle">PC1</text>
<rect class="sw" x="434" y="47" width="92" height="46" rx="10"/>
<text class="sw-t" x="480" y="76" text-anchor="middle">SW1</text>
<rect class="sw" x="204" y="202" width="92" height="46" rx="10"/>
<text class="sw-t" x="250" y="231" text-anchor="middle">SW2</text>
<rect class="sw" x="664" y="202" width="92" height="46" rx="10"/>
<text class="sw-t" x="710" y="231" text-anchor="middle">SW3</text>
<rect class="sw" x="434" y="357" width="92" height="46" rx="10"/>
<text class="sw-t" x="480" y="386" text-anchor="middle">SW4</text>
<rect class="box" x="714" y="357" width="92" height="46" rx="6"/>
<text class="box-t" x="760" y="386" text-anchor="middle">PC2</text>
<text class="port" x="200" y="115" text-anchor="middle">PC1 192.168.100.10</text>
<text class="port" x="760" y="425" text-anchor="middle">PC2 192.168.100.20</text>
</svg>
</div>
<!-- /topo -->

PC1 (`192.168.100.10/24`) and PC2 (`192.168.100.20/24`) are in the same network: no router, only switches between them.

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=6 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 6 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to SW1 (<http://localhost:8081>), SW2 (<http://localhost:8082>), SW3 (<http://localhost:8083>) and SW4 (<http://localhost:8084>).

The switches start empty: no bridge, so they do not pass anything yet. On PC1 (`docker exec -it mikrotik-lab pc1`), ping PC2. It fails.

```bash
ping -c 3 192.168.100.20
```

!!! danger "Keep STP on"
    Leave **Protocol Mode** at **RSTP** on every bridge. With **none**, the diamond becomes a real loop: frames circle forever and the lab stops responding. If that happens, pull a cable (`docker exec mikrotik-lab cable cut SW1 SW2`) to break the loop.

## 1. Bridge

A **bridge** turns the ports you add to it into one switch. Do sections 1 and 2 on **SW1**, then **SW2**, **SW3** and **SW4**.

1. Click **Bridge**, then **New**.

    [![Bridge list, New](../img/stp-1-bridge.png){ .shot }](../img/stp-1-bridge.png)

2. **Name**: `bridge1`.
3. Click **STP** to open that section. **Protocol Mode** is **RSTP**: keep it.
4. **On SW1 only**: **Priority** `1000`. On the other switches leave it at `8000`.

    [![New bridge on SW1 with priority 1000](../img/stp-2-bridge-form.png){ .shot }](../img/stp-2-bridge-form.png)

5. Click **MLAG** to open that section. **Peer Port**: **none**. WebFig refuses to save a new bridge while this field is empty (`Invalid value in Peer Port`).
6. Click **OK**.

    [![MLAG Peer Port none](../img/stp-2b-mlag.png){ .shot }](../img/stp-2b-mlag.png)

The switch with the lowest **bridge ID** (priority first, then MAC address) becomes the root. Priority is written in hexadecimal: `1000` (4096) is lower than the default `8000` (32768), so SW1 will be the root. Always choose your root: otherwise the switch with the lowest MAC address wins, wherever it sits in the network.

## 2. Ports

Add every cabled port to the bridge:

| Switch | Ports |
| --- | --- |
| SW1 | ether2 (PC1), ether3 (SW2), ether4 (SW3) |
| SW2 | ether2 (SW1), ether3 (SW4) |
| SW3 | ether2 (SW1), ether3 (SW4) |
| SW4 | ether2 (PC2), ether3 (SW2), ether4 (SW3) |

1. Click the **Ports** tab, then **New**.

    [![Ports tab, New](../img/stp-3-ports-tab.png){ .shot }](../img/stp-3-ports-tab.png)

2. **Interface**: the first port of the table. **Bridge**: **bridge1**. Click **OK**.

    [![New bridge port](../img/stp-4-port-form.png){ .shot }](../img/stp-4-port-form.png)

3. Repeat for the other ports of this switch.

    [![SW1 ports](../img/stp-5-ports.png){ .shot }](../img/stp-5-ports.png)

When all four switches are done, ping PC2 from PC1 again. It works.

## 3. Find the root and the blocked port

Every switch picks the port with the cheapest way to the root: its **root port**. On each cable, one end is **designated** (it sends towards the leaves). A port that is neither is an **alternate port**: blocked, the backup.

Work it out first. SW2 and SW3 are one cable from SW1: their root port faces SW1. SW4 has two equal ways to the root, through SW2 and through SW3. The tie goes to the neighbour with the lower bridge ID: SW2 (its MAC address is lower). So SW4's port to SW3, **ether4**, should be blocked.

1. On **SW4**, click **Bridge**, then **bridge1**. Open the **Status** section. **Root Bridge ID** starts with `1000`: SW1. **Root Port** is **ether3** (to SW2). Click **Cancel**.

    [![SW4 bridge status: root bridge and root port](../img/stp-6-sw4-bridge.png){ .shot }](../img/stp-6-sw4-bridge.png)

2. Click the **Ports** tab, then **ether4**. Open **Status**. **Role** is **alternate port** and **Forwarding** is not ticked: this port is blocked. Click **Cancel**.

    [![SW4 ether4: alternate port, not forwarding](../img/stp-7-sw4-ether4.png){ .shot }](../img/stp-7-sw4-ether4.png)

So the traffic between PC1 and PC2 goes SW1 → SW2 → SW4. The SW3 → SW4 cable is plugged in but unused.

## 4. Pull a cable

1. On PC1, ping PC2 without stopping:

    ```bash
    ping 192.168.100.20
    ```

2. In PowerShell, pull the cable between SW2 and SW4:

    ```powershell
    docker exec mikrotik-lab cable cut SW2 SW4
    ```

3. The ping goes on; at most a reply or two is missing. RSTP opened the blocked port.
4. On **SW4**, open **ether4** again: **Role** is now **root port** and **Forwarding** is ticked.

    [![SW4 ether4 after the cut: root port, forwarding](../img/stp-8-sw4-ether4-cut.png){ .shot }](../img/stp-8-sw4-ether4-cut.png)

5. Stop the ping (++ctrl+c++) and plug the cable back in. SW4 goes back to ether3, and ether4 is blocked again.

    ```powershell
    docker exec mikrotik-lab cable fix SW2 SW4
    ```

Next: [Lab 7: NAT](nat.md).
