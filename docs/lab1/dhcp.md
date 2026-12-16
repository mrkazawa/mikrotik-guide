# 3. DHCP for the PCs

R1 gives PC1 an address; R3 gives PC2 an address. A DHCP server needs three things, created in this order:

1. a **pool**: the addresses it may hand out,
2. a **network**: the gateway it tells the PC to use,
3. the **server**: which port it listens on.

| Setting | R1 (for PC1) | R3 (for PC2) |
| --- | --- | --- |
| Pool name | `dhcp-pc1` | `dhcp-pc2` |
| Pool addresses | `192.168.1.100-192.168.1.200` | `192.168.3.100-192.168.3.200` |
| Network address | `192.168.1.0/24` | `192.168.3.0/24` |
| Network gateway | `192.168.1.1` | `192.168.3.1` |
| Server name | `dhcp-pc1` | `dhcp-pc2` |
| Server interface | ether2 | ether3 |

Do the steps on **R1**, then repeat on **R3** with the R3 column.

## 1. Pool

1. Click **IP → Pool**, then **New**.

    [![Pool list, New](../img/dhcp-1-pool.png){ .shot }](../img/dhcp-1-pool.png)

2. **Name**: `dhcp-pc1`.
3. Click **+** next to **Addresses**. Type `192.168.1.100-192.168.1.200`.
4. Click **OK**.

    [![New IP Pool form](../img/dhcp-2-pool-form.png){ .shot }](../img/dhcp-2-pool-form.png)

## 2. Network

1. Click **IP → DHCP Server**, then the **Networks** tab, then **New**.

    [![Networks tab, New](../img/dhcp-3-networks.png){ .shot }](../img/dhcp-3-networks.png)

2. **Address**: `192.168.1.0/24`.
3. Click **+** next to **Gateway**. Type `192.168.1.1`.
4. Click **OK**.

    [![New DHCP Network form](../img/dhcp-4-network-form.png){ .shot }](../img/dhcp-4-network-form.png)

## 3. Server

1. Click the **DHCP** tab, then **New**.

    [![DHCP tab, New](../img/dhcp-5-servers.png){ .shot }](../img/dhcp-5-servers.png)

2. **Name**: `dhcp-pc1`.
3. **Interface**: **ether2**.
4. **Address Pool**: **dhcp-pc1**.
5. Click **OK**. Leave the other fields as they are.

    [![New DHCP Server form](../img/dhcp-6-server-form.png){ .shot }](../img/dhcp-6-server-form.png)

The server appears in the list:

[![DHCP server dhcp-pc1 listed](../img/dhcp-7-server-list.png){ .shot }](../img/dhcp-7-server-list.png)

Now repeat sections 1–3 on **R3** with the R3 column.

## 4. Get addresses on the PCs

1. Open PC1 (see [Set up the lab](../setup.md#open-the-host-terminals)) and ask for an address:

    ```bash
    dhclient -v eth0
    ```

    The last lines show the exchange with R1:

    ```text
    DHCPDISCOVER on eth0 to 255.255.255.255 port 67 interval 7
    DHCPOFFER of 192.168.1.200 from 192.168.1.1
    DHCPREQUEST for 192.168.1.200 on eth0 to 255.255.255.255 port 67
    DHCPACK of 192.168.1.200 from 192.168.1.1
    bound to 192.168.1.200 -- renewal in 761 seconds.
    ```

2. Check the address and the default gateway:

    ```bash
    ip -4 addr show eth0
    ip route
    ```

    Expect `inet 192.168.1.200/24` (any address from `.100` to `.200`) and `default via 192.168.1.1`.

3. Ping R1:

    ```bash
    ping -c 3 192.168.1.1
    ```

4. On R1, click **IP → DHCP Server → Leases**. PC1's address is listed.

    [![Leases tab with PC1](../img/dhcp-8-leases.png){ .shot }](../img/dhcp-8-leases.png)

5. Do the same on PC2. Expect an address from `192.168.3.100`–`200` from `192.168.3.1`. Check **Leases** on R3.

Next: [Static routes](static-routes.md).
