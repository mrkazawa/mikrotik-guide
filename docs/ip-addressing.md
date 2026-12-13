# IP Addressing

## Prepare one router at a time

1. Before connecting the router-to-router cables, plug the PC into the router's `ether2`. Open WinBox, refresh **Neighbors**, select the router's **MAC address**, and sign in. Compare the MAC or serial with the assigned router so you change the intended device.
2. Check the model and RouterOS version under **System → Resources**. Set the router's name to `R1`, `R2`, or `R3` under **System → Identity**.
3. Inspect **Bridge → Ports**, **IP → Addresses**, **IP → DHCP Server**, **IP → DHCP Client**, and **IP → Firewall**. Keep settings that already match the lab plan. When repurposing an instructor-approved lab router with factory settings, disable any DHCP server or DHCP client that conflicts with the address plan. Disable unused radios on R1 and R2.
4. Keep a direct MAC management path when changing bridge membership. Enable WinBox **Safe Mode** before changes that might disconnect you. Apply changes in small groups and leave Safe Mode to keep them after you verify access. If MAC access is restricted or an existing forwarding policy conflicts with this lab, ask the instructor for the lab baseline before proceeding.

## Configure ports and addresses

1. On R1, create `bridge-lan` under **Bridge → Bridge** or reuse the LAN bridge. Under **Bridge → Ports**, ensure `ether2` is a port of that bridge. Remove `ether3` from any bridge so it can route independently.
2. On R2, remove `ether2` and `ether3` from any bridge. Leave `ether5` unused for the mirror target. On R3, remove `ether2` from any bridge before assigning its transit address.
3. In **IP → Addresses**, use **Add** for each missing row below. Enter the prefix in **Address**, choose **Interface**, and allow RouterOS to derive the network. Edit a matching existing address in place and check for stale or duplicate entries, especially factory `192.168.88.1/24` on R2 and R3.

| Router | Interface | Address |
| --- | --- | --- |
| R1 | `bridge-lan` | `192.168.88.1/24` |
| R1 | `ether3` | `10.0.12.1/30` |
| R2 | `ether2` | `10.0.12.2/30` |
| R2 | `ether3` | `10.0.23.1/30` |
| R3 | `ether2` | `10.0.23.2/30` |

4. On the PC, open Windows **Network Connections**. Open the primary Ethernet adapter's **Properties → Internet Protocol Version 4 (TCP/IPv4) → Properties**. Set the IP address to `192.168.88.10`, mask to `255.255.255.0`, and default gateway to `192.168.88.1`. Leave DNS blank. Reconnect the PC to R1.
5. Cable the transit links as shown in [Getting Started](index.md). In **IP → Routes**, check for active connected routes on live links. Use **Tools → Ping** on R1 to test `10.0.12.2` and on R2 to test `10.0.23.2`. From Windows, run `ping 192.168.88.1`. Fix local link or address problems before adding routes.

[MikroTik first-time configuration](https://manual.mikrotik.com/docs/getting-started/first-time-configuration/)
