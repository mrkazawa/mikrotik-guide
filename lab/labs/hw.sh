# Not a lab: two routers that stand in for the physical routers of Lab 15
# (used by tools/shots to test Lab 15 without hardware). Run it as a second
# container with -p 8091-8092:8081-8082.
#   CLIENT - ether3 HW1 ether2 - ether2 HW2 ether1 - (the PC's network)
DHCP_AT_START=0
router 1 HW1 hw client
router --wan 2 HW2 hw
host client client
# ether1 of HW2 plays the lab network: it gets a default route there.
seed() { api 2 PATCH /ip/dhcp-client/client1 '{"add-default-route":"yes","comment":"plays the lab network"}'; }
