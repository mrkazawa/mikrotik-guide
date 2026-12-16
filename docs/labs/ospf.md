# Lab 3: OSPF

**OSPF** (Open Shortest Path First) is the routing protocol most networks use inside one organisation. Every router learns the whole map of links and computes the best paths itself. Routers that share a link become **neighbours**; every router has a **router ID**; groups of routers form **areas** (area `0.0.0.0` is the **backbone**).

Four routers in a square give PC1 two equally good ways to PC2: over R2 and over R4. OSPF uses both at once, and when one breaks it moves everything to the other within seconds.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 960 420" role="img" aria-label="PC1 eth0 to R1 ether2: 192.168.1.0/24; R3 ether2 to PC2 eth0: 192.168.3.0/24; R1 ether3 to R2 ether2: 10.0.12.0/30; R2 ether3 to R3 ether3: 10.0.23.0/30; R4 ether3 to R3 ether4: 10.0.34.0/30; R1 ether4 to R4 ether2: 10.0.14.0/30">
<line x1="70" y1="80" x2="280" y2="80"/>
<text class="port" x="135" y="72" text-anchor="middle">eth0</text>
<text class="port" x="207" y="72" text-anchor="middle">ether2</text>
<text class="net" x="175" y="101" text-anchor="middle">192.168.1.0/24</text>
<line x1="680" y1="330" x2="890" y2="330"/>
<text class="port" x="753" y="322" text-anchor="middle">ether2</text>
<text class="port" x="825" y="322" text-anchor="middle">eth0</text>
<text class="net" x="785" y="351" text-anchor="middle">192.168.3.0/24</text>
<line x1="280" y1="80" x2="680" y2="80"/>
<text class="port" x="353" y="72" text-anchor="middle">ether3</text>
<text class="port" x="607" y="72" text-anchor="middle">ether2</text>
<text class="net" x="480" y="101" text-anchor="middle">10.0.12.0/30</text>
<line x1="680" y1="80" x2="680" y2="330"/>
<text class="port" x="667" y="120" text-anchor="middle">ether3</text>
<text class="port" x="667" y="300" text-anchor="middle">ether3</text>
<text class="net" x="735" y="210" text-anchor="middle">10.0.23.0/30</text>
<line x1="280" y1="330" x2="680" y2="330"/>
<text class="port" x="353" y="322" text-anchor="middle">ether3</text>
<text class="port" x="607" y="322" text-anchor="middle">ether4</text>
<text class="net" x="480" y="351" text-anchor="middle">10.0.34.0/30</text>
<line x1="280" y1="80" x2="280" y2="330"/>
<text class="port" x="267" y="120" text-anchor="middle">ether4</text>
<text class="port" x="267" y="300" text-anchor="middle">ether2</text>
<text class="net" x="335" y="210" text-anchor="middle">10.0.14.0/30</text>
<rect class="box" x="24" y="57" width="92" height="46" rx="6"/>
<text class="box-t" x="70" y="86" text-anchor="middle">PC1</text>
<rect class="rt" x="234" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="280" y="86" text-anchor="middle">R1</text>
<rect class="rt" x="634" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="680" y="86" text-anchor="middle">R2</text>
<rect class="rt" x="234" y="307" width="92" height="46" rx="10"/>
<text class="rt-t" x="280" y="336" text-anchor="middle">R4</text>
<rect class="rt" x="634" y="307" width="92" height="46" rx="10"/>
<text class="rt-t" x="680" y="336" text-anchor="middle">R3</text>
<rect class="box" x="844" y="307" width="92" height="46" rx="6"/>
<text class="box-t" x="890" y="336" text-anchor="middle">PC2</text>
</svg>
</div>
<!-- /topo -->

| Router | Router ID | Ports |
| --- | --- | --- |
| R1 | `1.1.1.1` | ether2 `192.168.1.1/24` (PC1), ether3 `10.0.12.1/30` (to R2), ether4 `10.0.14.1/30` (to R4) |
| R2 | `2.2.2.2` | ether2 `10.0.12.2/30` (to R1), ether3 `10.0.23.1/30` (to R3) |
| R3 | `3.3.3.3` | ether2 `192.168.3.1/24` (PC2), ether3 `10.0.23.2/30` (to R2), ether4 `10.0.34.1/30` (to R4) |
| R4 | `4.4.4.4` | ether2 `10.0.14.2/30` (to R1), ether3 `10.0.34.2/30` (to R3) |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=3 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 3 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to R1 to R4 (<http://localhost:8081> to <http://localhost:8084>).

The addresses are set, R1 and R3 run DHCP, PC1 has `192.168.1.200` and PC2 `192.168.3.200`. There are no routes.

## 1. Instance

Do sections 1–3 on **R1**, then **R2**, **R3** and **R4**.

1. Click **Routing → OSPF**. In the **Instances** tab, click **New**.

    [![OSPF Instances tab, New](../img/ospf-1-instances.png){ .shot }](../img/ospf-1-instances.png)

2. **Name**: `ospf1`.
3. Click **+** next to **Router ID**. Type the router ID from the table (R1: `1.1.1.1`).
4. Click **OK**.

    [![New OSPF instance form](../img/ospf-2-instance-form.png){ .shot }](../img/ospf-2-instance-form.png)

## 2. Area

1. Click the **Areas** tab, then **New**.
2. **Name**: `backbone`. **Instance**: **ospf1**. **Area ID**: `0.0.0.0`.
3. Click **OK**.

    [![New OSPF area form](../img/ospf-3-area-form.png){ .shot }](../img/ospf-3-area-form.png)

## 3. Interface template

The template lists the networks this router takes part in. Every port whose address is in one of them runs OSPF, and the network is announced.

| Router | Networks |
| --- | --- |
| R1 | `192.168.1.0/24`, `10.0.12.0/30`, `10.0.14.0/30` |
| R2 | `10.0.12.0/30`, `10.0.23.0/30` |
| R3 | `192.168.3.0/24`, `10.0.23.0/30`, `10.0.34.0/30` |
| R4 | `10.0.14.0/30`, `10.0.34.0/30` |

1. Click the **Interface Templates** tab, then **New**.
2. **Area**: **backbone**.
3. Click **+** next to **Networks** and type the first network. For each further network, click the **+** at the end of the last row and type it in the new row.
4. Click **OK**.

    [![New OSPF interface template on R1](../img/ospf-4-template-form.png){ .shot }](../img/ospf-4-template-form.png)

## Check

1. On **R1**, click **Routing → OSPF → Neighbors**. R2 (`10.0.12.2`) and R4 (`10.0.14.2`) appear, state **Full** once the routers have swapped their maps (up to 40 seconds).

    [![OSPF neighbors on R1](../img/ospf-5-neighbors.png){ .shot }](../img/ospf-5-neighbors.png)

2. On R1, click **IP → Routes**. `192.168.3.0/24` is listed **twice**, both with flag **DAo** (dynamic, active, OSPF) and distance `110`: once through `10.0.12.2` (R2), once through `10.0.14.2` (R4). Both paths cost the same, so R1 uses both (**ECMP**, equal-cost multipath).

    [![R1 route with two gateways](../img/ospf-6-routes.png){ .shot }](../img/ospf-6-routes.png)

3. On PC1 (`docker exec -it mikrotik-lab pc1`), ping and trace PC2. One connection always takes the same path; which one is decided per connection.

    ```bash
    ping -c 3 192.168.3.200
    traceroute -n 192.168.3.200
    ```

    ```text
    traceroute to 192.168.3.200 (192.168.3.200), 30 hops max, 60 byte packets
     1  192.168.1.1  2.308 ms  2.505 ms  2.552 ms
     2  10.0.14.2  4.318 ms  4.454 ms  4.671 ms
     3  10.0.34.1  6.506 ms  6.728 ms  6.739 ms
     4  192.168.3.200  7.382 ms  7.361 ms  7.285 ms
    ```

    This trace went through R4 (`10.0.14.2`). Yours may go through R2 (`10.0.12.2`, then `10.0.23.2`).


## Pull a cable

1. On PC1, ping PC2 without stopping, 5 times a second:

    ```bash
    ping -i 0.2 192.168.3.200
    ```

2. In PowerShell, pull out the cable between R1 and R2:

    ```powershell
    docker exec mikrotik-lab cable cut R1 R2
    ```

3. Stop the ping with ++ctrl+c++ after a few seconds. Few or no replies are lost:

    ```text
    --- 192.168.3.200 ping statistics ---
    100 packets transmitted, 99 received, +1 errors, 1% packet loss, time 19880ms
    ```

    One reply is missing while R1 notices the cut. If your ping happened to use the path through R4, none is.

    Compare RIP in [Lab 2](rip.md): it needed up to 30 seconds. OSPF routers react as soon as a link goes down and tell all others at once.

4. On R1, **IP → Routes**: `192.168.3.0/24` is listed once, through `10.0.14.2`.

    [![R1 route after the cut](../img/ospf-7-routes-cut.png){ .shot }](../img/ospf-7-routes-cut.png)

5. Plug the cable back in:

    ```powershell
    docker exec mikrotik-lab cable fix R1 R2
    ```

Next: [Lab 4: Dijkstra's algorithm](dijkstra.md).
