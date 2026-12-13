# MikroTik Guide

Build an isolated IPv4 lab with three MikroTik RB951-2n routers, RouterOS 7.25.2, and WinBox 4.5. Start with static addresses and routes, switch the two endpoints to DHCP, replace the static routes with RIPv2, then inspect the resulting traffic in Wireshark. All router configuration uses WinBox.

## Equipment and cabling

- Three routers and power adapters, three Ethernet patch cables, a Windows PC with WinBox and Wireshark (including Npcap), and one smartphone.
- For hardware mirroring, add a USB Ethernet adapter and a fourth patch cable. The TZSP exercise works with the PC's primary Ethernet adapter.
- Use lab routers and approved credentials. Keep every router disconnected from campus networks and the internet throughout the exercises. Use the credentials and wireless passphrase assigned to your group.

```text
PC ── ether2 R1 ether3 ── ether2 R2 ether3 ── ether2 R3 wlan1 ··· Phone
```

| Segment | Network | Addresses |
| --- | --- | --- |
| PC–R1 | `192.168.88.0/24` | R1 `192.168.88.1`; PC starts at `192.168.88.10` |
| R1–R2 | `10.0.12.0/30` | R1 `10.0.12.1`; R2 `10.0.12.2` |
| R2–R3 | `10.0.23.0/30` | R2 `10.0.23.1`; R3 `10.0.23.2` |
| R3–phone | `192.168.30.0/24` | R3 `192.168.30.1`; phone gets a lease over Wi-Fi |

The R1 LAN uses a bridge called `bridge-lan`. The R3 wireless LAN uses a bridge called `bridge-wifi`. If your existing lab uses different bridge names, use those names consistently while matching the same port assignments.

Continue with [IP Addressing](ip-addressing.md).

## WinBox layout

Use the sidebar on the left to follow the numbered steps. Enter the lab values from the steps and tables. The guide's theme toggle also switches WinBox screenshots. Select a screenshot to open it full size.

[![WinBox 4 in light mode showing the sidebar and work area](https://manual.mikrotik.com/assets/images/new_winbox_7_configuration_interface-61e958ebecfd09714d87b780ff71a807.webp#only-light)](https://manual.mikrotik.com/assets/images/new_winbox_7_configuration_interface-61e958ebecfd09714d87b780ff71a807.webp){ .winbox-screenshot .winbox-screenshot--light }
[![WinBox 4 in dark mode showing the sidebar and work area](https://spw.ru/images/educational_articles/winbox-4-temnaya-tema.png#only-dark)](https://spw.ru/images/educational_articles/winbox-4-temnaya-tema.png){ .winbox-screenshot .winbox-screenshot--dark }

[RB951-2n specifications](https://mikrotik.com/product/RB951-2n) · [MikroTik's WinBox layout](https://manual.mikrotik.com/docs/management-tools/winbox/#configuration-interface) · [WinBox dark theme screenshot from SPW](https://spw.ru/educate/articles/winbox-4/)
