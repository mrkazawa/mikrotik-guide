# Lab 9: failover. An office with two internet providers.
router 1 OFFICE lan isp1 isp2
router 2 ISP1 isp1 inet
router 3 ISP2 isp2 inet
host pc1 lan
host server inet 203.0.113.10/24 203.0.113.1
hroute server 100.64.2.0/30 203.0.113.2
seed() {
  addr 1 ether2 192.168.1.1/24; dhcpd 1 ether2 192.168.1
  addr 1 ether3 100.64.1.2/30; addr 1 ether4 100.64.2.2/30
  masq 1 ether3; masq 1 ether4
  addr 2 ether2 100.64.1.1/30; addr 2 ether3 203.0.113.1/24
  addr 3 ether2 100.64.2.1/30; addr 3 ether3 203.0.113.2/24
}
