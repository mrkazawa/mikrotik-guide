# Lab 8: Port forwarding

The office's web server has a private address. With NAT masquerade (as in [Lab 7](nat.md)) it can reach the internet, but nobody on the internet can reach it. **Port forwarding** (destination NAT) publishes one service: connections to a port on the router's outside address are sent on to the server inside.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 980 280" role="img" aria-label="SERVER eth0 to OFFICE ether2: 192.168.1.0/24; OFFICE ether3 to ISP ether2: 100.64.0.0/30; ISP ether3 to LAPTOP eth0: 203.0.113.0/24">
<rect class="zone" x="20" y="20" width="440" height="240" rx="12"/>
<text class="zone-t" x="32" y="42" text-anchor="start">Office</text>
<rect class="zone" x="510" y="20" width="450" height="240" rx="12"/>
<text class="zone-t" x="522" y="42" text-anchor="start">Internet</text>
<line x1="100" y1="140" x2="350" y2="140"/>
<text class="port" x="165" y="132" text-anchor="middle">eth0</text>
<text class="port" x="277" y="132" text-anchor="middle">ether2</text>
<text class="net" x="225" y="180" text-anchor="middle">192.168.1.0/24</text>
<line x1="350" y1="140" x2="620" y2="140"/>
<text class="port" x="423" y="132" text-anchor="middle">ether3</text>
<text class="port" x="547" y="132" text-anchor="middle">ether2</text>
<text class="net" x="485" y="180" text-anchor="middle">100.64.0.0/30</text>
<line x1="620" y1="140" x2="860" y2="140"/>
<text class="port" x="693" y="132" text-anchor="middle">ether3</text>
<text class="port" x="795" y="132" text-anchor="middle">eth0</text>
<text class="net" x="740" y="180" text-anchor="middle">203.0.113.0/24</text>
<rect class="box" x="54" y="117" width="92" height="46" rx="6"/>
<text class="box-t" x="100" y="146" text-anchor="middle">SERVER</text>
<rect class="rt" x="304" y="117" width="92" height="46" rx="10"/>
<text class="rt-t" x="350" y="146" text-anchor="middle">OFFICE</text>
<rect class="rt" x="574" y="117" width="92" height="46" rx="10"/>
<text class="rt-t" x="620" y="146" text-anchor="middle">ISP</text>
<rect class="box" x="814" y="117" width="92" height="46" rx="6"/>
<text class="box-t" x="860" y="146" text-anchor="middle">LAPTOP</text>
<text class="port" x="100" y="185" text-anchor="middle">192.168.1.10</text>
<text class="port" x="860" y="185" text-anchor="middle">203.0.113.50</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | Address |
| --- | --- | --- |
| SERVER | eth0 | `192.168.1.10/24`, gateway `192.168.1.1` |
| OFFICE | ether2 | `192.168.1.1/24` |
| OFFICE | ether3 | `100.64.0.2/30` (the office's public address), default route to the ISP, masquerade |
| ISP | ether2 / ether3 | `100.64.0.1/30` / `203.0.113.1/24` |
| LAPTOP | eth0 | `203.0.113.50/24`, somewhere on the internet |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=8 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 8 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to OFFICE (<http://localhost:8081>).

On the laptop (`docker exec -it mikrotik-lab laptop`), try the office's public address on port 8080. It fails (`exit code 7`: connection refused):

```bash
curl -m 5 http://100.64.0.2:8080; echo "exit code $?"
```

We use port 8080 outside because port 80 on OFFICE is its own WebFig.

## Destination NAT

All steps on **OFFICE**.

1. Click **IP → Firewall → NAT**. The **masquerade** rule is already there. Click **New**.

    [![NAT tab with masquerade, New](../img/fwd-1-nat-tab.png){ .shot }](../img/fwd-1-nat-tab.png)

2. **Chain**: **dstnat** (change the destination address).
3. Click **+** next to **Dst. Address** and type `100.64.0.2`.
4. **Protocol**: **tcp** (click **+** first).
5. Click **+** next to **Dst. Port** and type `8080`.
6. Click **+** next to **In. Interface** and choose **ether3**: only connections that come from the internet.

    [![dstnat rule, General section](../img/fwd-2-general.png){ .shot }](../img/fwd-2-general.png)

7. Click **Action** to open that section. **Action**: **dst-nat**.
8. Click **+** next to **To Addresses** and type `192.168.1.10`. Click **+** next to **To Ports** and type `80`.
9. Click **OK**.

    [![dstnat rule, Action section](../img/fwd-3-action.png){ .shot }](../img/fwd-3-action.png)

## Check

1. On the laptop, open the office's public address again:

    ```bash
    curl http://100.64.0.2:8080
    ```

    ```text
    Hello from SERVER
    ```

2. Unlike masquerade, destination NAT keeps the source: the server sees the laptop's real address. On the server (`docker exec -it mikrotik-lab server`), run `tcpdump -n -i eth0 tcp port 80`, then repeat the `curl` on the laptop:

    ```text
    03:12:12.151131 IP 203.0.113.50.42564 > 192.168.1.10.80: Flags [S], seq 3185036918, win 64240, length 0
    03:12:12.151148 IP 192.168.1.10.80 > 203.0.113.50.42564: Flags [S.], seq 1853059669, ack 3185036919, win 65160, length 0
    ```

3. On OFFICE, the **dst-nat** rule counts the connections.

    [![dst-nat rule counters](../img/fwd-4-counters.png){ .shot }](../img/fwd-4-counters.png)

Next: [Lab 9: Failover](failover.md).
