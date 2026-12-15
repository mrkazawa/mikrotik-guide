# 4. Static routes

A router only knows the networks on its own ports (**connected** routes). For every other network, add a **static route**: "to reach this network, send packets to that neighbour".

| Router | Dst. Address | Gateway (next router) |
| --- | --- | --- |
| R1 | `192.168.3.0/24` | `10.0.12.2` (R2) |
| R1 | `10.0.23.0/30` | `10.0.12.2` (R2) |
| R2 | `192.168.1.0/24` | `10.0.12.1` (R1) |
| R2 | `192.168.3.0/24` | `10.0.23.2` (R3) |
| R3 | `192.168.1.0/24` | `10.0.23.1` (R2) |
| R3 | `10.0.12.0/30` | `10.0.23.1` (R2) |

Every router then knows all four networks: two connected, two static.

## Add a route

Example: R1, first row.

1. Click **IP → Routes**. The connected routes for ether2 and ether3 are already there (flag **DAC**). Ignore `172.31.0.0/24`: that is the management port. Click **New**.

    [![Routes list with connected routes, New](../img/routes-1-connected.png){ .shot }](../img/routes-1-connected.png)

2. **Dst. Address**: `192.168.3.0/24`.
3. **Gateway**: `10.0.12.2`.
4. Click **OK**. Leave the other fields as they are.

    [![New Route form](../img/routes-2-form.png){ .shot }](../img/routes-2-form.png)

5. Click **New** again and add `10.0.23.0/30` via `10.0.12.2`.

R1 now has both static routes, flagged **AS** (active, static):

[![R1 routes](../img/routes-3-r1.png){ .shot }](../img/routes-3-r1.png)

Add the R2 and R3 rows from the table on each router's own tab.

## Check from a router

On **R1**, click **Tools → Ping**, ping `192.168.3.1` (R3's PC2 port) and click **Start**. Replies come back through R2.

[![Ping from R1 to 192.168.3.1](../img/routes-4-ping-result.png){ .shot }](../img/routes-4-ping-result.png)

## Check from the PCs

1. On PC1, ping PC2. Use the address PC2 got in [DHCP](dhcp.md) (here `192.168.3.200`):

    ```bash
    ping -c 3 192.168.3.200
    ```

    ```text
    64 bytes from 192.168.3.200: icmp_seq=1 ttl=61 time=3.20 ms
    ```

    `ttl=61`: the packet crossed three routers (64 − 3).

2. Trace the path:

    ```bash
    traceroute -n 192.168.3.200
    ```

    ```text
     1  192.168.1.1  1.456 ms  1.626 ms  1.620 ms
     2  10.0.12.2  3.872 ms  4.068 ms  4.388 ms
     3  10.0.23.2  6.948 ms  6.979 ms  7.273 ms
     4  192.168.3.200  8.097 ms  8.113 ms  8.088 ms
    ```

    Hop 1 is R1, hop 2 is R2, hop 3 is R3, hop 4 is PC2.

3. On PC2, ping PC1 (here `192.168.1.200`):

    ```bash
    ping -c 3 192.168.1.200
    ```

Both directions work: Lab 1 is complete. Next: [Lab 2: RIP](../labs/rip.md) replaces these static routes with a routing protocol.

If a ping fails, see [Fix problems](../troubleshooting.md).
