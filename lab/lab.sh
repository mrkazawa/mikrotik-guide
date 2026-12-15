#!/bin/bash
# Starts the lab. Cables are Linux bridges; router ports are QEMU tap devices;
# PCs are network namespaces. ether1 of each router is a management port that
# only carries WebFig to the host, so lab changes cannot lock you out.
set -e
IMG=/images/chr.img
# After "docker start" the old run's namespaces and sockets are still on disk.
ip -all netns delete 2>/dev/null || true
rm -rf /run/lab /run/netns /var/lib/dhcp-pc1 /var/lib/dhcp-pc2
mkdir -p /run/lab /vm

for c in c-pc1 c-12 c-23 c-pc2; do ip link add $c type bridge; ip link set $c up; done

add_pc() { # name mac cable
  ip netns add $1
  ip link add $1-nic type veth peer name eth0 netns $1
  ip link set $1-nic master $3 up
  ip -n $1 link set eth0 address $2
  ip -n $1 link set lo up
  ip -n $1 link set eth0 up
}
add_pc pc1 02:00:00:00:01:10 c-pc1
add_pc pc2 02:00:00:00:03:10 c-pc2

start_router() { # n cable-for-ether2..ether5 ("-" = nothing plugged in)
  local n=$1; shift
  local fresh=0
  [ -f /vm/r$n.qcow2 ] || { qemu-img create -q -f qcow2 -F raw -b $IMG /vm/r$n.qcow2; fresh=1; }
  local args=(-netdev "user,id=n1,net=172.31.0.0/24,host=172.31.0.2,dhcpstart=172.31.0.15,restrict=on,hostfwd=tcp:127.0.0.1:1808$n-172.31.0.15:80"
              -device virtio-net-pci,netdev=n1,mac=0c:00:00:00:0$n:01)
  local i=2 down=()
  for cable in "$@"; do
    local tap=r${n}e$i
    ip tuntap add $tap mode tap; ip link set $tap up
    if [ "$cable" = "-" ]; then down+=(n$i); else ip link set $tap master $cable; fi
    args+=(-netdev tap,id=n$i,ifname=$tap,script=no,downscript=no
           -device virtio-net-pci,netdev=n$i,mac=0c:00:00:00:0$n:0$i)
    i=$((i+1))
  done
  qemu-system-x86_64 -name R$n -m 256 -smp 1 -display none -daemonize \
    -drive file=/vm/r$n.qcow2,format=qcow2,if=ide \
    -serial unix:/run/lab/r$n.con,server,nowait \
    -monitor unix:/run/lab/r$n.mon,server,nowait "${args[@]}"
  for d in "${down[@]}"; do   # empty sockets show as "not running"
    echo "set_link $d off" | socat - UNIX-CONNECT:/run/lab/r$n.mon >/dev/null
  done
  echo $fresh > /run/lab/r$n.fresh
  # QEMU only accepts forwarded connections on loopback; relay the published port.
  socat TCP4-LISTEN:808$n,fork,reuseaddr TCP4:127.0.0.1:1808$n &
}
start_router 1 c-pc1 c-12 - -
start_router 2 c-12 c-23 - -
start_router 3 c-23 c-pc2 - -

api() { # n method path [json]   (retried: a booting router may not be ready yet)
  for try in $(seq 1 60); do
    curl -s -f -u admin: -X "$2" "http://127.0.0.1:1808$1/rest$3" \
         -H "content-type: application/json" ${4:+-d "$4"} >/dev/null && return 0
    sleep 2
  done
  echo "R$1: $2 $3 failed" >&2; return 1
}

# Where each lab starts (docker run -e LAB=n). Lab 1 starts from a router as it
# comes out of the box; later labs start with the work of Lab 1 already done.
LAB=${LAB:-1}
case $LAB in 1|2|3|4|5|6|7|8|9|10|11) ;; *) echo "LAB must be 1-11" >&2; exit 1;; esac
declare -A ADDR=(
  [1]="192.168.1.1/24 ether2|10.0.12.1/30 ether3"
  [2]="10.0.12.2/30 ether2|10.0.23.1/30 ether3"
  [3]="10.0.23.2/30 ether2|192.168.3.1/24 ether3")
# Every network known everywhere (end of Lab 1).
declare -A ROUTES_ALL=(
  [1]="192.168.3.0/24 10.0.12.2|10.0.23.0/30 10.0.12.2"
  [2]="192.168.1.0/24 10.0.12.1|192.168.3.0/24 10.0.23.2"
  [3]="192.168.1.0/24 10.0.23.1|10.0.12.0/30 10.0.23.1")
# NAT labs: beyond R1 nobody knows 192.168.1.0/24, like the internet.
declare -A ROUTES_NAT=(
  [1]="192.168.3.0/24 10.0.12.2|10.0.23.0/30 10.0.12.2"
  [2]="192.168.3.0/24 10.0.23.2"
  [3]="10.0.12.0/30 10.0.23.1")
# VPN lab: R2 is "the internet": it carries only the 10.0.x.x links.
declare -A ROUTES_VPN=(
  [1]="10.0.23.0/30 10.0.12.2"
  [2]=""
  [3]="10.0.12.0/30 10.0.23.1")

seed_defconf() { # home-router style: ether2-ether5 in one bridge, 192.168.88.1
  local n=$1 p
  api $n PUT /interface/bridge '{"name":"bridge","comment":"defconf"}'
  for p in 2 3 4 5; do api $n PUT /interface/bridge/port '{"bridge":"bridge","interface":"ether'$p'","comment":"defconf"}'; done
  api $n PUT /ip/address '{"address":"192.168.88.1/24","interface":"bridge","comment":"defconf"}'
  api $n PUT /ip/pool '{"name":"default-dhcp","ranges":"192.168.88.10-192.168.88.254"}'
  api $n PUT /ip/dhcp-server/network '{"address":"192.168.88.0/24","gateway":"192.168.88.1","comment":"defconf"}'
  api $n PUT /ip/dhcp-server '{"name":"defconf","interface":"bridge","address-pool":"default-dhcp"}'
}
seed_lab1() { # addresses and DHCP servers from Lab 1 (no routes)
  local n=$1 a pc net ifc list
  IFS='|' read -ra list <<< "${ADDR[$n]}"
  for a in "${list[@]}"; do set -- $a
    api $n PUT /ip/address '{"address":"'$1'","interface":"'$2'"}'; done
  case $n in 1) pc=pc1 net=192.168.1 ifc=ether2;; 3) pc=pc2 net=192.168.3 ifc=ether3;; *) return 0;; esac
  api $n PUT /ip/pool '{"name":"dhcp-'$pc'","ranges":"'$net'.100-'$net'.200"}'
  api $n PUT /ip/dhcp-server/network '{"address":"'$net'.0/24","gateway":"'$net'.1"}'
  api $n PUT /ip/dhcp-server '{"name":"dhcp-'$pc'","interface":"'$ifc'","address-pool":"dhcp-'$pc'"}'
}
seed_routes() { # n "dst gw|dst gw"
  local n=$1 r list
  IFS='|' read -ra list <<< "$2"
  for r in "${list[@]}"; do set -- $r
    api $n PUT /ip/route '{"dst-address":"'$1'","gateway":"'$2'"}'; done
}

# First boot only.
for n in 1 2 3; do
  until curl -s -f -o /dev/null -u admin: http://127.0.0.1:1808$n/rest/system/resource; do sleep 2; done
  if [ "$(cat /run/lab/r$n.fresh)" = 1 ]; then
    api $n POST /system/identity/set '{"name":"R'$n'"}'
    api $n POST /user/set '{".id":"admin","password":""}'   # no "password expired" prompt
    api $n PATCH /interface/ether1 '{"comment":"MANAGEMENT - do not change"}'
    api $n PATCH /ip/dhcp-client/client1 '{"add-default-route":"no","comment":"MANAGEMENT - do not change"}'
    case $LAB in
      1) seed_defconf $n ;;
      2|3|4) seed_lab1 $n ;;
      5) seed_lab1 $n; seed_routes $n "${ROUTES_NAT[$n]}" ;;
      6) seed_lab1 $n; seed_routes $n "${ROUTES_NAT[$n]}"
         [ $n = 1 ] && api 1 PUT /ip/firewall/nat '{"chain":"srcnat","out-interface":"ether3","action":"masquerade","comment":"Lab 5"}' ;;
      11) seed_lab1 $n; seed_routes $n "${ROUTES_VPN[$n]}" ;;
      *) seed_lab1 $n; seed_routes $n "${ROUTES_ALL[$n]}" ;;
    esac
  fi
  echo "R$n ready: http://localhost:808$n"
done

# A web server (port 80) and a speed-test server (iperf3, port 5201) on each PC.
for pc in pc1 pc2; do /usr/local/bin/$pc "busybox httpd -p 80 -h /srv/$pc; iperf3 -s -D"; done
# From Lab 2 on, the PCs ask for their addresses at start (Lab 1 teaches this).
if [ "$LAB" != 1 ]; then
  for pc in pc1 pc2; do /usr/local/bin/$pc "dhclient eth0" >/dev/null 2>&1 || true; done
  echo "PC1 $(ip -n pc1 -4 -br addr show eth0 | awk '{print $3}')   PC2 $(ip -n pc2 -4 -br addr show eth0 | awk '{print $3}')"
fi
echo "Lab $LAB ready. Open WebFig: R1 http://localhost:8081  R2 http://localhost:8082  R3 http://localhost:8083"
exec sleep infinity
