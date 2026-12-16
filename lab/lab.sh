#!/bin/bash
# Starts lab $LAB: its routers (RouterOS CHR in QEMU), hosts (network
# namespaces) and the cables between them (Linux bridges). Each lab's network
# and starting configuration is in /lab/labs/<n>.sh.
# ether1 of every router is a management port that only carries WebFig to the
# host, so nothing done in a lab can lock you out.
set -e
IMG=/images/chr.img
LAB=${LAB:-1}
[ -f /lab/labs/$LAB.sh ] || { echo "LAB must be one of: $(ls /lab/labs | sed 's/\.sh//' | sort -n | tr '\n' ' ')" >&2; exit 1; }

# After "docker start" the old run's namespaces and sockets are still on disk.
ip -all netns delete 2>/dev/null || true
rm -rf /run/lab /var/lib/dhcp-* /srv/hosts
mkdir -p /run/lab /vm /srv/hosts
: > /run/lab/cables; : > /run/lab/routers; : > /run/lab/hosts

cable_up() { ip link show "$1" >/dev/null 2>&1 || { ip link add "$1" type bridge ageing_time 0; ip link set "$1" up; }; }

# router N NAME CABLE... : cables for ether2, ether3, ... ("-" = nothing plugged in)
# Options before N: --wan (ether1 can reach the PC's network, used to stand in
# for a physical router), --udp PORT (forward UDP PORT from the PC to ether1).
router() {
  local wan=0 udp=""
  while [[ $1 == --* ]]; do case $1 in --wan) wan=1; shift;; --udp) udp=$2; shift 2;; esac; done
  local n=$1 name=$2; shift 2
  local fresh=0
  [ -f /vm/r$n.qcow2 ] || { qemu-img create -q -f qcow2 -F raw -b $IMG /vm/r$n.qcow2; fresh=1; }
  local restrict=on; [ $wan = 1 ] || [ -n "$udp" ] && restrict=off  # replies to forwarded UDP need it
  local nd="user,id=n1,net=172.31.0.0/24,host=172.31.0.2,dhcpstart=172.31.0.15,restrict=$restrict,hostfwd=tcp:127.0.0.1:1808$n-172.31.0.15:80"
  [ -n "$udp" ] && nd+=",hostfwd=udp:127.0.0.1:$((udp+10000))-172.31.0.15:$udp"
  local args=(-netdev "$nd" -device virtio-net-pci,netdev=n1,mac=0c:00:00:00:0$n:01)
  local i=2 down=()
  for cable in "$@"; do
    local tap=r${n}e$i
    ip tuntap add $tap mode tap; ip link set $tap up
    if [ "$cable" = "-" ]; then down+=(n$i); else
      cable_up $cable; ip link set $tap master $cable
      echo "$cable $name ether$i router $n n$i" >> /run/lab/cables
    fi
    args+=(-netdev tap,id=n$i,ifname=$tap,script=no,downscript=no
           -device virtio-net-pci,netdev=n$i,mac=0c:00:00:00:0$n:0$i)
    i=$((i+1))
  done
  qemu-system-x86_64 -name $name -m 256 -smp 1 -display none -daemonize \
    -drive file=/vm/r$n.qcow2,format=qcow2,if=ide \
    -serial unix:/run/lab/r$n.con,server,nowait \
    -monitor unix:/run/lab/r$n.mon,server,nowait "${args[@]}"
  for d in "${down[@]}"; do   # empty sockets show as "not running"
    echo "set_link $d off" | socat - UNIX-CONNECT:/run/lab/r$n.mon >/dev/null
  done
  echo "$n $name $fresh" >> /run/lab/routers
  # QEMU only accepts forwarded connections on loopback; relay the published port.
  socat TCP4-LISTEN:808$n,fork,reuseaddr TCP4:127.0.0.1:1808$n &
  # Same for UDP (WireGuard): the router then sees the PC as 172.31.0.2, which it can answer.
  [ -n "$udp" ] && socat UDP4-LISTEN:$udp,fork,reuseaddr UDP4:127.0.0.1:$((udp+10000)) &
}

# host NAME CABLE [ADDRESS/PREFIX GATEWAY]   (no address: the host uses DHCP)
NHOST=0
host() {
  local name=$1 cable=$2 addr=$3 gw=$4
  NHOST=$((NHOST+1))
  cable_up $cable
  ip netns add $name
  ip link add $name-nic type veth peer name eth0 netns $name
  ip link set $name-nic master $cable up
  ip -n $name link set eth0 address 02:00:00:00:0$NHOST:10
  ip -n $name link set lo up
  ip -n $name link set eth0 up
  if [ -n "$addr" ]; then
    ip -n $name addr add $addr dev eth0
    [ -n "$gw" ] && ip -n $name route add default via $gw
  fi
  ln -sf /usr/local/bin/host /usr/local/bin/$name
  echo "$cable ${name^^} eth0 host $name $name-nic" >> /run/lab/cables
  echo "$name ${addr:-dhcp}" >> /run/lab/hosts
}
hroute() { ip -n $1 route add $2 via $3; }               # NAME DST GW
hdns() { mkdir -p /var/lib/dhcp-$1; echo "nameserver $2" > /var/lib/dhcp-$1/resolv.conf; }

# ---- RouterOS REST API, used to set where a lab starts ----
api() { # n method path [json]   (retried: a booting router may not be ready yet)
  for try in $(seq 1 60); do
    curl -s -f -u admin: -X "$2" "http://127.0.0.1:1808$1/rest$3" \
         -H "content-type: application/json" ${4:+-d "$4"} >/dev/null && return 0
    sleep 2
  done
  echo "router $1: $2 $3 $4 failed" >&2; return 1
}
addr() { local n=$1 ifc=$2; shift 2; for a in "$@"; do api $n PUT /ip/address '{"address":"'$a'","interface":"'$ifc'"}'; done; }
addr6() { api $1 PUT /ipv6/address '{"address":"'$3'","interface":"'$2'"'${4:+,$4}'}'; }
dhcpd() { # n interface 192.168.1 [dns]   -> pool .100-.200, gateway .1
  local n=$1 ifc=$2 net=$3
  api $n PUT /ip/pool '{"name":"dhcp-'$ifc'","ranges":"'$net'.100-'$net'.200"}'
  api $n PUT /ip/dhcp-server/network '{"address":"'$net'.0/24","gateway":"'$net'.1"'${4:+,'"dns-server":"'$4'"'}'}'
  api $n PUT /ip/dhcp-server '{"name":"dhcp-'$ifc'","interface":"'$ifc'","address-pool":"dhcp-'$ifc'"}'
}
route() { api $1 PUT /ip/route '{"dst-address":"'$2'","gateway":"'$3'"'${4:+,$4}'}'; }
masq() { api $1 PUT /ip/firewall/nat '{"chain":"srcnat","out-interface":"'$2'","action":"masquerade"}'; }
ospf() { # n router-id   (instance ospf1, area backbone)
  api $1 PUT /routing/ospf/instance '{"name":"ospf1","router-id":"'$2'"}'
  api $1 PUT /routing/ospf/area '{"name":"backbone","instance":"ospf1","area-id":"0.0.0.0"}'
}
ospf_if() { # n interface cost [extra json]
  api $1 PUT /routing/ospf/interface-template '{"area":"backbone","interfaces":"'$2'","cost":"'$3'"'${4:+,$4}'}'
}
ospf_net() { # n network [extra json]
  api $1 PUT /routing/ospf/interface-template '{"area":"backbone","networks":"'$2'"'${3:+,$3}'}'
}
bgp() { api $1 PUT /routing/bgp/instance '{"name":"bgp1","as":"'$2'","router-id":"'$3'"}'; }
bgp_peer() { # n name remote-address remote-as
  api $1 PUT /routing/bgp/connection '{"name":"'$2'","instance":"bgp1","remote.address":"'$3'","remote.as":"'$4'","local.role":"ebgp","output.redistribute":"connected"}'
}
seed_defconf() { # home-router style: ether2-ether5 in one bridge, 192.168.88.1
  local n=$1 p
  api $n PUT /interface/bridge '{"name":"bridge","comment":"defconf"}'
  for p in 2 3 4 5; do api $n PUT /interface/bridge/port '{"bridge":"bridge","interface":"ether'$p'","comment":"defconf"}'; done
  api $n PUT /ip/address '{"address":"192.168.88.1/24","interface":"bridge","comment":"defconf"}'
  api $n PUT /ip/pool '{"name":"default-dhcp","ranges":"192.168.88.10-192.168.88.254"}'
  api $n PUT /ip/dhcp-server/network '{"address":"192.168.88.0/24","gateway":"192.168.88.1","comment":"defconf"}'
  api $n PUT /ip/dhcp-server '{"name":"defconf","interface":"bridge","address-pool":"default-dhcp"}'
}

# Defaults a lab file can change.
DHCP_AT_START=1                 # hosts without an address run dhclient at start
seed() { :; }
hosts_ready() { :; }
. /lab/labs/$LAB.sh             # topology (router/host lines), seed(), hosts_ready()

# First boot only: name, no "password expired" prompt, starting configuration.
while read -r n name fresh; do
  until curl -s -f -o /dev/null -u admin: http://127.0.0.1:1808$n/rest/system/resource; do sleep 2; done
  if [ "$fresh" = 1 ]; then
    api $n POST /system/identity/set '{"name":"'$name'"}'
    api $n POST /user/set '{".id":"admin","password":""}'
    api $n PATCH /interface/ether1 '{"comment":"MANAGEMENT - do not change"}'
    api $n PATCH /ip/dhcp-client/client1 '{"add-default-route":"no","comment":"MANAGEMENT - do not change"}'
  fi
  echo "$name is up: http://localhost:808$n"
done < /run/lab/routers
if [ ! -f /vm/seeded ]; then seed; touch /vm/seeded; fi

# A web server (port 80) and a speed-test server (iperf3, port 5201) on each host.
while read -r h a; do
  mkdir -p /srv/hosts/$h; echo "Hello from ${h^^}" > /srv/hosts/$h/index.html
  /usr/local/bin/$h "busybox httpd -p 80 -h /srv/hosts/$h; iperf3 -s -D"
  if [ "$a" = dhcp ] && [ "$DHCP_AT_START" = 1 ]; then /usr/local/bin/$h "dhclient eth0" >/dev/null 2>&1 || true; fi
done < /run/lab/hosts
hosts_ready

echo "Lab $LAB network:"
while read -r n name fresh; do printf '  %-8s WebFig http://localhost:808%s\n' "$name" "$n"; done < /run/lab/routers
while read -r h a; do
  ip4=$(ip -n $h -4 -br addr show eth0 | awk '{print $3}')
  [ -n "$ip4" ] || ip4="IPv6 only $(ip -n $h -6 addr show eth0 scope global | awk '/inet6/{print $2; exit}')"
  printf '  %-8s %s\n' "${h^^}" "$ip4"
done < /run/lab/hosts
echo "Lab $LAB ready."
exec sleep infinity
