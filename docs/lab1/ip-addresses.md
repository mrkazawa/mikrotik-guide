# 2. IP addresses

Give each router port the address of the network it connects to.

| Router | Address | Interface |
| --- | --- | --- |
| R1 | `192.168.1.1/24` | ether2 |
| R1 | `10.0.12.1/30` | ether3 |
| R2 | `10.0.12.2/30` | ether2 |
| R2 | `10.0.23.1/30` | ether3 |
| R3 | `10.0.23.2/30` | ether2 |
| R3 | `192.168.3.1/24` | ether3 |

## Add an address

Example: R1, first row.

1. Click **IP → Addresses**, then **New**.

    [![Addresses list, New](../img/ip-1-new.png){ .shot }](../img/ip-1-new.png)

2. In **Address**, delete `0.0.0.0/0` and type `192.168.1.1/24`.
3. In **Interface**, choose **ether2**.
4. Leave **Network** as it is (RouterOS works it out). Click **OK**.

    [![New Address form filled in](../img/ip-2-form.png){ .shot }](../img/ip-2-form.png)

5. Click **New** again and add `10.0.12.1/30` on **ether3**.

R1 now lists both addresses:

[![R1 addresses](../img/ip-3-r1.png){ .shot }](../img/ip-3-r1.png)

Add the R2 and R3 rows from the table the same way, on each router's own tab.

## Check

Each router can now reach its direct neighbours. Test from **R2**:

1. Click **Tools → Ping**.
2. In **Ping To**, type `10.0.12.1` (R1). Click **Start**.

    [![Ping form](../img/ip-4-ping.png){ .shot }](../img/ip-4-ping.png)

3. Replies appear under **Output** with a time in ms. Click **Stop**.

    [![Ping replies](../img/ip-4-ping-result.png){ .shot }](../img/ip-4-ping-result.png)

4. In **Ping To**, replace the address with `10.0.23.2` (R3) and click **Start** again. Click **Stop** when replies appear.

R1 cannot reach R3 yet. That comes with [static routes](static-routes.md).

Next: [DHCP for the PCs](dhcp.md).
