# Set up the lab

Every lab runs in one Docker container: real RouterOS 7 routers (MikroTik CHR) and small Linux hosts (PCs, servers), already cabled for that lab. Each lab has its own network; the lab page shows it.

## Install Docker

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows, macOS or Linux).
2. Start Docker Desktop and wait until it shows **Engine running**.

## Start a lab

1. Open a terminal (Windows: **PowerShell**). Remove the lab of a previous session (the error `No such container` is fine: there was none):

    ```powershell
    docker rm -f mikrotik-lab
    ```

2. Start the lab. `LAB=1` is Lab 1; each lab page gives its own command:

    ```powershell
    docker run -d --name mikrotik-lab --privileged -e LAB=1 -p 8081-8085:8081-8085 ghcr.io/mrkazawa/mikrotik-lab
    ```

3. Watch the startup log:

    ```powershell
    docker logs -f mikrotik-lab
    ```

4. Wait for the **ready** line (1–3 minutes), then press ++ctrl+c++ to stop watching. Above it, the log lists the lab's routers with their WebFig address and the hosts with their IP address:

    ```text
    Lab 1 network:
      R1       WebFig http://localhost:8081
      R2       WebFig http://localhost:8082
      R3       WebFig http://localhost:8083
      PC1
      PC2
    Lab 1 ready.
    ```

The first router is always on <http://localhost:8081>, the second on <http://localhost:8082>, up to <http://localhost:8085>.

## Log in to WebFig

Do this for every router of the lab, each in its own browser tab.

1. Open the router's address. **Login** is `admin`. Leave **Password** empty. Click **Login**.

    [![WebFig login page](img/start-login.png){ .shot }](img/start-login.png)

2. WebFig opens in **Quick Set**. Click **Advanced** at the top right. The menu appears on the left.

    [![Advanced button at the top right](img/start-advanced.png){ .shot }](img/start-advanced.png)

3. Click **Interfaces** in the left menu. You see `ether1` and the lab ports. The bar at the top shows the router name (**R1**).

    [![Interfaces list with ether1 marked as management](img/start-interfaces.png){ .shot }](img/start-interfaces.png)

!!! danger "Rules that keep you from locking yourself out"
    Your browser reaches each router through **ether1**, a management port that is not part of the lab network. If it breaks, WebFig stops working.

    - Never change, disable or remove **ether1**, its address `172.31.0.15/24` (marked **D**), or anything in **IP → DHCP Client**.
    - Never use **Quick Set** or **System → Reset Configuration**. Both can remove the management setup.
    - Leave the admin password empty. A forgotten password cannot be recovered here.

    Locked out anyway? [Start over](troubleshooting.md#start-over).

## Open the host terminals

The PCs and servers are Linux machines inside the container. Open each one in its own terminal window, by its name in lower case:

```powershell
docker exec -it mikrotik-lab pc1
```

The prompt changes to `PC1$`. Type `exit` to leave. Every host runs a small web server (port 80, page `Hello from <NAME>`) and a speed-test server (`iperf3`, port 5201).

## Pull a cable, switch a router off

Some labs break the network on purpose, to watch it heal. Run these in PowerShell (not on a host):

| Command | What it does |
| --- | --- |
| `docker exec mikrotik-lab cable list` | Show every cable of the lab |
| `docker exec mikrotik-lab cable cut R1 R2` | Pull out the cable between R1 and R2: both ports go down |
| `docker exec mikrotik-lab cable fix R1 R2` | Plug it back in |
| `docker exec mikrotik-lab power off ISP1` | Freeze ISP1, as if it crashed: its cables stay plugged in |
| `docker exec mikrotik-lab power on ISP1` | Start it again |

## Stop and resume

- Stop: `docker stop mikrotik-lab`. Your router settings are kept.
- Resume: `docker start mikrotik-lab`, then `docker logs -f --since 1m mikrotik-lab` and wait for the **ready** line. Log in again. In Lab 1, run `dhclient -v eth0` again on PC1 and PC2 to get their addresses back (later labs do this for you).

Next: [Lab 1: Remove the bridge](lab1/remove-bridge.md).
