# Fix problems

## WebFig does not open

- Check the lab is running: `docker ps` must list **mikrotik-lab**.
- Check the log ends with the **ready** line: `docker logs mikrotik-lab`.
- Routers boot slowly. Wait a minute and reload the page.

## PC gets no address

`dhclient` keeps sending `DHCPDISCOVER` with no `DHCPOFFER`. Check on the router that serves this PC (R1 for PC1, R3 for PC2):

- **IP → Addresses**: the PC-side port has its address (R1 `192.168.1.1/24` on ether2, R3 `192.168.3.1/24` on ether3).
- **IP → DHCP Server → DHCP**: the server exists, uses the right **Interface**, and is not red (invalid) or disabled.
- **Networks** tab: the network and **Gateway** match the table.
- The bridge is gone (**Bridge** tab is empty).

Stop `dhclient` with ++ctrl+c++ and run `dhclient -v eth0` again.

## Ping between PCs fails

Go hop by hop. Run `traceroute -n` from PC1 to PC2: the last router that answers is the one to check.

- **IP → Routes** on every router must list all four networks: `192.168.1.0/24`, `10.0.12.0/30`, `10.0.23.0/30`, `192.168.3.0/24`.
- A route in grey or without flag **A** is not active: its **Gateway** is wrong. It must be the neighbour's address on the shared link, not the router's own.
- Replies need a route back. If PC1 → PC2 fails only one way, check the routes towards `192.168.1.0/24`.

## Start over

This deletes all your router settings and gives you fresh routers at the start of the lab. Use your lab's number in `LAB=`.

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=1 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Then continue from [Log in to WebFig](setup.md#log-in-to-webfig).
