# Lab 11: bandwidth limit. Two PCs share one router; a speed-test server behind it.
router 1 R1 lan srv
host pc1 lan 192.168.1.11/24 192.168.1.1
host pc2 lan 192.168.1.12/24 192.168.1.1
host server srv 10.10.10.10/24 10.10.10.1
seed() { addr 1 ether2 192.168.1.1/24; addr 1 ether3 10.10.10.1/24; }
