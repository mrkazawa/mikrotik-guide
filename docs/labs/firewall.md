# Lab 7: Firewall

A **firewall filter** decides which packets may pass. Rules are checked **from top to bottom**; the first rule that matches decides. Rules in the **forward** chain see packets that pass *through* the router.

Goal: protect PC1's network on R1. PC1 may reach anything; from outside (ether3) only the web server on PC1 is reachable.

| # | Comment | Match | Action |
| --- | --- | --- | --- |
| 0 | allow replies | connection state **established**, **related** | accept |
| 1 | allow web to PC1 | from ether3, tcp to `192.168.1.200` port 80 | accept |
| 2 | drop from outside | from ether3 | drop |

Rule 0 lets back the replies to everything PC1 starts. That is what a **stateful** firewall does.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=7 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 7 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 complete: every network can reach every other one.

!!! warning "Use the forward chain only"
    This lab only adds **forward** rules: they never touch your WebFig connection. On a real router, **input** rules filter traffic *to* the router and can lock you out; turn on **Safe Mode** (top bar) before you change them.

## Before

On PC2, ping PC1. It works: PC1 is open to everyone.

```bash
ping -c 3 192.168.1.200
```

## Add the rules on R1

All steps on **R1**.

1. Click **IP → Firewall**. In the **Filter Rules** tab, click **New**.

    [![Filter Rules tab, New](../img/fw-1-filter-tab.png){ .shot }](../img/fw-1-filter-tab.png)

**Rule 0: allow replies**

1. **Comment**: `allow replies`.
2. **Chain**: **forward**.
3. Click **+** next to **Connection State** and tick **established** and **related**.

    [![Rule 0: chain forward, connection state established and related](../img/fw-2-rule1-general.png){ .shot }](../img/fw-2-rule1-general.png)

4. Click the **Action** section to open it. **Action**: **accept**.
5. Click **OK**.

    [![Rule 0: action accept](../img/fw-3-rule1-action.png){ .shot }](../img/fw-3-rule1-action.png)

**Rule 1: allow web to PC1**

1. Click **New**. **Comment**: `allow web to PC1`. **Chain**: **forward**.
2. Click **+** next to **Dst. Address**: `192.168.1.200`.
3. Click **+** next to **Protocol**: **tcp**.
4. Click **+** next to **Dst. Port**: `80`.
5. Click **+** next to **In. Interface**: **ether3**.

    [![Rule 1: web traffic to PC1 from ether3](../img/fw-4-rule2-general.png){ .shot }](../img/fw-4-rule2-general.png)

6. In the **Action** section, **Action**: **accept**. Click **OK**.

**Rule 2: drop from outside**

1. Click **New**. **Comment**: `drop from outside`. **Chain**: **forward**.
2. Click **+** next to **In. Interface**: **ether3**.

    [![Rule 2: everything from ether3](../img/fw-5-rule3-general.png){ .shot }](../img/fw-5-rule3-general.png)

3. In the **Action** section, **Action**: **drop**. Click **OK**.

    [![Rule 2: action drop](../img/fw-6-rule3-action.png){ .shot }](../img/fw-6-rule3-action.png)

The list shows the three rules in this order (0, 1, 2). Order matters: if **drop from outside** were first, the other two would never match.

[![Filter rules in order](../img/fw-7-rules.png){ .shot }](../img/fw-7-rules.png)

## Check

1. On PC1, ping PC2. It works: the replies match rule 0.

    ```bash
    ping -c 3 192.168.3.200
    ```

2. On PC2, ping PC1. It fails (`100% packet loss`): rule 2 drops it.

    ```bash
    ping -c 3 192.168.1.200
    ```

3. On PC2, open PC1's web page. It works: rule 1 accepts it before rule 2.

    ```bash
    curl http://192.168.1.200
    ```

    ```text
    Hello from PC1
    ```

4. On R1, the **Packets** column shows how often each rule matched. **drop from outside** counted PC2's pings.

    [![Rule counters](../img/fw-8-counters.png){ .shot }](../img/fw-8-counters.png)

Next: [Lab 8: Bandwidth limit](bandwidth.md).
