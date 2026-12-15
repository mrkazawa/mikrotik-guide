# Lab 3: OSPF

**OSPF** (Open Shortest Path First) is the routing protocol most networks use inside one organisation. Each router learns the whole map of links and computes the best path itself. Routers that share a link become **neighbours**; every router has a **router ID**; groups of routers form **areas** (area `0.0.0.0` is the **backbone**).

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=3 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 3 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 done **except the static routes**: addresses and DHCP are set, and PC1 (`192.168.1.200`) cannot reach PC2 (`192.168.3.200`) yet.

| Router | Router ID | Networks |
| --- | --- | --- |
| R1 | `1.1.1.1` | `192.168.1.0/24`, `10.0.12.0/30` |
| R2 | `2.2.2.2` | `10.0.12.0/30`, `10.0.23.0/30` |
| R3 | `3.3.3.3` | `10.0.23.0/30`, `192.168.3.0/24` |

Do sections 1–3 on **R1**, then **R2**, then **R3**, with that router's row.

## 1. Instance

1. Click **Routing → OSPF**. In the **Instances** tab, click **New**.

    [![OSPF Instances tab, New](../img/ospf-1-instances.png){ .shot }](../img/ospf-1-instances.png)

2. **Name**: `ospf1`.
3. **Router ID**: from the table (R1: `1.1.1.1`).
4. Click **OK**.

    [![New OSPF instance form](../img/ospf-2-instance-form.png){ .shot }](../img/ospf-2-instance-form.png)

## 2. Area

1. Click the **Areas** tab, then **New**.
2. **Name**: `backbone`.
3. **Instance**: **ospf1**.
4. **Area ID**: `0.0.0.0`.
5. Click **OK**.

    [![New OSPF area form](../img/ospf-3-area-form.png){ .shot }](../img/ospf-3-area-form.png)

## 3. Interface template

The template lists the networks OSPF runs on and announces.

1. Click the **Interface Templates** tab, then **New**.
2. **Area**: **backbone**.
3. Click **+** next to **Networks** and type the first network from the table. Click the **+** at the end of that row and type the second one.
4. Click **OK**.

    [![New OSPF interface template on R1](../img/ospf-4-template-form.png){ .shot }](../img/ospf-4-template-form.png)

## Check

1. On **R2**, click **Routing → OSPF → Neighbors**. R1 and R3 reach state **Full** within about 40 seconds.

    [![OSPF neighbors on R2, state Full](../img/ospf-5-neighbors.png){ .shot }](../img/ospf-5-neighbors.png)

2. On **R1**, click **IP → Routes**. `192.168.3.0/24` and `10.0.23.0/30` have flag **DAo** (dynamic, active, OSPF) and distance `110`.

    [![R1 routes learned by OSPF](../img/ospf-6-routes.png){ .shot }](../img/ospf-6-routes.png)

3. On PC1, ping PC2:

    ```bash
    ping -c 3 192.168.3.200
    ```

Next: [Lab 4: BGP](bgp.md).
