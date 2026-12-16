# Lab 4: Dijkstra. Five routers, links with different OSPF costs.
router 1 R1 lan1 c12 c13
router 2 R2 c12 c23 c24
router 3 R3 c13 c23 c34 c35
router 4 R4 c24 c34 c45
router 5 R5 lan5 c35 c45
host pc1 lan1
host pc2 lan5
link() { # a b cost: 10.0.ab.0/30, a gets .1 on port pa, b gets .2 on port pb
  addr $1 $4 10.0.$1$2.1/30; addr $2 $5 10.0.$1$2.2/30
  ospf_if $1 $4 $3 '"type":"ptp"'; ospf_if $2 $5 $3 '"type":"ptp"'
}
seed() {
  for n in 1 2 3 4 5; do ospf $n $n.$n.$n.$n; done
  addr 1 ether2 192.168.1.1/24; ospf_if 1 ether2 1 '"passive":"yes"'; dhcpd 1 ether2 192.168.1
  addr 5 ether2 192.168.5.1/24; ospf_if 5 ether2 1 '"passive":"yes"'; dhcpd 5 ether2 192.168.5
  link 1 2 10 ether3 ether2
  link 1 3 30 ether4 ether2
  link 2 3 10 ether3 ether3
  link 2 4 40 ether4 ether2
  link 3 4 10 ether4 ether3
  link 3 5 50 ether5 ether3
  link 4 5 10 ether4 ether4
}
