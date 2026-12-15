# Lab 8: Bandwidth limit

A **Simple Queue** limits the speed of one host or network. ISPs and offices use it to share a link fairly. You limit PC1 to 256 kbit/s and measure the effect with **iperf3**, a speed-test tool.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=8 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 8 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 complete. PC2 runs an iperf3 server.

!!! note "Why the lab is slow"
    The free license of these virtual routers (CHR) caps each port at 1 Mbit/s. So 1 Mbit/s is the top speed here.

## Measure first

On PC1, measure the download speed from PC2 (`-R`: PC2 sends, PC1 receives, for 10 seconds):

```bash
iperf3 -c 192.168.3.200 -R -t 10
```

Read the **receiver** line at the end: about 1 Mbit/s.

```text
[  5]   0.00-10.00  sec  1.31 MBytes  1.10 Mbits/sec                  receiver
```

## Add the queue on R1

All steps on **R1**.

1. Click **Queues** in the left menu. In the **Simple Queues** tab, click **New**.

    [![Simple Queues tab, New](../img/q-1-simple.png){ .shot }](../img/q-1-simple.png)

2. **Name**: `pc1-limit`.
3. Click **+** next to **Target** and type `192.168.1.200` (PC1).
4. **Max Limit**: `256k` in both boxes. The left box is **Target Upload** (from PC1), the right one **Target Download** (to PC1).
5. Click **OK**.

    [![New simple queue: target PC1, max limit 256k](../img/q-2-form.png){ .shot }](../img/q-2-form.png)

## Check

1. On PC1, measure again:

    ```bash
    iperf3 -c 192.168.3.200 -R -t 10
    ```

    ```text
    [  5]   0.00-10.00  sec   342 KBytes   280 Kbits/sec                  receiver
    ```

    The speed drops to about 256 kbit/s.

2. On R1, the queue shows PC1's current rate while iperf3 runs.

    [![Simple queue pc1-limit in the list](../img/q-3-list.png){ .shot }](../img/q-3-list.png)

To remove the limit, tick the queue and click **Remove** (or **Disable**).

Next: [Lab 9: DNS](dns.md).
