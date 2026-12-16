# Lab 11: Bandwidth limit

Two PCs share one router. A **Simple Queue** limits the speed of one host or network: offices and ISPs use it to share a link fairly. You give PC1 256 kbit/s and PC2 512 kbit/s, and measure both with **iperf3**, a speed-test tool.

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 900 330" role="img" aria-label="PC1 to SWITCH; PC2 to SWITCH; SWITCH  to R1 ether2: 192.168.1.0/24; R1 ether3 to SERVER eth0: 10.10.10.0/24">
<line x1="70" y1="90" x2="220" y2="170"/>
<line x1="70" y1="250" x2="220" y2="170"/>
<line x1="220" y1="170" x2="440" y2="170"/>
<text class="port" x="367" y="162" text-anchor="middle">ether2</text>
<text class="net" x="330" y="210" text-anchor="middle">192.168.1.0/24</text>
<line x1="440" y1="170" x2="760" y2="170"/>
<text class="port" x="513" y="162" text-anchor="middle">ether3</text>
<text class="port" x="695" y="162" text-anchor="middle">eth0</text>
<text class="net" x="600" y="210" text-anchor="middle">10.10.10.0/24</text>
<rect class="box" x="24" y="67" width="92" height="46" rx="6"/>
<text class="box-t" x="70" y="96" text-anchor="middle">PC1</text>
<rect class="box" x="24" y="227" width="92" height="46" rx="6"/>
<text class="box-t" x="70" y="256" text-anchor="middle">PC2</text>
<rect class="hub" x="184" y="155" width="72" height="30" rx="5"/>
<text class="hub-t" x="220" y="175" text-anchor="middle">switch</text>
<rect class="rt" x="394" y="147" width="92" height="46" rx="10"/>
<text class="rt-t" x="440" y="176" text-anchor="middle">R1</text>
<rect class="box" x="714" y="147" width="92" height="46" rx="6"/>
<text class="box-t" x="760" y="176" text-anchor="middle">SERVER</text>
<text class="port" x="70" y="135" text-anchor="middle">192.168.1.11</text>
<text class="port" x="70" y="295" text-anchor="middle">192.168.1.12</text>
<text class="port" x="760" y="215" text-anchor="middle">10.10.10.10</text>
</svg>
</div>
<!-- /topo -->

| Device | Port | Address |
| --- | --- | --- |
| PC1 | eth0 | `192.168.1.11/24` |
| PC2 | eth0 | `192.168.1.12/24` |
| R1 | ether2 | `192.168.1.1/24` |
| R1 | ether3 | `10.10.10.1/24` |
| SERVER | eth0 | `10.10.10.10/24`, runs the iperf3 server |

The PCs have fixed addresses here, so a queue always matches the same PC.

## Start

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=11 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 11 ready.` in `docker logs -f mikrotik-lab`, then [log in](../setup.md#log-in-to-webfig) to R1 (<http://localhost:8081>).

## Measure first

On PC1 (`docker exec -it mikrotik-lab pc1`), measure the download speed from the server for 10 seconds (`-R`: the server sends, the PC receives):

```bash
iperf3 -c 10.10.10.10 -R -t 10
```

The last line, **receiver**, is the speed:

```text
[  5]   0.00-10.00  sec  4.00 MBytes  3.35 Mbits/sec  228             sender
[  5]   0.00-10.00  sec  1.07 MBytes   895 Kbits/sec                  receiver
```

About 1 Mbit/s: the free licence of these virtual routers caps every port at 1 Mbit/s. That is plenty to see a limit.

## Simple queues

All steps on **R1**.

| Name | Target | Max Limit (upload / download) |
| --- | --- | --- |
| `pc1-limit` | `192.168.1.11` | `256k` / `256k` |
| `pc2-limit` | `192.168.1.12` | `512k` / `512k` |

1. Click **Queues**. In the **Simple Queues** tab, click **New**.

    [![Simple Queues tab, New](../img/q-1-simple.png){ .shot }](../img/q-1-simple.png)

2. **Name**: `pc1-limit`.
3. Click **+** next to **Target** and type `192.168.1.11`.
4. **Max Limit**: `256k` in both boxes (**Target Upload** and **Target Download**).
5. Click **OK**.

    [![New simple queue form](../img/q-2-form.png){ .shot }](../img/q-2-form.png)

6. Repeat for `pc2-limit` with the second row of the table.

## Check

1. On PC1, measure again:

    ```bash
    iperf3 -c 10.10.10.10 -R -t 10
    ```

    ```text
    [  5]   0.00-10.00  sec   363 KBytes   297 Kbits/sec                  receiver
    ```

2. On PC2 (`docker exec -it mikrotik-lab pc2`), the same:

    ```text
    [  5]   0.00-10.00  sec   653 KBytes   535 Kbits/sec                  receiver
    ```

    Each PC gets close to its own limit; the average can be a little above it, because short bursts pass before the queue starts holding packets back.

3. On R1, the queue list shows each queue's **Max Limit** and, while a test runs, its current **Rate**.

    [![Queue list](../img/q-3-list.png){ .shot }](../img/q-3-list.png)

!!! note
    Measure downloads (`-R`). An upload test under a low limit can stop with `control socket has closed unexpectedly`: iperf3's control connection shares the slow link and times out.

Next: [Lab 12: DNS](dns.md).
