# Wireshark

Capture only your group's lab traffic. Use R2's hardware mirror with a second Ethernet adapter, or stream a capture from R2 to the PC with TZSP. Complete [RIP](rip.md) first so traffic can travel between the PC and R3.

## A. Hardware port mirroring

```text
R1 ── R2 ether3 ── R3
       R2 ether5 ── PC capture adapter
R1 ether2 ───────── PC primary adapter
```

1. In R2's **Switch** menu, open `switch1`. In the port list, verify that `ether3` and `ether5` share the Atheros7240 switch. Keep the link to R3 on `ether3`.
2. Ensure `ether5` is free of bridge membership, IP addresses, and DHCP. Connect it directly to the PC's second Ethernet adapter. Keep the two PC adapters independent and leave the capture adapter without a gateway.
3. In the switch settings set **Mirror Source** to `ether3` and **Mirror Target** to `ether5`. Apply the change.

    [![Older WinBox Switch dialog showing the Mirror Source and Mirror Target fields](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg8qqI7noSIyMKUsr-m5a93XhdSh9mrkmkg5x_SDtqJkBbWncNJTdPm2wwB7B5LvoE_FWjPtT4nJXitkFYPgEhiwSZultOQdfspLjKYwrWmotQFsZGvjrpYybUmYrKykfovdHqlUpSMI2xm/s320/mikrotikmirror.png)](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg8qqI7noSIyMKUsr-m5a93XhdSh9mrkmkg5x_SDtqJkBbWncNJTdPm2wwB7B5LvoE_FWjPtT4nJXitkFYPgEhiwSZultOQdfspLjKYwrWmotQFsZGvjrpYybUmYrKykfovdHqlUpSMI2xm/s320/mikrotikmirror.png)

    *Older WinBox screenshot on a different switch. Use R2's `ether3` and `ether5`.*

4. In Wireshark, start a capture on the second adapter. From the PC, ping `192.168.30.1` and wait for a periodic RIP update. Filter the capture first with `rip`, then with `icmp`. Look for both directions of the ping and periodic routing traffic.
5. Stop and save the capture if required. Clear both mirror fields to **none** and disconnect the second adapter's cable.

## B. TZSP over the routed lab

1. From the PC, use `ipconfig` to note its DHCP address and confirm you can reach R2 at `10.0.12.2`.
2. In Wireshark, select the primary Ethernet adapter connected to R1 and start a capture with the capture filter `udp port 37008`.
3. On R2, open **Tools → Packet Sniffer**. Clear old capture filters, select `ether3` as the filter interface, and capture both directions. Under **Streaming**, enable streaming and set the server to the PC's current lease address and port `37008`. Enable **Filter Stream** and start capture. If the sniffer is blocked by RouterOS device mode, ask the instructor to prepare the router for packet capture.

    [![Older WinBox Packet Sniffer Streaming tab showing the enable checkbox, server, UDP port, and Filter Stream](https://unrc.gitlab.io/labredes/Mikrotik/Monitoreo/imagenes/SnifferStreaming.png)](https://unrc.gitlab.io/labredes/Mikrotik/Monitoreo/imagenes/SnifferStreaming.png)

    *Older WinBox screenshot. Enter your PC's current IPv4 address in **Server**.*

4. In Wireshark apply `tzsp`, then `tzsp && rip`. Wait for an update, expand the inner RIP message, and record the advertised prefix, mask, and metric. If the capture is empty, check the IP address, interface, R2's return route and the PC's lab firewall policy for UDP 37008.
5. In R1's **Tools → Ping**, ping `192.168.30.1`. Apply `tzsp && icmp` in Wireshark and look for the inner echo requests and replies. Generate these pings from R1 because **Filter Stream** can suppress ICMP involving the PC that receives the stream.
6. Stop Packet Sniffer, disable streaming on R2, and stop the Wireshark capture. Save the required evidence as a `.pcapng`.

## C. See DHCP on the client LAN

1. Start a separate Wireshark capture on the PC's primary Ethernet adapter without the TZSP capture filter.
2. From Windows run `ipconfig /release "Ethernet"`, then `ipconfig /renew "Ethernet"`. Substitute your primary adapter's actual Windows name. This temporarily interrupts the PC's IP connection.
3. Apply the display filter `dhcp`. Look for Discover, Offer, Request and ACK. If the client reuses its lease, you may see Request and ACK. Record the offered address, mask, and router option. The exchange lives on the R1 client segment, so a capture on R2's transit link will not show it.

[MikroTik switch mirroring](https://manual.mikrotik.com/docs/bridging-and-switching/switch-chip-features/#port-mirroring) · [MikroTik Packet Sniffer](https://manual.mikrotik.com/docs/diagnostics-monitoring-and-troubleshooting/packet-sniffer/) · [Wireshark display filters](https://www.wireshark.org/docs/wsug_html_chunked/ChWorkDisplayFilterSection.html)

[Switch screenshot from Technically Insane](https://www.technicallyinsane.com/2015/10/mirroring-ports-on-mikrotik.html) · [Sniffer screenshot from LabRedes](https://unrc.gitlab.io/labredes/Mikrotik/Monitoreo/Captura/)
