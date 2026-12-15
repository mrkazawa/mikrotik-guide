# Lab 5: NAT

Your home network uses private addresses like `192.168.1.0/24`, and the internet does not route them. **NAT masquerade** on your router fixes that: packets leaving to the internet get the router's own outside address as source, and replies are translated back.

Here **R1 is the home router** for PC1, and R2 and R3 play **the internet**.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=5 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 5 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 done, but **R2 and R3 have no route to `192.168.1.0/24`**, like the internet. R1 knows the way to everything.

## The problem

1. On PC1, ping PC2. It fails: PC2's replies go to `192.168.1.200`, and R3 does not know where that is.

    ```bash
    ping -c 3 192.168.3.200
    ```

2. On **R3**, click **IP → Routes**. There is no `192.168.1.0/24`, only R1's outside link `10.0.12.0/30`.

    [![R3 routes without 192.168.1.0/24](../img/nat-1-r3-routes.png){ .shot }](../img/nat-1-r3-routes.png)

## Masquerade on R1

All steps on **R1**.

1. Click **IP → Firewall**.

    [![IP menu with Firewall](../img/nat-2-menu.png){ .shot }](../img/nat-2-menu.png)

2. Click the **NAT** tab, then **New**.

    [![Firewall NAT tab, New](../img/nat-3-nat-tab.png){ .shot }](../img/nat-3-nat-tab.png)

3. **Chain**: **srcnat** (change the source address).
4. Click **+** next to **Out. Interface** and choose **ether3** (the outside port, towards R2).

    [![NAT rule: chain srcnat, out interface ether3](../img/nat-4-general.png){ .shot }](../img/nat-4-general.png)

5. Click the **Action** section to open it. **Action**: **masquerade**.
6. Click **OK**.

    [![NAT rule: action masquerade](../img/nat-5-action.png){ .shot }](../img/nat-5-action.png)

## Check

1. On PC1, ping PC2 again. It works now.

    ```bash
    ping -c 3 192.168.3.200
    ```

2. See what PC2 receives. On PC2, start a capture, then ping again from PC1, then press ++ctrl+c++ on PC2:

    ```bash
    tcpdump -n -i eth0 icmp
    ```

    ```text
    IP 10.0.12.1 > 192.168.3.200: ICMP echo request, id 298, seq 1, length 64
    IP 192.168.3.200 > 10.0.12.1: ICMP echo reply, id 298, seq 1, length 64
    ```

    The ping comes from `10.0.12.1`, R1's outside address, not from PC1. PC2 never sees `192.168.1.200`.

3. On PC1, open PC2's web page:

    ```bash
    curl http://192.168.3.200
    ```

    ```text
    Hello from PC2
    ```

4. On R1, the NAT rule counts the translated packets (**Packets**, **Bytes**).

    [![Masquerade rule with counters](../img/nat-6-counters.png){ .shot }](../img/nat-6-counters.png)

5. On PC2, ping PC1 (`192.168.1.200`). It fails: from outside, PC1's address is unreachable. NAT only lets in replies. To open a service to the outside, use [port forwarding](port-forwarding.md).

Next: [Lab 6: Port forwarding](port-forwarding.md).
