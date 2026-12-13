# Wireless LAN

Use R3 for the access point. Keep `ether2` outside the wireless bridge.

## Configure the access point

1. In **System → Packages**, verify `wireless` is enabled and matches RouterOS 7.25.2. Confirm `wlan1` is listed under **Wireless**. If it is missing, ask the instructor for the matching MIPSBE package.
2. Open **Wireless → Security Profiles → New**. Name the profile `lab-wpa2`. Select **dynamic keys**, **WPA2 PSK** only, and **aes ccm** for both ciphers. Enter the group passphrase in **WPA2 Pre-Shared Key** and click **OK**.

3. Under **Wireless**, open `wlan1`. Set **Mode** to **ap bridge**, **Band** to **2GHz-B/G/N**, **Channel Width** to **20 MHz**, and **Wireless Protocol** to **802.11**. Set **Country** and the assigned frequency (channel 1, 6, or 11 uses 2412, 2437, or 2462 MHz). Set **SSID** to `SIFT-Group01` with your group number and **Security Profile** to `lab-wpa2`. Click **OK**.

4. In **Bridge → Bridge**, create `bridge-wifi` or reuse a dedicated wireless bridge. In **Bridge → Ports**, put `wlan1` on `bridge-wifi`. If it already belongs to a different bridge, move the existing port entry. Keep your management cable outside this change. Enable `wlan1` and confirm the SSID is visible.

    [![WinBox 4 Bridge Port dialog in light mode](https://manual.mikrotik.com/assets/images/add_bridge_port-67e3ef19bcac9826dd35969c6d555a5c.png#only-light)](https://manual.mikrotik.com/assets/images/add_bridge_port-67e3ef19bcac9826dd35969c6d555a5c.png){ .winbox-screenshot .winbox-screenshot--light }
    [![WinBox 4 Bridge Port dialog in dark mode](https://mikrotik.wiki/w/images/9/9d/Mikrotik_bridge_add-port-ether2_winbox4.png#only-dark)](https://mikrotik.wiki/w/images/9/9d/Mikrotik_bridge_add-port-ether2_winbox4.png){ .winbox-screenshot .winbox-screenshot--dark }

5. In **IP → Addresses → New**, set **Address** to `192.168.30.1/24` and **Interface** to `bridge-wifi`. Click **OK**.

## Configure wireless DHCP

Repeat the [wired DHCP clicks](wired-dhcp.md#configure-r1) on R3 with these values.

| WinBox form | Values |
| --- | --- |
| IP → Pool | `pool-wireless`, `192.168.30.100-192.168.30.200` |
| IP → DHCP Server → Networks | Address `192.168.30.0/24`, Gateway `192.168.30.1` |
| IP → DHCP Server → DHCP | `dhcp-wireless`, Interface `bridge-wifi`, Pool `pool-wireless`, Lease Time `01:00:00` |

## Verify wireless and routed connectivity

1. Join the SSID on the phone with the assigned passphrase. Accept the phone's prompt to stay connected to a network without internet. Verify the phone reports a `192.168.30.100`–`192.168.30.200` IPv4 address and gateway `192.168.30.1`. Match the address to a bound lease on R3.

    [![WinBox 4 DHCP Server Leases tab in light mode](https://mikrotik.group/blog/wireless/linux-wb4-chk-01-client-ip.png#only-light)](https://mikrotik.group/blog/wireless/linux-wb4-chk-01-client-ip.png){ .winbox-screenshot .winbox-screenshot--light }

2. From the PC, ping `192.168.30.1` to test the routed path to the wireless gateway. Then ping the phone while it is awake. If the phone does not answer ICMP, use a phone network utility to ping the PC or run a test between endpoints using an instructor-approved service. Windows may need a lab-scoped inbound ICMP rule for the reverse ping.

[MikroTik wireless drivers](https://manual.mikrotik.com/docs/wireless/) · [Legacy wireless settings](https://manual.mikrotik.com/docs/wireless/abgn/wireless-interface/) · [Wireless setup in WinBox 4 video](https://www.youtube.com/watch?v=if84b7r1oaY) · [Lease screenshot from MikroTik.group](https://mikrotik.group/blog-post/wireless-ap/)
