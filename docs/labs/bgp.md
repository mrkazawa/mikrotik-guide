# Lab 4: BGP

**BGP** (Border Gateway Protocol) connects the networks of different organisations: it is the routing protocol of the internet. Each organisation is an **autonomous system (AS)** with its own number. Here every router is its own AS, and neighbours in different ASes form **eBGP** sessions.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=4 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 4 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 done **except the static routes**: addresses and DHCP are set, and PC1 (`192.168.1.200`) cannot reach PC2 (`192.168.3.200`) yet.

| Router | AS | Router ID | Connections (Name, Remote Address, Remote AS) |
| --- | --- | --- | --- |
| R1 | `65001` | `1.1.1.1` | `to-R2`, `10.0.12.2`, `65002` |
| R2 | `65002` | `2.2.2.2` | `to-R1`, `10.0.12.1`, `65001` and `to-R3`, `10.0.23.2`, `65003` |
| R3 | `65003` | `3.3.3.3` | `to-R2`, `10.0.23.1`, `65002` |

Do sections 1 and 2 on **R1**, then **R2**, then **R3**.

## 1. Instance

1. Click **Routing → BGP**. In the **Instances** tab, click **New**.

    [![BGP Instances tab, New](../img/bgp-1-instances.png){ .shot }](../img/bgp-1-instances.png)

2. **Name**: `bgp1`.
3. Click **+** next to **Router ID** and type it (R1: `1.1.1.1`).
4. Click **+** next to **AS**, then the **+** of its first box, and type the AS (R1: `65001`).
5. Click **OK**.

    [![New BGP instance form](../img/bgp-2-instance-form.png){ .shot }](../img/bgp-2-instance-form.png)

## 2. Connection

One connection per neighbour (R2 has two).

1. Click the **Connections** tab, then **New**.
2. **Name**: from the table (R1: `to-R2`).
3. **Instance**: **bgp1**.
4. Click **+** next to **Remote Address** and type it (R1: `10.0.12.2`).
5. Click **+** next to **Remote AS** and type it (R1: `65002`). Leave **Local Role** at **ebgp**.

    [![New BGP connection, general fields](../img/bgp-3-connection-form.png){ .shot }](../img/bgp-3-connection-form.png)

6. Click the **Extra** section to open it. Click **+** next to **Output Redistribute** and tick **connected**: the router announces the networks on its own ports.
7. Click **OK**.

    [![Output Redistribute connected](../img/bgp-4-redistribute.png){ .shot }](../img/bgp-4-redistribute.png)

## Check

1. On **R2**, click **Routing → BGP → Sessions**. Both sessions are listed once they are up (up to a minute).

    [![BGP sessions on R2](../img/bgp-5-sessions.png){ .shot }](../img/bgp-5-sessions.png)

2. On **R1**, click **IP → Routes**. `192.168.3.0/24` and `10.0.23.0/30` have flag **DAb** (dynamic, active, BGP) and distance `20`.

    [![R1 routes learned by BGP](../img/bgp-6-routes.png){ .shot }](../img/bgp-6-routes.png)

    Routes with flag **Db** (not active) are networks R1 already has as connected; the connected route wins.

3. On PC1, ping PC2:

    ```bash
    ping -c 3 192.168.3.200
    ```

Next: [Lab 5: NAT](nat.md).
