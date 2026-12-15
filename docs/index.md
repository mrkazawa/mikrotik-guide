# MikroTik Routing Lab

Build this network in your browser with three MikroTik routers:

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

At the end, PC1 pings PC2 through R1, R2 and R3.

## Steps

1. [Set up the lab](setup.md): start the routers and PCs with Docker, open WebFig.
2. [Remove the bridge](remove-bridge.md): turn each router's switch-like setup into separate routed ports.
3. [IP addresses](ip-addresses.md): give every router port its address.
4. [DHCP for the PCs](dhcp.md): R1 and R3 hand out addresses to PC1 and PC2.
5. [Static routes](static-routes.md): tell each router where the far networks are.

Do the pages in order. Every step was tested on RouterOS 7.25.3 in this lab.
