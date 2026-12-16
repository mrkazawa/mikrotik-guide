# Lab 8: port forwarding. A server in the office; a laptop on the internet.
router 1 OFFICE lan wan
router 2 ISP wan inet
host server lan 192.168.1.10/24 192.168.1.1
host laptop inet 203.0.113.50/24 203.0.113.1
seed() {
  addr 1 ether2 192.168.1.1/24; addr 1 ether3 100.64.0.2/30
  route 1 0.0.0.0/0 100.64.0.1; masq 1 ether3
  addr 2 ether2 100.64.0.1/30; addr 2 ether3 203.0.113.1/24
}
