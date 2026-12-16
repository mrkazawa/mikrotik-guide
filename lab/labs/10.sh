# Lab 10: firewall. A firewall with three networks: LAN, DMZ and the internet.
router 1 FW lan dmz wan
router 2 ISP wan inet
host pc1 lan
host server dmz 172.16.0.10/24 172.16.0.1
host laptop inet 203.0.113.50/24 203.0.113.1
seed() {
  addr 1 ether2 192.168.1.1/24; addr 1 ether3 172.16.0.1/24; addr 1 ether4 100.64.0.2/30
  dhcpd 1 ether2 192.168.1; route 1 0.0.0.0/0 100.64.0.1
  addr 2 ether2 100.64.0.1/30; addr 2 ether3 203.0.113.1/24
  route 2 192.168.1.0/24 100.64.0.2; route 2 172.16.0.0/24 100.64.0.2
}
