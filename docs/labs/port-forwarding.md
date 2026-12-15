# Lab 6: Port forwarding

Behind NAT, nobody outside can start a connection to PC1. **Port forwarding** (destination NAT) publishes one service: connections to a port on the router's outside address are sent on to a host inside.

Here PC1 runs a web server on port 80. You publish it as `http://10.0.12.1:8080` (R1's outside address, port 8080).

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=6 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 6 ready` in `docker logs -f mikrotik-lab`.

The routers start where [Lab 5](nat.md) ends: R1 masquerades PC1's network, and R2 and R3 do not know `192.168.1.0/24`.

## The problem

On PC2, open R1's outside address on port 8080. It fails (`exit code 7`: connection refused):

```bash
curl -m 5 http://10.0.12.1:8080; echo "exit code $?"
```

## Destination NAT on R1

All steps on **R1**.

1. Click **IP → Firewall**, the **NAT** tab, then **New**. The masquerade rule from Lab 5 is already listed.

    [![NAT tab with the masquerade rule, New](../img/fwd-1-nat-tab.png){ .shot }](../img/fwd-1-nat-tab.png)

2. **Chain**: **dstnat** (change the destination address).
3. Click **+** next to **Dst. Address** and type `10.0.12.1`.
4. Click **+** next to **Protocol** and choose **tcp**.
5. Click **+** next to **Dst. Port** and type `8080`.
6. Click **+** next to **In. Interface** and choose **ether3** (traffic arriving from outside).

    [![Destination NAT rule: match fields](../img/fwd-2-general.png){ .shot }](../img/fwd-2-general.png)

7. Click the **Action** section to open it. **Action**: **dst-nat**.
8. Click **+** next to **To Addresses** and type `192.168.1.200` (PC1).
9. Click **+** next to **To Ports** and type `80`.
10. Click **OK**.

    [![Destination NAT rule: action dst-nat to PC1 port 80](../img/fwd-3-action.png){ .shot }](../img/fwd-3-action.png)

## Check

On PC2, open the published address again:

```bash
curl http://10.0.12.1:8080
```

```text
Hello from PC1
```

PC2 talks to R1 on port 8080; R1 hands the connection to PC1 on port 80.

Next: [Lab 7: Firewall](firewall.md).
