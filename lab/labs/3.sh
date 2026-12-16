# Lab 3: OSPF. A square of four routers: two equal paths between PC1 and PC2.
router 1 R1 lan1 c12 c14
router 2 R2 c12 c23
router 3 R3 lan3 c23 c34
router 4 R4 c14 c34
host pc1 lan1
host pc2 lan3
seed() {
  addr 1 ether2 192.168.1.1/24; addr 1 ether3 10.0.12.1/30; addr 1 ether4 10.0.14.1/30
  addr 2 ether2 10.0.12.2/30;   addr 2 ether3 10.0.23.1/30
  addr 3 ether2 192.168.3.1/24; addr 3 ether3 10.0.23.2/30; addr 3 ether4 10.0.34.1/30
  addr 4 ether2 10.0.14.2/30;   addr 4 ether3 10.0.34.2/30
  dhcpd 1 ether2 192.168.1; dhcpd 3 ether2 192.168.3
}
