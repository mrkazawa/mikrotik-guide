# Lab 5: BGP

The internet is made of thousands of networks run by different companies. Each one is an **autonomous system** (AS) with its own number. Between them they do not use RIP or OSPF but **BGP** (Border Gateway Protocol): each AS tells its neighbours which networks it can reach, and the list of ASes on the way, the **AS path**. A router prefers the shortest AS path.

In this lab you are the network engineer of a customer (R1, AS65001) and of its internet provider (R2, AS65002). R2 is connected to two other providers, R3 (AS65003) and R4 (AS65004). A web server sits in AS65004. R3 and R4 belong to other companies: they are already set up.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 1000 430" role="img" aria-label="PC1 eth0 to R1 ether2: 192.168.1.0/24; R1 ether3 to R2 ether2: 10.0.12.0/30; R2 ether3 to R3 ether2: 10.0.23.0/30; R2 ether4 to R4 ether2: 10.0.24.0/30; R3 ether3 to R4 ether3: 10.0.34.0/30; R4 ether4 to SERVER eth0: 203.0.113.0/24">
<rect class="zone" x="175" y="140" width="140" height="120" rx="12"/>
<text class="zone-t" x="187" y="162" text-anchor="start">AS65001</text>
<rect class="zone" x="370" y="140" width="140" height="120" rx="12"/>
<text class="zone-t" x="382" y="162" text-anchor="start">AS65002</text>
<rect class="zone" x="630" y="20" width="140" height="120" rx="12"/>
<text class="zone-t" x="642" y="42" text-anchor="start">AS65003</text>
<rect class="zone" x="630" y="260" width="340" height="150" rx="12"/>
<text class="zone-t" x="958" y="282" text-anchor="end">AS65004</text>
<line x1="55" y1="200" x2="245" y2="200"/>
<text class="port" x="120" y="192" text-anchor="middle">eth0</text>
<text class="port" x="172" y="192" text-anchor="middle">ether2</text>
<text class="net" x="150" y="240" text-anchor="middle">192.168.1.0/24</text>
<line x1="245" y1="200" x2="440" y2="200"/>
<text class="port" x="318" y="192" text-anchor="middle">ether3</text>
<text class="port" x="367" y="192" text-anchor="middle">ether2</text>
<text class="net" x="343" y="240" text-anchor="middle">10.0.12.0/30</text>
<line x1="440" y1="200" x2="700" y2="80"/>
<text class="port" x="507" y="160" text-anchor="middle">ether3</text>
<text class="port" x="622" y="107" text-anchor="middle">ether2</text>
<text class="net" x="585" y="177" text-anchor="middle">10.0.23.0/30</text>
<line x1="440" y1="200" x2="700" y2="320"/>
<text class="port" x="518" y="227" text-anchor="middle">ether4</text>
<text class="port" x="633" y="280" text-anchor="middle">ether2</text>
<text class="net" x="555" y="297" text-anchor="middle">10.0.24.0/30</text>
<line x1="700" y1="80" x2="700" y2="320"/>
<text class="port" x="687" y="120" text-anchor="middle">ether3</text>
<text class="port" x="687" y="290" text-anchor="middle">ether3</text>
<text class="net" x="714" y="206" text-anchor="start">10.0.34.0/30</text>
<line x1="700" y1="320" x2="890" y2="320"/>
<text class="port" x="773" y="312" text-anchor="middle">ether4</text>
<text class="port" x="825" y="312" text-anchor="middle">eth0</text>
<text class="net" x="795" y="360" text-anchor="middle">203.0.113.0/24</text>
<rect class="box" x="9" y="177" width="92" height="46" rx="6"/>
<text class="box-t" x="55" y="206" text-anchor="middle">PC1</text>
<rect class="rt" x="199" y="177" width="92" height="46" rx="10"/>
<text class="rt-t" x="245" y="206" text-anchor="middle">R1</text>
<rect class="rt" x="394" y="177" width="92" height="46" rx="10"/>
<text class="rt-t" x="440" y="206" text-anchor="middle">R2</text>
<rect class="rt" x="654" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="700" y="86" text-anchor="middle">R3</text>
<rect class="rt" x="654" y="297" width="92" height="46" rx="10"/>
<text class="rt-t" x="700" y="326" text-anchor="middle">R4</text>
<rect class="box" x="844" y="297" width="92" height="46" rx="6"/>
<text class="box-t" x="890" y="326" text-anchor="middle">SERVER</text>
</svg>
</div>
<!-- /topo -->

| Router | AS | Ports |
| --- | --- | --- |
| R1 | 65001 | ether2 `192.168.1.1/24` (PC1), ether3 `10.0.12.1/30` (to R2) |
| R2 | 65002 | ether2 `10.0.12.2/30` (to R1), ether3 `10.0.23.1/30` (to R3), ether4 `10.0.24.1/30` (to R4) |
| R3 | 65003 | ether2 `10.0.23.2/30` (to R2), ether3 `10.0.34.1/30` (to R4) |
| R4 | 65004 | ether2 `10.0.24.2/30` (to R2), ether3 `10.0.34.2/30` (to R3), ether4 `203.0.113.1/24` (SERVER) |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=5 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 5 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to R1 (<http://localhost:8081>) and R2 (<http://localhost:8082>).

The addresses are set and PC1 has `192.168.1.200`. R3 and R4 already run BGP and wait for R2. On PC1 (`docker exec -it mikrotik-lab pc1`), ping the server. It fails: R1 knows no way there.

```bash
ping -c 3 203.0.113.10
```

## 1. BGP instance

Each router needs one BGP **instance**: its AS number and a router ID.

| Router | AS | Router ID |
| --- | --- | --- |
| R1 | `65001` | `1.1.1.1` |
| R2 | `65002` | `2.2.2.2` |

Do this on **R1**, then on **R2**.

1. Click **Routing → BGP**. In the **Instances** tab, click **New**.

    [![BGP Instances tab, New](../img/bgp-1-instances.png){ .shot }](../img/bgp-1-instances.png)

2. **Name**: `bgp1`.
3. Click **+** next to **Router ID**. Type the router ID.
4. Click **+** next to **AS**, then the **+** of its first box. Type the AS number.
5. Click **OK**.

    [![New BGP instance form](../img/bgp-2-instance-form.png){ .shot }](../img/bgp-2-instance-form.png)

## 2. Connections

A **connection** is one BGP neighbour. BGP never finds neighbours by itself: you name each one.

| Router | Name | Remote Address | Remote AS |
| --- | --- | --- | --- |
| R1 | `to-R2` | `10.0.12.2` | `65002` |
| R2 | `to-R1` | `10.0.12.1` | `65001` |
| R2 | `to-R3` | `10.0.23.2` | `65003` |
| R2 | `to-R4` | `10.0.24.2` | `65004` |

For each row, on its router:

1. Click the **Connections** tab, then **New**.
2. **Name**: from the table. **Instance**: **bgp1**.
3. Click **+** next to **Remote Address** and type the address. Click **+** next to **Remote AS** and type the AS.

    [![New BGP connection, general fields](../img/bgp-3-connection-form.png){ .shot }](../img/bgp-3-connection-form.png)

4. Click **Extra** to open that section. Click **+** next to **Output Redistribute** and tick **connected**: the router announces its own networks to this neighbour.
5. Click **OK**.

    [![Output Redistribute connected](../img/bgp-4-redistribute.png){ .shot }](../img/bgp-4-redistribute.png)

R2 has three connections:

[![R2 connections](../img/bgp-5-connections.png){ .shot }](../img/bgp-5-connections.png)

## Check

1. On **R2**, click **Routing → BGP → Sessions**. Within a minute there is one session per neighbour.

    [![BGP sessions on R2](../img/bgp-6-sessions.png){ .shot }](../img/bgp-6-sessions.png)

2. On R2, click **IP → Routes**. The server's network `203.0.113.0/24` is there **twice**: R4 announced it directly, and R3 passed on what it heard from R4. Only one is active (flag **A**): through R4 (`10.0.24.2`).

    [![Two BGP routes to 203.0.113.0/24 on R2](../img/bgp-7-r2-routes.png){ .shot }](../img/bgp-7-r2-routes.png)

3. Click the active route, then click **BGP** (the section, below **Status**). **AS Path** is `65004`: one AS. The other route's path is `65003,65004`: two ASes, so it loses. Click **Close** on the right.

    [![AS path of the active route](../img/bgp-8-as-path.png){ .shot }](../img/bgp-8-as-path.png)

4. On **R1**, click **IP → Routes**. `203.0.113.0/24` is there with flag **DAb** (dynamic, active, BGP).

    [![R1 route learned by BGP](../img/bgp-9-r1-routes.png){ .shot }](../img/bgp-9-r1-routes.png)

5. On PC1, open the server's page and trace the path:

    ```bash
    curl http://203.0.113.10
    traceroute -n 203.0.113.10
    ```

    ```text
    Hello from SERVER
    traceroute to 203.0.113.10 (203.0.113.10), 30 hops max, 60 byte packets
     1  192.168.1.1  0.956 ms  1.016 ms  1.027 ms
     2  10.0.12.2  2.807 ms  3.026 ms  3.046 ms
     3  10.0.24.2  5.389 ms  5.870 ms  5.927 ms
     4  203.0.113.10  6.329 ms  6.344 ms  6.322 ms
    ```


## Pull a cable

1. Pull out the cable between R2 and R4:

    ```powershell
    docker exec mikrotik-lab cable cut R2 R4
    ```

2. Within about 20 seconds, on **R2**, **IP → Routes**: the route through R4 is gone, the one through R3 (`10.0.23.2`, AS path `65003,65004`) is active. Nobody had to announce anything new: R2 already knew the backup path.

    [![R2 uses the path through R3](../img/bgp-10-r2-routes-cut.png){ .shot }](../img/bgp-10-r2-routes-cut.png)

3. On PC1, `curl http://203.0.113.10` still works, and the trace goes through R3:

    ```text
     1  192.168.1.1  0.739 ms  0.714 ms  0.796 ms
     2  10.0.12.2  1.560 ms  1.571 ms  1.587 ms
     3  10.0.23.2  3.435 ms  3.606 ms  3.877 ms
     4  10.0.34.2  4.750 ms  4.937 ms  4.964 ms
     5  203.0.113.10  5.522 ms  5.535 ms  5.530 ms
    ```


4. Plug the cable back in:

    ```powershell
    docker exec mikrotik-lab cable fix R2 R4
    ```

Next: [Lab 6: Spanning tree](stp.md).
