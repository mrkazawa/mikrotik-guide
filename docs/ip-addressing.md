# IP Addressing

## Prepare one router at a time

1. Leave the transit cables disconnected. Connect the PC directly to `ether2` on R1 and `ether4` on R2 or R3. Keep the management port on its bridge during setup.
2. In WinBox, choose **Neighbors**, select the matching router's **MAC Address**, enter the assigned credentials, and click **Connect**. Check **System → Resources** for the model and RouterOS version. Set the name in **System → Identity → OK**.

    [![WinBox 4 light mode showing connection fields and the Neighbors tab](https://spw.ru/images/educational_articles/winbox-4-okno-podklyucheniya.png#only-light)](https://spw.ru/images/educational_articles/winbox-4-okno-podklyucheniya.png){ .winbox-screenshot .winbox-screenshot--light }
    [![WinBox 4 dark mode showing connection fields](https://mikrotik.wiki/w/images/4/47/Mikrotik_connecting_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/4/47/Mikrotik_connecting_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

3. On reused routers, check **IP → DHCP Server → DHCP** and disable any factory LAN server on R2 and R3. In **IP → DHCP Client**, disable clients on unused uplinks. On R1 and R2, disable unused radios under **Wireless**.
4. Enable **Safe Mode** before changing bridge membership. Confirm WinBox still connects on the management port before turning Safe Mode off to keep the changes.

## Configure ports and addresses

1. On R1, reuse the LAN bridge or add `bridge-lan` under **Bridge → Bridge → New → OK**. In **Bridge → Ports**, keep or add `ether2` on the LAN bridge.
2. In **Bridge → Ports**, select and **Disable** `ether3` on R1, `ether2` and `ether3` on R2, and `ether2` on R3. Disable R2's `ether5` bridge membership for the mirror exercise. Disable the bridge-port rows only. Leave the Ethernet interfaces enabled.

    [![WinBox 4 Bridge Ports and Bridge Port dialog in light mode](https://manual.mikrotik.com/assets/images/add_bridge_port-67e3ef19bcac9826dd35969c6d555a5c.png#only-light)](https://manual.mikrotik.com/assets/images/add_bridge_port-67e3ef19bcac9826dd35969c6d555a5c.png){ .winbox-screenshot .winbox-screenshot--light }
    [![WinBox 4 Bridge Ports and Bridge Port dialog in dark mode](https://mikrotik.wiki/w/images/9/9d/Mikrotik_bridge_add-port-ether2_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/9/9d/Mikrotik_bridge_add-port-ether2_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

3. In **IP → Addresses → New**, enter each **Address** and select its **Interface**. Leave **Network** automatic and click **OK**. Open and edit an existing matching row when present. Disable the factory `192.168.88.1/24` entry on R2 and R3.

    [![WinBox 4 IP Address dialog in light mode](https://manual.mikrotik.com/assets/images/ip_addr_add-2206f38d2471191c2d0bb037551e209c.png#only-light)](https://manual.mikrotik.com/assets/images/ip_addr_add-2206f38d2471191c2d0bb037551e209c.png){ .winbox-screenshot .winbox-screenshot--light }
    [![WinBox 4 IP Address dialog in dark mode](https://mikrotik.wiki/w/images/f/f6/Mikrotik_ip_set-ip-lan-static_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/f/f6/Mikrotik_ip_set-ip-lan-static_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

| Router | Interface | Address |
| --- | --- | --- |
| R1 | `bridge-lan` | `192.168.88.1/24` |
| R1 | `ether3` | `10.0.12.1/30` |
| R2 | `ether2` | `10.0.12.2/30` |
| R2 | `ether3` | `10.0.23.1/30` |
| R3 | `ether2` | `10.0.23.2/30` |

4. In Windows **Network Connections**, open the primary adapter's **Properties → Internet Protocol Version 4 (TCP/IPv4) → Properties**. Choose **Use the following IP address**. Set IP `192.168.88.10`, mask `255.255.255.0`, gateway `192.168.88.1`. Leave DNS blank. Click **OK**, then reconnect the PC to R1.
5. Connect the transit cables as shown in [Getting Started](index.md). Check active connected routes in **IP → Routes**. Use **Tools → Ping** on R1 for `10.0.12.2` and on R2 for `10.0.23.2`. On the PC, run `ping 192.168.88.1`.

On a restricted lab baseline, the instructor must allow ICMP and lab forwarding. For RIP, allow input UDP destination port `520` from the directly connected RIP peer on each transit interface before any matching drop rule.

[MikroTik first-time configuration and Neighbors screenshot](https://manual.mikrotik.com/docs/getting-started/first-time-configuration/) · [Bridge and address screenshots from MikroTik Wiki](https://mikrotik.wiki/wiki/Настройка_MikroTik_с_нуля)
