# Lab 2: RIP

With static routes you type every route by hand. **RIP** (Routing Information Protocol) lets routers tell each other which networks they know. RIP counts **hops** (routers on the way) and picks the path with the fewest. In a triangle every router has two ways to reach the others, so you will also see RIP find the second way when a cable is pulled.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 960 430" role="img" aria-label="PC1 eth0 to R1 ether2: 192.168.1.0/24; R2 ether2 to PC2 eth0: 192.168.2.0/24; R3 ether2 to PC3 eth0: 192.168.3.0/24; R1 ether3 to R2 ether3: 10.0.12.0/30; R1 ether4 to R3 ether3: 10.0.13.0/30; R2 ether4 to R3 ether4: 10.0.23.0/30">
<line x1="50" y1="80" x2="290" y2="80"/>
<text class="port" x="115" y="72" text-anchor="middle">eth0</text>
<text class="port" x="217" y="72" text-anchor="middle">ether2</text>
<text class="net" x="170" y="101" text-anchor="middle">192.168.1.0/24</text>
<line x1="670" y1="80" x2="910" y2="80"/>
<text class="port" x="743" y="72" text-anchor="middle">ether2</text>
<text class="port" x="845" y="72" text-anchor="middle">eth0</text>
<text class="net" x="790" y="101" text-anchor="middle">192.168.2.0/24</text>
<line x1="480" y1="290" x2="480" y2="395"/>
<text class="port" x="467" y="330" text-anchor="middle">ether2</text>
<text class="port" x="467" y="365" text-anchor="middle">eth0</text>
<text class="net" x="494" y="349" text-anchor="start">192.168.3.0/24</text>
<line x1="290" y1="80" x2="670" y2="80"/>
<text class="port" x="363" y="72" text-anchor="middle">ether3</text>
<text class="port" x="597" y="72" text-anchor="middle">ether3</text>
<text class="net" x="480" y="101" text-anchor="middle">10.0.12.0/30</text>
<line x1="290" y1="80" x2="480" y2="290"/>
<text class="port" x="340" y="121" text-anchor="middle">ether4</text>
<text class="port" x="450" y="242" text-anchor="middle">ether3</text>
<text class="net" x="349" y="222" text-anchor="middle">10.0.13.0/30</text>
<line x1="670" y1="80" x2="480" y2="290"/>
<text class="port" x="620" y="121" text-anchor="middle">ether4</text>
<text class="port" x="510" y="242" text-anchor="middle">ether4</text>
<text class="net" x="611" y="222" text-anchor="middle">10.0.23.0/30</text>
<rect class="box" x="4" y="57" width="92" height="46" rx="6"/>
<text class="box-t" x="50" y="86" text-anchor="middle">PC1</text>
<rect class="rt" x="244" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="290" y="86" text-anchor="middle">R1</text>
<rect class="rt" x="624" y="57" width="92" height="46" rx="10"/>
<text class="rt-t" x="670" y="86" text-anchor="middle">R2</text>
<rect class="box" x="864" y="57" width="92" height="46" rx="6"/>
<text class="box-t" x="910" y="86" text-anchor="middle">PC2</text>
<rect class="rt" x="434" y="267" width="92" height="46" rx="10"/>
<text class="rt-t" x="480" y="296" text-anchor="middle">R3</text>
<rect class="box" x="434" y="372" width="92" height="46" rx="6"/>
<text class="box-t" x="480" y="401" text-anchor="middle">PC3</text>
</svg>
</div>
<!-- /topo -->

| Router | ether2 (LAN) | ether3 | ether4 |
| --- | --- | --- | --- |
| R1 | `192.168.1.1/24` (PC1) | `10.0.12.1/30` (to R2) | `10.0.13.1/30` (to R3) |
| R2 | `192.168.2.1/24` (PC2) | `10.0.12.2/30` (to R1) | `10.0.23.1/30` (to R3) |
| R3 | `192.168.3.1/24` (PC3) | `10.0.13.2/30` (to R1) | `10.0.23.2/30` (to R2) |

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=2 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 2 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to R1 (<http://localhost:8081>), R2 (<http://localhost:8082>) and R3 (<http://localhost:8083>).

The addresses in the table are set, each router runs a DHCP server on ether2, and PC1, PC2 and PC3 have their addresses (`192.168.1.200`, `192.168.2.200`, `192.168.3.200`). There are no routes. On PC1 (`docker exec -it mikrotik-lab pc1`), ping PC3. It fails: R1 does not know `192.168.3.0/24`.

```bash
ping -c 3 192.168.3.200
```

## 1. RIP instance

Do sections 1 and 2 on **R1**, then **R2**, then **R3**. The steps are the same on every router.

1. Click **Routing → RIP**.

    [![Routing menu with RIP](../img/rip-1-menu.png){ .shot }](../img/rip-1-menu.png)

2. In the **Instance** tab, click **New**.

    [![RIP Instance tab, New](../img/rip-2-instances.png){ .shot }](../img/rip-2-instances.png)

3. **Name**: `rip1`.
4. Click **+** next to **Redistribute** and tick **connected**. The router then announces the networks on its own ports.
5. Click **OK**.

    [![New RIP instance form](../img/rip-3-instance-form.png){ .shot }](../img/rip-3-instance-form.png)

## 2. Interface template

The template says which ports talk RIP: the ones that face another router, `ether3` and `ether4`.

1. Click the **Interface Templates** tab, then **New**.
2. **Instance**: **rip1**.
3. Click **+** next to **Interfaces** and choose **ether3**. Click the **+** at the end of that row and choose **ether4** in the new row.
4. Click **OK**.

    [![New RIP interface template](../img/rip-4-template-form.png){ .shot }](../img/rip-4-template-form.png)

    [![RIP interface templates list](../img/rip-5-templates.png){ .shot }](../img/rip-5-templates.png)

## Check

1. On **R1**, click **Routing → RIP → Neighbors**. Within 30 seconds R2 (`10.0.12.2`) and R3 (`10.0.13.2`) appear.

    [![RIP neighbors on R1](../img/rip-6-neighbors.png){ .shot }](../img/rip-6-neighbors.png)

2. On **R1**, click **IP → Routes**. `192.168.2.0/24` and `192.168.3.0/24` are there with flag **DAr** (dynamic, active, RIP) and distance `120`. Nobody typed them. Each one goes straight to the router that owns it: 1 hop.

    [![R1 routes learned by RIP](../img/rip-7-routes.png){ .shot }](../img/rip-7-routes.png)

    `10.0.23.0/30` is listed twice: R2 and R3 are both 1 hop away from it, so R1 uses both. Ignore the **Dr** routes to `172.31.0.0/24`: that is the routers' management network.

3. On PC1, ping PC2 and PC3, and trace PC3:

    ```bash
    ping -c 3 192.168.2.200
    ping -c 3 192.168.3.200
    traceroute -n 192.168.3.200
    ```

    ```text
     1  192.168.1.1  0.719 ms  0.877 ms  0.973 ms
     2  10.0.13.2  2.519 ms  2.734 ms  2.749 ms
     3  192.168.3.200  3.195 ms  3.206 ms  3.201 ms
    ```

    The packets go R1 → R3 directly.

## Pull a cable

1. In PowerShell, pull out the cable between R1 and R3:

    ```powershell
    docker exec mikrotik-lab cable cut R1 R3
    ```

2. On **R1**, watch **IP → Routes**. Within about 30 seconds (RIP sends its routes every 30 seconds) `192.168.3.0/24` comes back with gateway `10.0.12.2`: R2 now tells R1 it can reach R3's network in 2 hops.

    [![R1 route to 192.168.3.0/24 through R2](../img/rip-8-routes-cut.png){ .shot }](../img/rip-8-routes-cut.png)

3. On PC1, trace PC3 again. The path now has one more router:

    ```text
     1  192.168.1.1  0.729 ms  0.710 ms  0.706 ms
     2  10.0.12.2  2.305 ms  2.450 ms  2.467 ms
     3  10.0.23.2  3.212 ms  3.225 ms  3.222 ms
     4  192.168.3.200  3.831 ms  3.841 ms  3.836 ms
    ```

4. Plug the cable back in. Within 30 seconds R1 goes back to the 1-hop path.

    ```powershell
    docker exec mikrotik-lab cable fix R1 R3
    ```

Next: [Lab 3: OSPF](ospf.md).
