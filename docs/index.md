# MikroTik Network Labs

Fifteen hands-on labs on MikroTik routers, all in your browser (WebFig). Each lab has its own network, built for its topic: a line for static routing, a triangle for RIP, a square for OSPF, a weighted mesh for Dijkstra's algorithm, a diamond of switches for spanning tree, two internet providers for failover. The last lab connects two physical MikroTik routers on your desk to the routers in Docker.

| Lab | Topic | Network | You learn |
| --- | --- | --- | --- |
| [1](lab1/remove-bridge.md) | Static routing | 3 routers in a line | Routed ports, IP addresses, DHCP server, static routes |
| [2](labs/rip.md) | RIP | 3 routers in a triangle | Distance-vector routing by hop count; a new path after a cable is cut |
| [3](labs/ospf.md) | OSPF | 4 routers in a square | Link-state routing, two equal paths at once, fast recovery |
| [4](labs/dijkstra.md) | Dijkstra | 5 routers, weighted links | How OSPF finds the cheapest path; predict it by hand |
| [5](labs/bgp.md) | BGP | 4 autonomous systems | Routing between companies, AS paths, a backup path |
| [6](labs/stp.md) | Spanning tree | 4 switches in a diamond | Why loops need STP, root bridge, blocked port, recovery |
| [7](labs/nat.md) | NAT | Home network and internet | Masquerade: many private hosts behind one public address |
| [8](labs/port-forwarding.md) | Port forwarding | Office server and internet | Destination NAT: publish a server behind NAT |
| [9](labs/failover.md) | Failover | Office with two ISPs | Backup default route, check gateway |
| [10](labs/firewall.md) | Firewall | LAN, DMZ and internet | Stateful filter rules, rule order, a DMZ |
| [11](labs/bandwidth.md) | Bandwidth limit | 2 PCs, 1 router, a server | Simple Queues, measuring speed with iperf3 |
| [12](labs/dns.md) | DNS | Home network and a DNS server | The router as DNS server, static names, DNS via DHCP |
| [13](labs/ipv6.md) | IPv6 | 2 routers, 3 networks | IPv6 addresses, SLAAC, IPv6 routes |
| [14](labs/vpn.md) | Site-to-site VPN | 2 branches and an ISP | WireGuard tunnel between two networks |
| [15](labs/physical.md) | Physical meets virtual | Your 2 routers + 4 in Docker | Everything together, across real cables and a tunnel |

Start with [Set up the lab](setup.md). Each lab starts on its own fresh network, with what earlier labs taught already configured where the lab needs it, so you can do them in any order.

Every step was tested on RouterOS 7.25.3 in this lab. Lab 15 is written for RB951-2n boards on RouterOS 7.25.2, set up with WinBox 4.5.
