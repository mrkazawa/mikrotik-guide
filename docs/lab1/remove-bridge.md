# 1. Remove the bridge

Lab 1 is a line of three routers, with a PC at each end:

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 960 190" role="img" aria-label="PC1 eth0 to R1 ether2: 192.168.1.0/24; R1 ether3 to R2 ether2: 10.0.12.0/30; R2 ether3 to R3 ether2: 10.0.23.0/30; R3 ether3 to PC2 eth0: 192.168.3.0/24">
<line x1="60" y1="80" x2="280" y2="80"/>
<text class="port" x="125" y="72" text-anchor="middle">eth0</text>
<text class="port" x="207" y="72" text-anchor="middle">ether2</text>
<text class="net" x="170" y="101" text-anchor="middle">192.168.1.0/24</text>
<line x1="280" y1="80" x2="480" y2="80"/>
<text class="port" x="353" y="72" text-anchor="middle">ether3</text>
<text class="port" x="407" y="72" text-anchor="middle">ether2</text>
<text class="net" x="380" y="101" text-anchor="middle">10.0.12.0/30</text>
<line x1="480" y1="80" x2="680" y2="80"/>
<text class="port" x="553" y="72" text-anchor="middle">ether3</text>
<text class="port" x="607" y="72" text-anchor="middle">ether2</text>
<text class="net" x="580" y="101" text-anchor="middle">10.0.23.0/30</text>
<line x1="680" y1="80" x2="900" y2="80"/>
<text class="port" x="753" y="72" text-anchor="middle">ether3</text>
<text class="port" x="835" y="72" text-anchor="middle">eth0</text>
<text class="net" x="790" y="101" text-anchor="middle">192.168.3.0/24</text>
<rect class="box" x="14" y="57" width="92" height="46" rx="6"/>
<text class="box-t" x="60" y="86" text-anchor="middle">PC1</text>
<rect class="rt" x="234" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="280" y="86" text-anchor="middle">R1</text>
<rect class="rt" x="434" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="480" y="86" text-anchor="middle">R2</text>
<rect class="rt" x="634" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="680" y="86" text-anchor="middle">R3</text>
<rect class="box" x="854" y="57" width="92" height="46" rx="6"/>
<text class="box-t" x="900" y="86" text-anchor="middle">PC2</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | IP address (end of Lab 1) |
| --- | --- | --- |
| PC1 | eth0 | from DHCP (`192.168.1.100`–`200`) |
| R1 | ether2 / ether3 | `192.168.1.1/24` / `10.0.12.1/30` |
| R2 | ether2 / ether3 | `10.0.12.2/30` / `10.0.23.1/30` |
| R3 | ether2 / ether3 | `10.0.23.2/30` / `192.168.3.1/24` |
| PC2 | eth0 | from DHCP (`192.168.3.100`–`200`) |

Each router starts like a home router: `ether2`–`ether5` are joined in one **bridge** (a software switch) with address `192.168.88.1/24` and a DHCP server. A router needs a separate network on every port, so remove the bridge and everything that uses it.

Remove in this order: first the parts that point at the bridge, then the bridge.

!!! note "Why this is safe here"
    On a real router you may be connected through a bridge port; deleting the bridge would cut you off. In this lab you reach WebFig through `ether1`, which is not in the bridge.

Do all steps on **R1**, then repeat them on **R2** and **R3**.

## 1. DHCP server

1. Click **IP** in the left menu, then **DHCP Server**.

    [![IP menu with DHCP Server](../img/bridge-1-menu.png){ .shot }](../img/bridge-1-menu.png)

2. In the **DHCP** tab, tick the row **defconf**, then click **Remove**.

    [![DHCP server defconf selected, Remove](../img/bridge-1-dhcp.png){ .shot }](../img/bridge-1-dhcp.png)

## 2. DHCP network

1. Click the **Networks** tab.
2. Tick the row `192.168.88.0/24`, then click **Remove**.

    [![DHCP network selected, Remove](../img/bridge-2-network.png){ .shot }](../img/bridge-2-network.png)

## 3. Address pool

1. Click **IP → Pool**.
2. Tick the row **default-dhcp**, then click **Remove**.

    [![Pool default-dhcp selected, Remove](../img/bridge-3-pool.png){ .shot }](../img/bridge-3-pool.png)

## 4. Bridge address

1. Click **IP → Addresses**.
2. Tick the row `192.168.88.1/24` (interface **bridge**), then click **Remove**.

    [![Address 192.168.88.1/24 selected, Remove](../img/bridge-4-address.png){ .shot }](../img/bridge-4-address.png)

!!! warning
    Do not touch the `172.31.0.15/24` row on **ether1**. That is your management connection.

## 5. Bridge ports

1. Click **Bridge** in the left menu, then the **Ports** tab.
2. Tick the checkbox in the table header to select all four ports, then click **Remove**.

    [![All bridge ports selected, Remove](../img/bridge-5-ports.png){ .shot }](../img/bridge-5-ports.png)

## 6. The bridge

1. Click the **Bridge** tab.
2. Tick the row **bridge**, then click **Remove**.

    [![Bridge selected, Remove](../img/bridge-6-bridge.png){ .shot }](../img/bridge-6-bridge.png)

## Check

Click **Interfaces**. The **bridge** row is gone; `ether1`–`ether5` remain.

[![Interfaces without the bridge](../img/bridge-7-interfaces.png){ .shot }](../img/bridge-7-interfaces.png)

Repeat sections 1–6 on **R2** (<http://localhost:8082>) and **R3** (<http://localhost:8083>).

Next: [IP addresses](ip-addresses.md).
