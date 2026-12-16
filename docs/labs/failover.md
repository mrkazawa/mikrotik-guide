# Lab 9: Failover

An office with one internet line is offline when that line fails. With two providers, the router can switch to the second one by itself. The tool is simple: two **default routes** with different **distances**. The router uses the one with the lowest distance; if it becomes unusable, the next one takes over.

The hard part is knowing when a route is unusable. A pulled cable is easy to see. A provider whose router has crashed, while the cable is still plugged in, is not: you will see that problem, then fix it with **check gateway**.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 1000 440" role="img" aria-label="PC1 to OFFICE; OFFICE ether3 to ISP1 ether2: 100.64.1.0/30; OFFICE ether4 to ISP2 ether2: 100.64.2.0/30; ISP1 to SWITCH; ISP2 to SWITCH; SWITCH  to SERVER eth0: 203.0.113.0/24">
<rect class="zone" x="20" y="20" width="340" height="400" rx="12"/>
<text class="zone-t" x="32" y="42" text-anchor="start">Office</text>
<rect class="zone" x="400" y="20" width="580" height="400" rx="12"/>
<text class="zone-t" x="412" y="42" text-anchor="start">Internet</text>
<line x1="80" y1="220" x2="260" y2="220"/>
<text class="port" x="145" y="212" text-anchor="middle">eth0</text>
<text class="port" x="187" y="212" text-anchor="middle">ether2</text>
<line x1="260" y1="220" x2="520" y2="90"/>
<text class="port" x="326" y="177" text-anchor="middle">ether3</text>
<text class="port" x="442" y="119" text-anchor="middle">ether2</text>
<text class="net" x="407" y="194" text-anchor="middle">100.64.1.0/30</text>
<line x1="260" y1="220" x2="520" y2="350"/>
<text class="port" x="338" y="249" text-anchor="middle">ether4</text>
<text class="port" x="454" y="307" text-anchor="middle">ether2</text>
<text class="net" x="373" y="324" text-anchor="middle">100.64.2.0/30</text>
<line x1="520" y1="90" x2="740" y2="220"/>
<text class="port" x="598" y="126" text-anchor="middle">ether3</text>
<line x1="520" y1="350" x2="740" y2="220"/>
<text class="port" x="584" y="302" text-anchor="middle">ether3</text>
<line x1="740" y1="220" x2="920" y2="220"/>
<text class="port" x="855" y="212" text-anchor="middle">eth0</text>
<text class="net" x="830" y="260" text-anchor="middle">203.0.113.0/24</text>
<rect class="box" x="34" y="197" width="92" height="46" rx="6"/>
<text class="box-t" x="80" y="226" text-anchor="middle">PC1</text>
<rect class="rt" x="214" y="197" width="92" height="46" rx="10"/>
<text class="rt-t" x="260" y="226" text-anchor="middle">OFFICE</text>
<rect class="rt" x="474" y="67" width="92" height="46" rx="10"/>
<text class="rt-t" x="520" y="96" text-anchor="middle">ISP1</text>
<rect class="rt" x="474" y="327" width="92" height="46" rx="10"/>
<text class="rt-t" x="520" y="356" text-anchor="middle">ISP2</text>
<rect class="hub" x="704" y="205" width="72" height="30" rx="5"/>
<text class="hub-t" x="740" y="225" text-anchor="middle">switch</text>
<rect class="box" x="874" y="197" width="92" height="46" rx="6"/>
<text class="box-t" x="920" y="226" text-anchor="middle">SERVER</text>
<text class="port" x="920" y="186" text-anchor="middle">203.0.113.10</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | Address |
| --- | --- | --- |
| PC1 | eth0 | from DHCP (`192.168.1.100`–`200`) |
| OFFICE | ether2 | `192.168.1.1/24` |
| OFFICE | ether3 | `100.64.1.2/30` (to ISP1), masquerade |
| OFFICE | ether4 | `100.64.2.2/30` (to ISP2), masquerade |
| ISP1 | ether2 / ether3 | `100.64.1.1/30` / `203.0.113.1/24` |
| ISP2 | ether2 / ether3 | `100.64.2.1/30` / `203.0.113.2/24` |
| SERVER | eth0 | `203.0.113.10/24` |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=9 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 9 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to OFFICE (<http://localhost:8081>).

The addresses, DHCP for PC1 and a masquerade rule for each provider (as in [Lab 7](nat.md)) are set. OFFICE has no default route yet, so on PC1 (`docker exec -it mikrotik-lab pc1`) a ping to the server fails:

```bash
ping -c 3 203.0.113.10
```

## 1. Two default routes

All steps on **OFFICE**.

| Comment | Dst. Address | Gateway | Distance |
| --- | --- | --- | --- |
| `ISP1` | `0.0.0.0/0` | `100.64.1.1` | `1` (default) |
| `ISP2 (backup)` | `0.0.0.0/0` | `100.64.2.1` | `2` |

1. Click **IP → Routes**, then **New**.

    [![Routes list, New](../img/fo-1-routes.png){ .shot }](../img/fo-1-routes.png)

2. **Comment**: `ISP1`. **Dst. Address**: `0.0.0.0/0`. **Gateway**: `100.64.1.1`. Click **OK**.

    [![Route to ISP1](../img/fo-2-route1-form.png){ .shot }](../img/fo-2-route1-form.png)

3. Click **New** again. **Comment**: `ISP2 (backup)`. **Dst. Address**: `0.0.0.0/0`. **Gateway**: `100.64.2.1`. **Distance**: `2` (click **+** first). Click **OK**.

    [![Backup route to ISP2, distance 2](../img/fo-3-route2-form.png){ .shot }](../img/fo-3-route2-form.png)

The ISP1 route is active (flag **A**); the ISP2 route waits.

[![Two default routes](../img/fo-4-two-routes.png){ .shot }](../img/fo-4-two-routes.png)

On PC1, ping and trace the server. The path goes through ISP1 (`100.64.1.1`):

```bash
ping -c 3 203.0.113.10
traceroute -n 203.0.113.10
```

```text
 1  192.168.1.1  1.184 ms  1.286 ms  1.270 ms
 2  100.64.1.1  4.044 ms  4.171 ms  4.167 ms
 3  203.0.113.10  4.634 ms  4.646 ms  4.640 ms
```

## 2. ISP1 crashes

1. In PowerShell, freeze ISP1. Its cables stay plugged in, like a provider whose router hangs:

    ```powershell
    docker exec mikrotik-lab power off ISP1
    ```

2. On PC1, ping the server. It fails, and keeps failing.

    ```bash
    ping -c 3 203.0.113.10
    ```

3. On OFFICE, **IP → Routes**: the ISP1 route is still active. OFFICE's ether3 still has a link, so OFFICE has no idea ISP1 is gone.

    [![ISP1 route still active while ISP1 is down](../img/fo-5-routes-isp1-off.png){ .shot }](../img/fo-5-routes-isp1-off.png)

4. Start ISP1 again. Pings work again.

    ```powershell
    docker exec mikrotik-lab power on ISP1
    ```

## 3. Check gateway

**Check Gateway: ping** makes OFFICE ping the gateway every 10 seconds. When it stops answering, the route is marked unusable and the backup takes over.

1. On OFFICE, **IP → Routes**, click the route with gateway `100.64.1.1`.
2. **Check Gateway**: **ping** (click **+** first). Click **OK**.

    [![Check Gateway ping on the ISP1 route](../img/fo-6-check-gateway.png){ .shot }](../img/fo-6-check-gateway.png)

## Check

1. Freeze ISP1 again:

    ```powershell
    docker exec mikrotik-lab power off ISP1
    ```

2. On OFFICE, watch **IP → Routes**. Within a minute the ISP1 route loses flag **A** and the ISP2 route becomes active.

    [![Backup route active](../img/fo-7-routes-failover.png){ .shot }](../img/fo-7-routes-failover.png)

3. On PC1, ping and trace the server: it works, through ISP2 (`100.64.2.1`).

    ```text
     1  192.168.1.1  0.888 ms  0.866 ms  0.981 ms
     2  100.64.2.1  3.279 ms  3.498 ms  3.532 ms
     3  203.0.113.10  4.019 ms  4.032 ms  4.028 ms
    ```

    Start each test with a new `ping`: a ping that ran through ISP1 keeps its old NAT entry, and its packets keep failing until it is stopped for 10 seconds.

4. Start ISP1 again. Within about 20 seconds OFFICE sees it answer and goes back to ISP1.

    ```powershell
    docker exec mikrotik-lab power on ISP1
    ```

Check gateway only tests the first router of each provider. If ISP1's router works but its own uplink fails, OFFICE still sends everything to ISP1. Real networks then check a host further away, with recursive routes or **Tools → Netwatch**.

Next: [Lab 10: Firewall](firewall.md).
