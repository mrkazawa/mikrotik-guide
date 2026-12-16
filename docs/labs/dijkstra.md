# Lab 4: Dijkstra's algorithm

OSPF does not count hops. Every link has a **cost**, and each router runs **Dijkstra's algorithm** (shortest path first) on the map of the whole network to find the path with the lowest total cost. In this lab you run the algorithm by hand, then check that the routers agree, then change a cost and predict the new path.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 1000 460" role="img" aria-label="PC1 to R1; R5 to PC2; R1-R2 cost 10; R1-R3 cost 30; R2-R3 cost 10; R2-R4 cost 40; R3-R4 cost 10; R3-R5 cost 50; R4-R5 cost 10">
<line x1="60" y1="225" x2="220" y2="225"/>
<line x1="860" y1="225" x2="860" y2="400"/>
<line x1="220" y1="225" x2="440" y2="80"/>
<text class="cost" x="329" y="158" text-anchor="middle">10</text>
<line x1="220" y1="225" x2="440" y2="370"/>
<text class="cost" x="331" y="303" text-anchor="middle">30</text>
<line x1="440" y1="80" x2="440" y2="370"/>
<text class="cost" x="438" y="232" text-anchor="middle">10</text>
<line x1="440" y1="80" x2="700" y2="80"/>
<text class="cost" x="570" y="85" text-anchor="middle">40</text>
<line x1="440" y1="370" x2="700" y2="80"/>
<text class="cost" x="569" y="231" text-anchor="middle">10</text>
<line x1="440" y1="370" x2="860" y2="225"/>
<text class="cost" x="649" y="303" text-anchor="middle">50</text>
<line x1="700" y1="80" x2="860" y2="225"/>
<text class="cost" x="781" y="158" text-anchor="middle">10</text>
<rect class="box" x="14" y="202" width="92" height="46" rx="6"/>
<text class="box-t" x="60" y="231" text-anchor="middle">PC1</text>
<rect class="rt" x="174" y="202" width="92" height="46" rx="10"/>
<text class="rt-t" x="220" y="231" text-anchor="middle">R1</text>
<rect class="rt" x="394" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="440" y="86" text-anchor="middle">R2</text>
<rect class="rt" x="394" y="347" width="92" height="46" rx="10"/>
<text class="rt-t" x="440" y="376" text-anchor="middle">R3</text>
<rect class="rt" x="654" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="700" y="86" text-anchor="middle">R4</text>
<rect class="rt" x="814" y="202" width="92" height="46" rx="10"/>
<text class="rt-t" x="860" y="231" text-anchor="middle">R5</text>
<rect class="box" x="814" y="377" width="92" height="46" rx="6"/>
<text class="box-t" x="860" y="406" text-anchor="middle">PC2</text>
</svg>
</div>
<!-- /topo -->

The numbers on the links are their OSPF costs. Each link `Rx`–`Ry` is the network `10.0.xy.0/30`: the lower router has `.1`, the higher `.2` (R2–R4 is `10.0.24.0/30`, R2 has `10.0.24.1`, R4 has `10.0.24.2`).

| Router | Ports |
| --- | --- |
| R1 | ether2 PC1 (`192.168.1.1/24`), ether3 to R2, ether4 to R3 |
| R2 | ether2 to R1, ether3 to R3, ether4 to R4 |
| R3 | ether2 to R1, ether3 to R2, ether4 to R4, ether5 to R5 |
| R4 | ether2 to R2, ether3 to R3, ether4 to R5 |
| R5 | ether2 PC2 (`192.168.5.1/24`), ether3 to R3, ether4 to R4 |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=4 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 4 ready.` in `docker logs -f mikrotik-lab`. The five routers are on <http://localhost:8081> (R1) to <http://localhost:8085> (R5).

Everything is set up: addresses, DHCP for PC1 (`192.168.1.200`) and PC2 (`192.168.5.200`), and OSPF on every router (as you built it in [Lab 3](ospf.md)) with the costs of the picture. Give OSPF a minute after `Lab 4 ready.` to find all neighbours before you check the paths.

## 1. Run Dijkstra by hand

Find the cheapest path from R1 to R5. Dijkstra's algorithm keeps a table: for each router, the lowest total cost found so far and the router before it on that path.

1. Start at R1 with cost 0. Every other router: unknown (∞).
2. Take the **unvisited router with the lowest cost**. Mark it visited.
3. For each neighbour of that router: total = its cost + the link cost. If that is lower than what the table has, write it down, with this router as "via".
4. Repeat from step 2 until R5 is visited.

| Step | Visit | R2 | R3 | R4 | R5 |
| --- | --- | --- | --- | --- | --- |
| 1 | R1 (0) | **10** via R1 | 30 via R1 | ∞ | ∞ |
| 2 | R2 (10) | | **20** via R2 (10+10 < 30) | 50 via R2 | ∞ |
| 3 | R3 (20) | | | **30** via R3 (20+10 < 50) | 70 via R3 |
| 4 | R4 (30) | | | | **40** via R4 (30+10 < 70) |
| 5 | R5 (40) | | | | |

Read the path backwards from R5: R5 via R4, R4 via R3, R3 via R2, R2 via R1.

**Cheapest path: R1 → R2 → R3 → R4 → R5, total cost 40.** It has four links. The path with the fewest links, R1 → R3 → R5, costs 30 + 50 = 80. RIP would take that one; OSPF does not.

## 2. Check on the routers

1. On **R1**, click **Routing → OSPF → Interface Templates**. Each link has a template with its **Cost**: ether3 (to R2) `10`, ether4 (to R3) `30`.

    [![R1 OSPF interface templates with costs](../img/dj-1-templates.png){ .shot }](../img/dj-1-templates.png)

2. Click **IP → Routes**. The route to PC2's network `192.168.5.0/24` goes to `10.0.12.2`: R2, the first step of your path.

    [![R1 route to 192.168.5.0/24](../img/dj-2-routes.png){ .shot }](../img/dj-2-routes.png)

3. Click the route to open it, then click **OSPF** (the section, below **Status**). **OSPF Metric** is `41`: your 40, plus 1 for R5's own port to PC2's network. Click **Close** on the right.

    [![Route details with OSPF metric 41](../img/dj-3-route-metric.png){ .shot }](../img/dj-3-route-metric.png)

4. On PC1 (`docker exec -it mikrotik-lab pc1`), trace PC2. Every hop is a router of your path:

    ```bash
    traceroute -n 192.168.5.200
    ```

    ```text
     1  192.168.1.1  1.863 ms  2.029 ms  2.024 ms
     2  10.0.12.2  3.852 ms  4.085 ms  4.096 ms
     3  10.0.23.2  6.388 ms  6.555 ms  6.548 ms
     4  10.0.34.2  9.125 ms  9.399 ms  9.408 ms
     5  10.0.45.2  11.452 ms  11.705 ms  11.702 ms
     6  192.168.5.200  12.395 ms  10.868 ms  10.628 ms
    ```

## 3. Change a cost, predict the path

Make the R3–R4 link expensive: cost `100`. A link's cost is set on each end, so change it on R3 and on R4.

**First predict**: run the algorithm again with R3–R4 = 100. Which path wins, and what does it cost?

??? success "Answer"
    R2 = 10, R3 = 20 (via R2), R4 = min(10 + 40, 20 + 100) = **50 via R2**, R5 = min(50 + 10, 20 + 50) = **60 via R4**.
    Path R1 → R2 → R4 → R5, cost 60. (R1 → R2 → R3 → R5 costs 70.)

1. On **R3**, click **Routing → OSPF → Interface Templates**. Click the template for **ether4** (to R4).

    [![R3 interface templates](../img/dj-4-r3-templates.png){ .shot }](../img/dj-4-r3-templates.png)

2. **Cost**: `100`. Click **OK**.

    [![Cost set to 100](../img/dj-5-cost-form.png){ .shot }](../img/dj-5-cost-form.png)

3. On **R4**, do the same for the template of **ether3** (to R3): **Cost** `100`.
4. Wait about 10 seconds for OSPF to recalculate, then trace PC2 again on PC1:

    ```text
     1  192.168.1.1  0.704 ms  0.828 ms  0.881 ms
     2  10.0.12.2  1.750 ms  1.891 ms  1.883 ms
     3  10.0.24.2  2.733 ms  2.747 ms  2.761 ms
     4  10.0.45.2  3.554 ms  3.536 ms  3.530 ms
     5  192.168.5.200  4.164 ms  4.177 ms  4.155 ms
    ```

    R1 → R2 → R4 → R5, as predicted. Open the route on R1 again: **OSPF Metric** is now `61`.

## 4. Try it: pull a cable

Keep R3–R4 at 100 and pull out the R2–R4 cable. Predict the path first.

```powershell
docker exec mikrotik-lab cable cut R2 R4
```

??? success "Answer"
    Without R2–R4, R4 can only be reached for 20 + 100 = 120 (via R3) or through R5. R5 = min(20 + 50, …) = **70 via R3**. Path R1 → R2 → R3 → R5: the trace shows `10.0.12.2`, `10.0.23.2`, `10.0.35.2`.

Plug it back in when done:

```powershell
docker exec mikrotik-lab cable fix R2 R4
```

Next: [Lab 5: BGP](bgp.md).
