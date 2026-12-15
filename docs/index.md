# MikroTik Network Labs

Eleven hands-on labs on three MikroTik routers, all in your browser (WebFig). Every lab uses this network:

<div class="topo">
<svg viewBox="0 0 900 170" role="img" aria-label="PC1 to R1 ether2; R1 ether3 to R2 ether2; R2 ether3 to R3 ether2; R3 ether3 to PC2">
  <line x1="95" y1="70" x2="205" y2="70"/><line x1="295" y1="70" x2="405" y2="70"/>
  <line x1="495" y1="70" x2="605" y2="70"/><line x1="695" y1="70" x2="805" y2="70"/>
  <rect class="box" x="10" y="45" width="85" height="50" rx="6"/><text x="52" y="75" text-anchor="middle">PC1</text>
  <rect class="rt" x="205" y="45" width="90" height="50" rx="10"/><text class="rt-t" x="250" y="75" text-anchor="middle">R1</text>
  <rect class="rt" x="405" y="45" width="90" height="50" rx="10"/><text class="rt-t" x="450" y="75" text-anchor="middle">R2</text>
  <rect class="rt" x="605" y="45" width="90" height="50" rx="10"/><text class="rt-t" x="650" y="75" text-anchor="middle">R3</text>
  <rect class="box" x="805" y="45" width="85" height="50" rx="6"/><text x="847" y="75" text-anchor="middle">PC2</text>
  <text class="port" x="200" y="62" text-anchor="end">ether2</text><text class="port" x="300" y="62">ether3</text>
  <text class="port" x="400" y="62" text-anchor="end">ether2</text><text class="port" x="500" y="62">ether3</text>
  <text class="port" x="600" y="62" text-anchor="end">ether2</text><text class="port" x="700" y="62">ether3</text>
  <text class="net" x="150" y="118" text-anchor="middle">192.168.1.0/24</text>
  <text class="net" x="350" y="118" text-anchor="middle">10.0.12.0/30</text>
  <text class="net" x="550" y="118" text-anchor="middle">10.0.23.0/30</text>
  <text class="net" x="750" y="118" text-anchor="middle">192.168.3.0/24</text>
  <text class="port" x="150" y="138" text-anchor="middle">DHCP from R1</text>
  <text class="port" x="750" y="138" text-anchor="middle">DHCP from R3</text>
</svg>
</div>

| Device | Port | IP address |
| --- | --- | --- |
| PC1 | eth0 | from DHCP (`192.168.1.100`–`200`) |
| R1 | ether2 | `192.168.1.1/24` |
| R1 | ether3 | `10.0.12.1/30` |
| R2 | ether2 | `10.0.12.2/30` |
| R2 | ether3 | `10.0.23.1/30` |
| R3 | ether2 | `10.0.23.2/30` |
| R3 | ether3 | `192.168.3.1/24` |
| PC2 | eth0 | from DHCP (`192.168.3.100`–`200`) |

The table shows the addresses at the end of Lab 1. Labs 2–11 start from there.

## Labs

| Lab | Topic | You learn |
| --- | --- | --- |
| [1](lab1/remove-bridge.md) | Static routing | Routed ports, IP addresses, DHCP server, static routes |
| [2](labs/rip.md) | RIP | Distance-vector routing: routers share routes by hop count |
| [3](labs/ospf.md) | OSPF | Link-state routing: router ID, areas, neighbours |
| [4](labs/bgp.md) | BGP | Routing between autonomous systems (eBGP) |
| [5](labs/nat.md) | NAT | Masquerade: many private hosts behind one public address |
| [6](labs/port-forwarding.md) | Port forwarding | Destination NAT: publish a server behind NAT |
| [7](labs/firewall.md) | Firewall | Stateful filter rules, rule order |
| [8](labs/bandwidth.md) | Bandwidth limit | Simple Queues, measuring speed with iperf3 |
| [9](labs/dns.md) | DNS | The router as DNS server, static names, DNS via DHCP |
| [10](labs/ipv6.md) | IPv6 | IPv6 addresses, SLAAC, IPv6 static routes |
| [11](labs/vpn.md) | Site-to-site VPN | WireGuard tunnel between two networks |

Start with [Set up the lab](setup.md). Lab 1 builds the network step by step. Each later lab starts with Lab 1 already done, so you can do them in any order.

Every step was tested on RouterOS 7.25.3 in this lab.
