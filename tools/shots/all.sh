#!/bin/bash
# Full replay of the guide on a fresh lab. Stops at the first step that fails.
set -e
cd "$(dirname "$0")"
docker build -q -t mikrotik-lab ../../lab
docker rm -f mikrotik-lab >/dev/null 2>&1 || true
docker run -d --name mikrotik-lab --privileged -e LAB=1 -p 8081-8085:8081-8085 mikrotik-lab >/dev/null
until docker logs mikrotik-lab 2>&1 | grep -q "^Lab .* ready\.$"; do
  [ "$(docker inspect -f {{.State.Running}} mikrotik-lab)" = true ] || { docker logs mikrotik-lab; exit 1; }; sleep 5
done
for s in start bridge ip ipcheck dhcp; do ./run.sh guide.mjs $s; done
for pc in pc1 pc2; do
  echo 'dhclient -v eth0; ip -4 addr show eth0; ip route; exit' | docker exec -i mikrotik-lab $pc 2>&1 | grep -E 'DHCP|bound|inet|default'
done
for s in leases routes; do ./run.sh guide.mjs $s; done
echo '== PC1 -> PC2'
echo 'ping -c 3 192.168.3.200 && traceroute -n 192.168.3.200; exit' | docker exec -i mikrotik-lab pc1
echo '== PC2 -> PC1'
echo 'ping -c 3 192.168.1.200; exit' | docker exec -i mikrotik-lab pc2
echo ALL STEPS PASSED
