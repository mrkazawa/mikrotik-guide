# 1. Remove the bridge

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
