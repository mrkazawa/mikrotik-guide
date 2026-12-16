# Lab 13: IPv6 only. R1 has two LANs; a server sits behind R2.
DHCP_AT_START=0                       # no IPv4 in this lab
router 1 R1 lana lanb c12
router 2 R2 c12 srv
host pc1 lana
host pc2 lanb
host server srv
ip netns exec server sysctl -qw net.ipv6.conf.eth0.accept_ra=0
ip -n server addr add 2001:db8:100::10/64 dev eth0
ip -n server -6 route add default via 2001:db8:100::1
