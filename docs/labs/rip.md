# Lab 2: RIP

With static routes you type every route by hand. **RIP** (Routing Information Protocol) lets the routers tell each other which networks they know. RIP counts **hops** (routers on the way) and picks the path with the fewest.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=2 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 2 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 done **except the static routes**: the bridge is removed, every port has its address, R1 and R3 run DHCP, and PC1 (`192.168.1.200`) and PC2 (`192.168.3.200`) have their addresses.

On PC1, ping PC2. It fails: R1 does not know `192.168.3.0/24`.

```bash
ping -c 3 192.168.3.200
```

## 1. RIP instance

Do sections 1 and 2 on **R1**, then **R2**, then **R3**.

1. Click **Routing → RIP**.

    [![Routing menu with RIP](../img/rip-1-menu.png){ .shot }](../img/rip-1-menu.png)

2. In the **Instance** tab, click **New**.

    [![RIP Instance tab, New](../img/rip-2-instances.png){ .shot }](../img/rip-2-instances.png)

3. **Name**: `rip1`.
4. Click **+** next to **Redistribute** and tick **connected**. The router then announces the networks on its own ports.
5. Click **OK**.

    [![New RIP instance form](../img/rip-3-instance-form.png){ .shot }](../img/rip-3-instance-form.png)

## 2. Interface template

The template says which ports talk RIP: the ones that face another router.

| Router | Interfaces |
| --- | --- |
| R1 | `ether3` |
| R2 | `ether2`, `ether3` |
| R3 | `ether2` |

1. Click the **Interface Templates** tab, then **New**.
2. **Instance**: **rip1**.
3. Click **+** next to **Interfaces** and choose the first port from the table. For a second port (R2), click the **+** at the end of that row and choose it in the new row.
4. Click **OK**.

    [![New RIP interface template on R2](../img/rip-4-template-form.png){ .shot }](../img/rip-4-template-form.png)

    [![RIP interface templates list](../img/rip-5-templates.png){ .shot }](../img/rip-5-templates.png)

## Check

1. On **R2**, click **Routing → RIP → Neighbors**. Within 30 seconds R1 (`10.0.12.1`) and R3 (`10.0.23.2`) appear.

    [![RIP neighbors on R2](../img/rip-6-neighbors.png){ .shot }](../img/rip-6-neighbors.png)

2. On **R1**, click **IP → Routes**. `192.168.3.0/24` and `10.0.23.0/30` are there with flag **DAr** (dynamic, active, RIP) and distance `120`. Nobody typed them.

    [![R1 routes learned by RIP](../img/rip-7-routes.png){ .shot }](../img/rip-7-routes.png)

    Ignore the **Dr** route to `172.31.0.0/24`: it is the other routers' management network. R1 keeps its own connected route for it.

3. On PC1, ping and trace PC2:

    ```bash
    ping -c 3 192.168.3.200
    traceroute -n 192.168.3.200
    ```

    ```text
    traceroute to 192.168.3.200 (192.168.3.200), 30 hops max, 60 byte packets
     1  192.168.1.1  1.708 ms  1.762 ms  1.762 ms
     2  10.0.12.2  3.678 ms  3.944 ms  3.952 ms
     3  10.0.23.2  6.453 ms  7.223 ms  7.219 ms
     4  192.168.3.200  7.529 ms  7.519 ms  7.495 ms
    ```

Next: [Lab 3: OSPF](ospf.md).
