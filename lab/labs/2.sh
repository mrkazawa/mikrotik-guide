# Lab 2: RIP. A triangle of routers, one PC on each.
router 1 R1 lan1 c12 c13
router 2 R2 lan2 c12 c23
router 3 R3 lan3 c13 c23
host pc1 lan1
host pc2 lan2
host pc3 lan3
seed() {
  addr 1 ether2 192.168.1.1/24; addr 1 ether3 10.0.12.1/30; addr 1 ether4 10.0.13.1/30
  addr 2 ether2 192.168.2.1/24; addr 2 ether3 10.0.12.2/30; addr 2 ether4 10.0.23.1/30
  addr 3 ether2 192.168.3.1/24; addr 3 ether3 10.0.13.2/30; addr 3 ether4 10.0.23.2/30
  for n in 1 2 3; do dhcpd $n ether2 192.168.$n; done
}
