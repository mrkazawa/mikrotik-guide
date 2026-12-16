# Lab 12: DNS. A router between two PCs and the internet, where a DNS server
# knows www.example.lab.
router 1 R1 lan inet
host pc1 lan
host pc2 lan
host dns inet 203.0.113.53/24 203.0.113.1
host web inet 203.0.113.10/24 203.0.113.1
seed() { addr 1 ether2 192.168.1.1/24; addr 1 ether3 203.0.113.1/24; dhcpd 1 ether2 192.168.1; }
hosts_ready() {
  dns "dnsmasq --local-ttl=3600 --no-resolv --no-hosts --bind-interfaces --listen-address=203.0.113.53 --address=/www.example.lab/203.0.113.10"
}
