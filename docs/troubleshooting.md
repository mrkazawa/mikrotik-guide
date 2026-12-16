# Fix problems

## WebFig does not open

- Check the lab is running: `docker ps` must list **mikrotik-lab**.
- Check the log ends with the **ready** line: `docker logs mikrotik-lab`.
- Routers boot slowly. Wait a minute and reload the page.
- Check the address: the log lists each router of this lab with its WebFig address.

## A host gets no address

`dhclient` keeps sending `DHCPDISCOVER` with no `DHCPOFFER`. Check on the router that serves this host:

- **IP → Addresses**: the port towards the host has its address.
- **IP → DHCP Server → DHCP**: the server exists, uses the right **Interface**, and is not red (invalid) or disabled.
- **Networks** tab: the network and **Gateway** match the lab's table.
- In Lab 1: the bridge is gone (**Bridge** tab is empty).

Stop `dhclient` with ++ctrl+c++ and run `dhclient -v eth0` again.

## Ping fails

Go hop by hop. Run `traceroute -n` to the target: the last router that answers is the one to check.

- **IP → Routes**: the target network must be there with flag **A** (active). A route in grey is not active: its **Gateway** is wrong. It must be the neighbour's address on the shared link, not the router's own.
- Replies need a route back. If a ping fails only one way, check the routes towards the sender's network.
- Did you pull a cable or switch a router off earlier? `docker exec mikrotik-lab cable list` shows the cables; plug back with `cable fix`, start with `power on`.

## Start over

This deletes all your router settings and gives you fresh routers at the start of the lab. Use your lab's number in `LAB=`.

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=1 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Then continue from [Log in to WebFig](setup.md#log-in-to-webfig).
