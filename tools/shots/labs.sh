#!/bin/bash
# Replays Labs 2-11, each on a fresh lab container (LAB=n), and checks every
# result from the PCs. Stops at the first step that fails.
#   ./labs.sh            all labs        ./labs.sh 5 6     only Labs 5 and 6
set -e
cd "$(dirname "$0")"
docker build -q -t mikrotik-lab ../../lab >/dev/null
start() {
  docker rm -f mikrotik-lab >/dev/null 2>&1 || true
  docker run -d --name mikrotik-lab --privileged -e LAB=$1 -p 8081-8083:8081-8083 mikrotik-lab >/dev/null
  until docker logs mikrotik-lab 2>&1 | grep -q "ready. Open"; do
    [ "$(docker inspect -f {{.State.Running}} mikrotik-lab)" = true ] || { docker logs mikrotik-lab; exit 1; }; sleep 5
  done
  echo "===== Lab $1 ($(docker logs mikrotik-lab 2>&1 | grep '^PC1'))"
}
pc() { docker exec mikrotik-lab $1 "$2" 2>&1 | grep -vE 'job control|ioctl' || true; }
must() { # pc command regex
  local out; out=$(pc $1 "$2")
  echo "$1\$ $2"; echo "$out"
  echo "$out" | grep -qE "$3" || { echo "FAILED: expected /$3/"; exit 1; }
}
stage() { for s in "$@"; do ./run.sh labs.mjs $s > /tmp/stage.log 2>&1 || { cat /tmp/stage.log; echo "FAILED stage $s"; exit 1; }; grep -E '^(shot|  \+)' /tmp/stage.log || true; done; }
PING='ping -c 3 -W 2'

lab2() { start 2; must pc1 "$PING 192.168.3.200" '100% packet loss'
  stage rip ripcheck; must pc1 "$PING 192.168.3.200" ' 0% packet loss'; must pc1 'traceroute -n 192.168.3.200' '10\.0\.23\.2'; }
lab3() { start 3; stage ospf ospfcheck; must pc1 "$PING 192.168.3.200" ' 0% packet loss'; }
lab4() { start 4; stage bgp bgpcheck; must pc1 "$PING 192.168.3.200" ' 0% packet loss'; }
lab5() { start 5; must pc1 "$PING 192.168.3.200" '100% packet loss'
  stage natbefore nat; must pc1 "$PING 192.168.3.200" ' 0% packet loss'
  echo "PC2\$ tcpdump -n -i eth0 icmp   (while PC1 pings)"
  docker exec mikrotik-lab bash -c "pc2 'timeout 8 tcpdump -n -l -i eth0 -c 4 icmp' 2>/dev/null & sleep 2; pc1 'ping -c 2 192.168.3.200 >/dev/null'; wait" 2>&1 | tee /tmp/td.log | grep -E 'IP '
  grep -q 'IP 10.0.12.1 > 192.168.3.200' /tmp/td.log || { echo 'FAILED: source not translated'; exit 1; }
  must pc1 'curl -s -m 5 http://192.168.3.200' 'Hello from PC2'
  must pc2 "$PING 192.168.1.200" '100% packet loss'; stage natafter; }
lab6() { start 6; must pc2 'curl -s -m 5 http://10.0.12.1:8080; echo "exit code $?"' 'exit code (7|28)'
  stage portfwd; must pc2 'curl -s -m 5 http://10.0.12.1:8080' 'Hello from PC1'; }
lab7() { start 7; must pc2 "$PING 192.168.1.200" ' 0% packet loss'
  stage firewall; must pc1 "$PING 192.168.3.200" ' 0% packet loss'; must pc2 "$PING 192.168.1.200" '100% packet loss'
  must pc2 'curl -s -m 5 http://192.168.1.200' 'Hello from PC1'; stage fwafter; }
lab8() { start 8; must pc1 'iperf3 -c 192.168.3.200 -R -t 10 | tail -4' 'receiver'
  stage queue; must pc1 'iperf3 -c 192.168.3.200 -R -t 10 | tail -4' '(2[0-9][0-9]|1[0-9][0-9]) Kbits/sec +receiver'; stage qafter; }
lab9() { start 9; must pc1 'ping -c 1 -W 2 pc2.lab' 'not known|unknown|failure'
  stage dns; must pc1 'dhclient -r eth0; dhclient eth0; cat /etc/resolv.conf' 'nameserver 192.168.1.1'
  must pc1 "$PING pc2.lab" ' 0% packet loss'; must pc1 'curl -s -m 5 http://pc2.lab' 'Hello from PC2'; }
lab10() { start 10; must pc1 'ip -6 addr show eth0' 'fe80::'
  stage ipv6; sleep 10; must pc1 'ip -6 addr show eth0 scope global' '2001:db8:1::ff:fe00:110'
  must pc2 'ip -6 addr show eth0 scope global' '2001:db8:3::ff:fe00:310'
  must pc1 "ping -6 -c 3 2001:db8:3::ff:fe00:310" ' 0% packet loss'
  must pc1 'traceroute -6 -n 2001:db8:3::ff:fe00:310' '2001:db8:23::2'; }
lab11() { start 11; must pc1 "$PING 192.168.3.200" '100% packet loss'
  stage vpn; must pc1 "$PING 192.168.3.200" ' 0% packet loss'; must pc1 'traceroute -n 192.168.3.200' '10\.99\.0\.2'; stage vpnafter; }

for n in ${@:-2 3 4 5 6 7 8 9 10 11}; do lab$n; done
echo "ALL LABS PASSED"
