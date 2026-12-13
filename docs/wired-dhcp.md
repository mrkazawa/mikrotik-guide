# Wired DHCP

Keep the PC's manual address until R1's DHCP server is enabled.

## Configure R1

1. Open **IP → Pool → New**. Set **Name** to `pool-wired` and **Addresses** to `192.168.88.100-192.168.88.200`. Click **OK**.

    [![WinBox 4 IP Pool dialog in dark mode](https://mikrotik.wiki/w/images/7/70/Mikrotik_ip_dhcp-pool_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/7/70/Mikrotik_ip_dhcp-pool_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

2. Open **IP → DHCP Server → Networks**. Open the existing `192.168.88.0/24` row or click **New**. Set **Address** to `192.168.88.0/24` and **Gateway** to `192.168.88.1`. Leave **DNS Servers** blank and select **DNS None** if available. Click **OK**.

    [![WinBox 4 DHCP Network dialog in dark mode](https://mikrotik.wiki/w/images/2/20/Mikrotik_ip_dhcp-network_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/2/20/Mikrotik_ip_dhcp-network_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

3. In **DHCP**, open the server already on the LAN bridge or click **New**. Set **Name** to `dhcp-wired`, **Interface** to `bridge-lan`, **Address Pool** to `pool-wired`, and **Lease Time** to `01:00:00`. Enable it and click **OK**.

    [![WinBox 4 DHCP Server table in light mode](https://mikrotik.group/blog/wireless/linux-wb4-br-03-dhcp.png#only-light)](https://mikrotik.group/blog/wireless/linux-wb4-br-03-dhcp.png){ .winbox-screenshot .winbox-screenshot--light }
    [![WinBox 4 DHCP Server dialog in dark mode](https://mikrotik.wiki/w/images/4/4e/Mikrotik_ip_dhcp-server_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/4/4e/Mikrotik_ip_dhcp-server_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

## Verify the lease

1. On the PC, return to the primary Ethernet adapter's IPv4 properties. Select **Obtain an IP address automatically** and **Obtain DNS server address automatically**. Click **OK**.
2. In Windows, run `ipconfig` and find the primary Ethernet adapter. Expect `192.168.88.100`–`192.168.88.200`, a `255.255.255.0` mask, and gateway `192.168.88.1`. If necessary, disconnect and reconnect the Ethernet cable.
3. In WinBox, open **IP → DHCP Server → Leases** and match the PC's address to a **bound** lease. Ping `192.168.88.1` and `10.0.23.2` from the PC. Record the PC's current address for [Wireshark](wireshark.md).

[MikroTik DHCP server reference](https://manual.mikrotik.com/docs/network-management/dhcp/server/) · [Light screenshot from MikroTik.group](https://mikrotik.group/blog-post/wireless-ap/) · [Dark screenshots from MikroTik Wiki](https://mikrotik.wiki/wiki/Настройка_MikroTik_с_нуля)
