#!/bin/bash
# Replays Labs 2-15, each on a fresh lab container (LAB=n), and checks every
# result from the hosts. Stops at the first step that fails.
#   ./labs.sh            all labs        ./labs.sh 5 6     only Labs 5 and 6
# Lab 15 also starts a second container (hw-sim) whose routers stand in for the
# physical routers; PCIP is this PC's address on its network (default: found).
set -e
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")"
docker build -q -t mikrotik-lab ../../lab >/dev/null
boot() { # container lab ports...
  local c=$1 n=$2; shift 2
  docker rm -f $c >/dev/null 2>&1 || true
  docker run -d --name $c --privileged -e LAB=$n "$@" mikrotik-lab >/dev/null
  until docker logs $c 2>&1 | grep -q "^Lab .* ready\.$"; do
    [ "$(docker inspect -f {{.State.Running}} $c)" = true ] || { docker logs $c; exit 1; }; sleep 5
  done
}
start() { boot mikrotik-lab $1 -p 8081-8085:8081-8085 ${2:+"$2"}; echo "===== Lab $1"; docker logs mikrotik-lab 2>&1 | sed -n '/network:/,$p'; }
h() { docker exec ${C:-mikrotik-lab} $1 "$2" 2>&1 | grep -vE 'job control|ioctl' || true; }
must() { # host command regex
  local out; out=$(h $1 "$2")
  echo "$1\$ $2"; echo "$out"
  echo "$out" | grep -qE "$3" || { echo "FAILED: expected /$3/"; exit 1; }
}
lab() { echo "lab\$ $*"; docker exec mikrotik-lab "$@"; }
settle() { local i; for i in $(seq 20); do h $1 "$2" | grep -qE "$3" && return; sleep 3; done; } # wait until a check passes (routing converges), then run must
converge() { settle "$@"; must "$@"; }
stage() { for s in "$@"; do ./run.sh labs.mjs $s > /tmp/stage.log 2>&1 || { cat /tmp/stage.log; echo "FAILED stage $s"; exit 1; }; grep -E '^(shot|peek|  \+|route form|R[0-9] |bridge form)' /tmp/stage.log | cut -c1-400 || true; done; }
PING='ping -c 3 -W 2'
OK=' 0% packet loss'; LOST='100% packet loss'
# Ping every 0.2 s while a cable is pulled: how many replies are lost.
outage() { # host target cut-args...
  local hst=$1 to=$2; shift 2
  docker exec mikrotik-lab bash -c "$hst 'ping -i 0.2 -c 100 -W 1 $to' > /tmp/outage.log 2>&1 & sleep 3; cable cut $*; wait" >/dev/null 2>&1 || true
  MSYS_NO_PATHCONV=1 docker exec mikrotik-lab grep -E 'transmitted' /tmp/outage.log
}

lab2() { start 2; must pc1 "$PING 192.168.3.200" "$LOST"
  stage rip ripcheck
  must pc1 "$PING 192.168.2.200" "$OK"; must pc1 "$PING 192.168.3.200" "$OK"
  must pc1 'traceroute -n 192.168.3.200' ' 2  10\.0\.13\.2'
  lab cable cut R1 R3; SECONDS=0; stage ripcut; echo "rerouted in ${SECONDS}s"
  must pc1 "$PING 192.168.3.200" "$OK"; must pc1 'traceroute -n 192.168.3.200' ' 2  10\.0\.12\.2 .*| 3  10\.0\.23\.2'
  lab cable fix R1 R3; }
lab3() { start 3; stage ospf ospfcheck; must pc1 "$PING 192.168.3.200" "$OK"
  must pc1 'traceroute -n 192.168.3.200' '192\.168\.3\.200'
  outage pc1 192.168.3.200 R1 R2; stage ospfcut
  must pc1 'traceroute -n 192.168.3.200' ' 2  10\.0\.14\.2'; lab cable fix R1 R2; }
lab4() { start 4
  for i in $(seq 60); do curl -s -u admin: "http://localhost:8081/rest/ip/route?dst-address=192.168.5.0/24" | grep -q "10.0.12.2%" && break; sleep 3; done; sleep 5
  must pc1 'traceroute -n 192.168.5.200' ' 4  10\.0\.34\.2'
  stage dijkstra djcost; sleep 10
  converge pc1 'traceroute -n 192.168.5.200' ' 3  10\.0\.24\.2'
  lab cable cut R2 R4; sleep 10
  converge pc1 'traceroute -n 192.168.5.200' ' 4  10\.0\.35\.2'; lab cable fix R2 R4; }
lab5() { start 5; must pc1 "$PING 203.0.113.10" "$LOST"
  stage bgp bgpcheck; must pc1 'curl -s -m 5 http://203.0.113.10' 'Hello from SERVER'
  must pc1 'traceroute -n 203.0.113.10' ' 3  10\.0\.24\.2'
  lab cable cut R2 R4; SECONDS=0; stage bgpcut; echo "rerouted in ${SECONDS}s"
  must pc1 'traceroute -n 203.0.113.10' ' 3  10\.0\.23\.2'; must pc1 'curl -s -m 5 http://203.0.113.10' 'Hello from SERVER'
  lab cable fix R2 R4; }
lab6() { start 6; must pc1 "$PING 192.168.100.20" "$LOST"
  stage stp; sleep 5; must pc1 "$PING 192.168.100.20" "$OK"; stage stpcheck
  outage pc1 192.168.100.20 SW2 SW4; stage stpcut; must pc1 "$PING 192.168.100.20" "$OK"; lab cable fix SW2 SW4; }
lab7() { start 7; must pc1 "$PING 203.0.113.10" "$LOST"
  stage natbefore nat; must pc1 "$PING 203.0.113.10" "$OK"; must pc2 'curl -s -m 5 http://203.0.113.10' 'Hello from WEB'
  echo "WEB\$ tcpdump -n -i eth0 icmp   (while PC1 pings)"
  docker exec mikrotik-lab bash -c "web 'timeout 8 tcpdump -n -l -i eth0 -c 4 icmp' 2>/dev/null & sleep 2; pc1 'ping -c 2 203.0.113.10 >/dev/null'; wait" 2>&1 | tee /tmp/td.log | grep -E 'IP '
  grep -q 'IP 100.64.0.2 > 203.0.113.10' /tmp/td.log || { echo 'FAILED: source not translated'; exit 1; }
  stage natafter; }
lab8() { start 8; must laptop 'curl -s -m 5 http://100.64.0.2:8080; echo "exit code $?"' 'exit code (7|28)'
  stage portfwd; must laptop 'curl -s -m 5 http://100.64.0.2:8080' 'Hello from SERVER'
  echo "SERVER\$ tcpdump -n -i eth0 tcp port 80   (while LAPTOP connects)"
  docker exec mikrotik-lab bash -c "server 'timeout 8 tcpdump -n -l -i eth0 -c 2 tcp port 80' 2>/dev/null & sleep 2; laptop 'curl -s -m 3 http://100.64.0.2:8080 >/dev/null'; wait" 2>&1 | tee /tmp/td.log | grep -E 'IP '
  grep -q 'IP 203.0.113.50\.[0-9]* > 192.168.1.10.80' /tmp/td.log || { echo 'FAILED: laptop address not seen'; exit 1; }
  stage portfwdafter; }
lab9() { start 9; must pc1 "$PING 203.0.113.10" "$LOST"
  stage failover; must pc1 "$PING 203.0.113.10" "$OK"; must pc1 'traceroute -n 203.0.113.10' ' 2  100\.64\.1\.1'
  lab power off ISP1; stage fodead; must pc1 "$PING 203.0.113.10" "$LOST"
  lab power on ISP1; sleep 5; must pc1 "$PING 203.0.113.10" "$OK"
  stage focheck; lab power off ISP1; SECONDS=0; stage foafter; echo "failed over in ${SECONDS}s"
  must pc1 "$PING 203.0.113.10" "$OK"; must pc1 'traceroute -n 203.0.113.10' ' 2  100\.64\.2\.1'
  lab power on ISP1; SECONDS=0; stage foback; echo "back in ${SECONDS}s"; must pc1 'traceroute -n 203.0.113.10' ' 2  100\.64\.1\.1'; }
lab10() { start 10; must laptop "$PING 192.168.1.200" "$OK"
  stage firewall
  must pc1 'curl -s -m 5 http://172.16.0.10' 'Hello from SERVER'; must pc1 "$PING 203.0.113.50" "$OK"
  must laptop 'curl -s -m 5 http://172.16.0.10' 'Hello from SERVER'; must laptop "$PING 172.16.0.10" "$LOST"
  must laptop "$PING 192.168.1.200" "$LOST"; must server "$PING 192.168.1.200" "$LOST"
  stage fwafter; }
lab11() { start 11; must pc1 'iperf3 -c 10.10.10.10 -R -t 10 | tail -4' 'receiver'
  stage queue
  must pc1 'iperf3 -c 10.10.10.10 -R -t 10 | tail -4' '(2[0-9][0-9]|1[89][0-9]) Kbits/sec +receiver'
  must pc2 'iperf3 -c 10.10.10.10 -R -t 10 | tail -4' '(4[0-9][0-9]|5[0-4][0-9]) Kbits/sec +receiver'
  stage qafter; }
lab12() { start 12; must pc1 'ping -c 1 -W 2 www.example.lab' 'not known|unknown|failure'
  stage dns; must pc1 'dhclient -r eth0; dhclient eth0; cat /etc/resolv.conf' 'nameserver 192.168.1.1'
  must pc1 "$PING www.example.lab" "$OK"; must pc1 'curl -s -m 5 http://www.example.lab' 'Hello from WEB'
  must pc1 "$PING router.home" "$OK"; must pc2 'dhclient -r eth0; dhclient eth0; dig +short www.example.lab' '203\.0\.113\.10'
  stage dnscache; }
lab13() { start 13; must pc1 'ip -6 addr show eth0' 'fe80::'
  stage ipv6; sleep 10
  must pc1 'ip -6 addr show eth0 scope global' '2001:db8:1::ff:fe00:110'
  must pc2 'ip -6 addr show eth0 scope global' '2001:db8:2::ff:fe00:210'
  must pc1 'ping -6 -c 3 2001:db8:100::10' "$OK"; must pc1 'traceroute -6 -n 2001:db8:100::10' '2001:db8:12::2'
  must pc1 'curl -s -m 5 http://[2001:db8:100::10]' 'Hello from SERVER'
  must pc1 'ping -6 -c 3 2001:db8:2::ff:fe00:210' "$OK"; }
lab14() { start 14; must pc1 "$PING 192.168.2.200" "$LOST"
  stage vpn; must pc1 "$PING 192.168.2.200" "$OK"; must pc1 'traceroute -n 192.168.2.200' '10\.99\.0\.2'; stage vpnafter; }
lab15() {
  PCIP=${PCIP:-$(powershell.exe -NoProfile -Command "(Get-NetIPConfiguration | Where-Object { \$_.IPv4DefaultGateway } | Select-Object -First 1).IPv4Address.IPAddress" | tr -d '\r')}
  start 15 -p13231:13231/udp
  boot hw-sim hw -p 8091-8092:8081-8082; echo "hw-sim up (stand-ins for HW1, HW2); PC address $PCIP"
  stage finkey; PCIP=$PCIP stage hw; stage finpeer fincheck
  C=hw-sim must client 'dhclient eth0; ip -4 -br addr show eth0' '192\.168\.10\.'
  C=hw-sim must client "$PING 172.16.0.10" "$OK"; C=hw-sim must client 'traceroute -n 172.16.0.10' '10\.255\.0\.2'
  C=hw-sim must client 'curl -s -m 5 http://172.16.0.10' 'Hello from SERVER'
  lab cable cut R1 R2; lab cable cut R1 R3; sleep 5; C=hw-sim must client "$PING 172.16.0.10" "$LOST"
  lab cable fix R1 R3; SECONDS=0; C=hw-sim converge client "$PING 172.16.0.10" "$OK"; echo "back in ${SECONDS}s"; C=hw-sim must client 'traceroute -n 172.16.0.10' '10\.0\.13\.2'
  lab cable fix R1 R2; docker rm -f hw-sim >/dev/null; }

for n in ${@:-2 3 4 5 6 7 8 9 10 11 12 13 14 15}; do lab$n; done
echo "ALL LABS PASSED"
