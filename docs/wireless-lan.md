# Wireless LAN

Make R3 an access point for the phone and give it a separate DHCP subnet. Keep the R3 transit port `ether2` outside the wireless bridge.

## Configure the access point

1. In R3's WinBox, check **System → Packages** for an enabled `wireless` package matching RouterOS 7.25.2 and verify `wlan1` appears under **Wireless**. If it is missing, have the instructor provision the matching MIPSBE package before continuing.
2. In **Wireless → Security Profiles**, add a profile named `lab-wpa2`. Choose **dynamic keys**, select only **WPA2 PSK**, and select **aes ccm** for unicast and group ciphers. Enter your group's assigned passphrase in **WPA2 Pre-Shared Key**.
3. In **Wireless**, open `wlan1`. Set **Mode** to **ap bridge**, **Band** to **2GHz-B/G/N**, **Channel Width** to **20 MHz**, and **Wireless Protocol** to **802.11**. Use the country where you are operating. Use your group's assigned channel, typically 1 (2412 MHz), 6 (2437 MHz), or 11 (2462 MHz) where permitted. Set the SSID to `SIFT-Group01` with your actual group number and select `lab-wpa2`.
4. In **Bridge → Bridge**, create `bridge-wifi` or reuse a dedicated wireless bridge. In **Bridge → Ports**, put `wlan1` on `bridge-wifi`. If it already belongs to a different bridge, move the existing port entry. Keep your management cable outside this change. Enable `wlan1` and confirm the SSID is visible.
5. In **IP → Addresses**, add `192.168.30.1/24` to `bridge-wifi`.

## Configure wireless DHCP

1. In **IP → Pool**, add `pool-wireless` with addresses `192.168.30.100-192.168.30.200`.
2. In **IP → DHCP Server → Networks**, add or update `192.168.30.0/24` with gateway `192.168.30.1`. Leave DNS empty and select **DNS None** if available.
3. In the **DHCP** tab, add or update one server named `dhcp-wireless` on `bridge-wifi`. Select `pool-wireless`, set the lease time to `01:00:00`, and enable the server.

## Verify wireless and routed connectivity

1. Join the SSID on the phone with the assigned passphrase. Accept the phone's prompt to stay connected to a network without internet. Verify the phone reports a `192.168.30.100`–`192.168.30.200` IPv4 address and gateway `192.168.30.1`. Match the address to a bound lease on R3.
2. From the PC, ping `192.168.30.1` to test the routed path to the wireless gateway. Then ping the phone while it is awake. If the phone does not answer ICMP, use a phone network utility to ping the PC or run a test between endpoints using an instructor-approved service. Windows may need a lab-scoped inbound ICMP rule for the reverse ping.

[MikroTik wireless drivers](https://manual.mikrotik.com/docs/wireless/) · [Legacy wireless settings](https://manual.mikrotik.com/docs/wireless/abgn/wireless-interface/)
