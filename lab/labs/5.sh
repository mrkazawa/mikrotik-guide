# Lab 5: BGP. A customer (R1) and three ISPs (R2, R3, R4); a server behind R4.
router 1 R1 lan1 c12
router 2 R2 c12 c23 c24
router 3 R3 c23 c34
router 4 R4 c24 c34 srv
host pc1 lan1
host server srv 203.0.113.10/24 203.0.113.1
seed() {
  addr 1 ether2 192.168.1.1/24; addr 1 ether3 10.0.12.1/30; dhcpd 1 ether2 192.168.1
  addr 2 ether2 10.0.12.2/30; addr 2 ether3 10.0.23.1/30; addr 2 ether4 10.0.24.1/30
  addr 3 ether2 10.0.23.2/30; addr 3 ether3 10.0.34.1/30
  addr 4 ether2 10.0.24.2/30; addr 4 ether3 10.0.34.2/30; addr 4 ether4 203.0.113.1/24
  # R3 and R4 belong to other companies: they are already set up.
  bgp 3 65003 3.3.3.3; bgp_peer 3 to-R2 10.0.23.1 65002; bgp_peer 3 to-R4 10.0.34.2 65004
  bgp 4 65004 4.4.4.4; bgp_peer 4 to-R2 10.0.24.1 65002; bgp_peer 4 to-R3 10.0.34.1 65003
}
