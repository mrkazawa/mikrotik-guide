# Final Checks

| Check | Expected result |
| --- | --- |
| Cabling and connected routes | Both transit links are up and show `/30` connected routes |
| Wired DHCP | R1 shows one bound lease for the PC in the wired pool |
| Wireless DHCP | The phone joins the group SSID and R3 shows a bound lease in the wireless pool |
| RIPv2 | The six lab static routes are disabled and both remote endpoint LANs are reachable via active RIP routes |
| End-to-end routing | The PC reaches `192.168.30.1` and completes the endpoint test |
| Convergence | Pings stop during the R2–R3 outage and recover after reconnecting |
| Packet analysis | A capture shows RIPv2 and ICMP, and a separate PC capture shows DHCP |

## Troubleshoot in order

- **WinBox can't find a router.** Use a direct cable on its current management port and select its MAC address in **Neighbors**. Have the instructor check interface restrictions if MAC access is unavailable.
- **The PC or phone has no lease.** Check its connection and DHCP settings. On the router, verify the bridge is running, the client port belongs to it, and the pool and enabled server match its subnet.
- **Local ping passes, remote ping fails.** Check the next hop and return route. Read **IP → Routes** on both sides and confirm the R1 and R3 LANs have different subnets.
- **RIP has neighbors but no LAN routes.** Check **Redistribute → connected**, active bridge addresses, route filters, and whether a static route is still preferred.
- **Packets are missing.** Check the capture adapter, capture filter, and traffic source. DHCP stays on the relevant client LAN. TZSP only streams frames visible to the router's sniffer.

## Submit your lab evidence

Submit the two DHCP leases, one active RIP route from each router, the PC's end-to-end test, outage and recovery observations, and an annotated capture showing a RIP prefix, an ICMP exchange, and a DHCP exchange. Explain which interface you captured on and why. Leave out passwords and unrelated traffic.
