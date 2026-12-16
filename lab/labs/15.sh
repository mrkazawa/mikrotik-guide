# Lab 15: physical routers meet the Docker lab. Four routers and a server run
# here; your two physical routers connect to R1 through a WireGuard tunnel on
# UDP port 13231 of this PC.
router --udp 13231 1 R1 c12 c13
router 2 R2 c12 c24
router 3 R3 c13 c34
router 4 R4 c24 c34 srv
host server srv 172.16.0.10/24 172.16.0.1
seed() {
  addr 1 ether2 10.0.12.1/30; addr 1 ether3 10.0.13.1/30
  addr 2 ether2 10.0.12.2/30; addr 2 ether3 10.0.24.1/30
  addr 3 ether2 10.0.13.2/30; addr 3 ether3 10.0.34.1/30
  addr 4 ether2 10.0.24.2/30; addr 4 ether3 10.0.34.2/30; addr 4 ether4 172.16.0.1/24
  for n in 1 2 3 4; do ospf $n $n.$n.$n.$n; done
  ospf_if 1 ether2 10 '"type":"ptp"'; ospf_if 1 ether3 10 '"type":"ptp"'
  ospf_if 2 ether2 10 '"type":"ptp"'; ospf_if 2 ether3 10 '"type":"ptp"'
  ospf_if 3 ether2 10 '"type":"ptp"'; ospf_if 3 ether3 10 '"type":"ptp"'
  ospf_if 4 ether2 10 '"type":"ptp"'; ospf_if 4 ether3 10 '"type":"ptp"'
  ospf_if 4 ether4 1 '"passive":"yes"'
  # The tunnel to your physical routers: R1 side, waiting for its peer.
  api 1 PUT /interface/wireguard '{"name":"wg-hw","listen-port":"13231"}'
  addr 1 wg-hw 10.255.0.2/30
  ospf_if 1 wg-hw 10 '"type":"ptp"'
}
