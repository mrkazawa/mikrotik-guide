# Lab 14: site-to-site VPN. Two branch offices connected through an ISP.
router 1 BRANCH1 lan1 isp1
router 2 ISP isp1 isp2
router 3 BRANCH2 lan2 isp2
host pc1 lan1
host pc2 lan2
seed() {
  addr 1 ether2 192.168.1.1/24; addr 1 ether3 100.64.1.2/30; dhcpd 1 ether2 192.168.1
  route 1 0.0.0.0/0 100.64.1.1
  addr 2 ether2 100.64.1.1/30; addr 2 ether3 100.64.2.1/30
  addr 3 ether2 192.168.2.1/24; addr 3 ether3 100.64.2.2/30; dhcpd 3 ether2 192.168.2
  route 3 0.0.0.0/0 100.64.2.1
}
