# Set up the lab

The lab runs in one Docker container: three real RouterOS 7 routers (MikroTik CHR) and two small Linux PCs, already cabled as in the [overview](index.md).

## Install Docker

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows, macOS or Linux).
2. Start Docker Desktop and wait until it shows **Engine running**.

## Start a lab

1. Open a terminal (Windows: **PowerShell**). Remove the lab of a previous session (the error `No such container` is fine: there was none):

    ```powershell
    docker rm -f mikrotik-lab
    ```

2. Start the lab. `LAB=1` is Lab 1; use the lab's number for the others:

    ```powershell
    docker run -d --name mikrotik-lab --privileged -e LAB=1 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
    ```

3. Watch the startup log:

    ```powershell
    docker logs -f mikrotik-lab
    ```

4. Wait for this line (1–3 minutes), then press ++ctrl+c++ to stop watching:

    ```text
    Lab 1 ready. Open WebFig: R1 http://localhost:8081  R2 http://localhost:8082  R3 http://localhost:8083
    ```

| Router | WebFig address |
| --- | --- |
| R1 | <http://localhost:8081> |
| R2 | <http://localhost:8082> |
| R3 | <http://localhost:8083> |

Lab 1 starts with routers as they come out of the box. Labs 2–11 start with the work of Lab 1 already done; each lab page says exactly what is set up.

## Log in to WebFig

Do this for R1, R2 and R3, each in its own browser tab.

1. Open the router's address. **Login** is `admin`. Leave **Password** empty. Click **Login**.

    [![WebFig login page](img/start-login.png){ .shot }](img/start-login.png)

2. WebFig opens in **Quick Set**. Click **Advanced** at the top right. The menu appears on the left.

    [![Advanced button at the top right](img/start-advanced.png){ .shot }](img/start-advanced.png)

3. Click **Interfaces** in the left menu. You see `ether1` to `ether5`. The bar at the top shows the router name (**R1**).

    [![Interfaces list with ether1 marked as management](img/start-interfaces.png){ .shot }](img/start-interfaces.png)

!!! danger "Rules that keep you from locking yourself out"
    Your browser reaches each router through **ether1**, a management port that is not part of the lab network. If it breaks, WebFig stops working.

    - Never change, disable or remove **ether1**, its address `172.31.0.15/24` (marked **D**), or anything in **IP → DHCP Client**.
    - Never use **Quick Set** or **System → Reset Configuration**. Both can remove the management setup.
    - Leave the admin password empty. A forgotten password cannot be recovered here.

    Locked out anyway? [Start over](troubleshooting.md#start-over).

## Open the PC terminals

PC1 and PC2 are Linux machines inside the container. Open each one in its own terminal window:

```powershell
docker exec -it mikrotik-lab pc1
```

```powershell
docker exec -it mikrotik-lab pc2
```

The prompt changes to `PC1$` or `PC2$`. Type `exit` to leave.

Each PC runs a small web page server (port 80) and a speed-test server (`iperf3`, port 5201), used in later labs.

## Stop and resume

- Stop: `docker stop mikrotik-lab`. Your router settings are kept.
- Resume: `docker start mikrotik-lab`, then `docker logs -f --since 1m mikrotik-lab` and wait for the **ready** line. Log in again. In Lab 1, run `dhclient -v eth0` again on PC1 and PC2 to get their addresses back (later labs do this for you).

Next: [Lab 1: Remove the bridge](lab1/remove-bridge.md).
