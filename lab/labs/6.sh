# Lab 6: STP. Four switches in a diamond: a loop.
router 1 SW1 lan1 c12 c13
router 2 SW2 c12 c24
router 3 SW3 c13 c34
router 4 SW4 lan4 c24 c34
host pc1 lan1 192.168.100.10/24
host pc2 lan4 192.168.100.20/24
