# Lab 7: NAT. A home network behind a home router; a web server on the internet.
router 1 HOME lan wan
router 2 ISP wan inet
host pc1 lan
host pc2 lan
host web inet 203.0.113.10/24 203.0.113.1
seed() {
  addr 1 ether2 192.168.1.1/24; addr 1 ether3 100.64.0.2/30; dhcpd 1 ether2 192.168.1
  route 1 0.0.0.0/0 100.64.0.1
  addr 2 ether2 100.64.0.1/30; addr 2 ether3 203.0.113.1/24
}
