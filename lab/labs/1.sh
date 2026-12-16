# Lab 1: static routing. A line of three routers, straight out of the box.
#   PC1 - R1 - R2 - R3 - PC2
DHCP_AT_START=0                       # students run dhclient themselves
router 1 R1 lan1 c12 - -           # ether4, ether5: nothing plugged in
router 2 R2 c12 c23 - -
router 3 R3 c23 lan3 - -
host pc1 lan1
host pc2 lan3
seed() { for n in 1 2 3; do seed_defconf $n; done; }
