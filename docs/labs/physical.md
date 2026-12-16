# Lab 15: Physical routers meet the Docker lab

Two physical MikroTik routers on your desk, **HW1** and **HW2**, and a client computer join four routers and a web server that run in Docker on the lab PC. The client opens the server's web page across both worlds. You use what earlier labs taught: addresses and DHCP ([Lab 1](../lab1/ip-addresses.md)), OSPF ([Lab 3](ospf.md)) and WireGuard ([Lab 14](vpn.md)).

<!-- topo -->
<div class="topo">
<svg viewBox="0 0 1275 470" role="img" aria-label="CLIENT eth to HW1 ether3: 192.168.10.0/24; HW1 ether2 to HW2 ether2: 10.1.12.0/30; HW2 to R1: WireGuard 10.255.0.0/30; R1 ether2 to R2 ether2: 10.0.12.0/30; R1 ether3 to R3 ether2: 10.0.13.0/30; R2 ether3 to R4 ether2: 10.0.24.0/30; R3 ether3 to R4 ether3: 10.0.34.0/30; R4 ether4 to SERVER eth0: 172.16.0.0/24">
<rect class="zone" x="15" y="95" width="530" height="260" rx="12"/>
<text class="zone-t" x="27" y="117" text-anchor="start">On your desk (physical)</text>
<rect class="zone" x="590" y="20" width="670" height="430" rx="12"/>
<text class="zone-t" x="602" y="42" text-anchor="start">PC running Docker</text>
<line x1="60" y1="225" x2="270" y2="225"/>
<text class="port" x="121" y="217" text-anchor="middle">eth</text>
<text class="port" x="197" y="217" text-anchor="middle">ether3</text>
<text class="net" x="165" y="265" text-anchor="middle">192.168.10.0/24</text>
<line x1="270" y1="225" x2="470" y2="225"/>
<text class="port" x="343" y="217" text-anchor="middle">ether2</text>
<text class="port" x="397" y="217" text-anchor="middle">ether2</text>
<text class="net" x="370" y="265" text-anchor="middle">10.1.12.0/30</text>
<path class="tun" d="M470,202 Q570,155 670,202"/>
<text class="net" x="570" y="171" text-anchor="middle">WireGuard 10.255.0.0/30</text>
<text class="port" x="522" y="230" text-anchor="start">ether1</text>
<line x1="670" y1="225" x2="845" y2="85"/>
<text class="port" x="716" y="176" text-anchor="middle">ether2</text>
<text class="port" x="783" y="123" text-anchor="middle">ether2</text>
<text class="net" x="785" y="194" text-anchor="middle">10.0.12.0/30</text>
<line x1="670" y1="225" x2="845" y2="365"/>
<text class="port" x="732" y="263" text-anchor="middle">ether3</text>
<text class="port" x="799" y="316" text-anchor="middle">ether2</text>
<text class="net" x="730" y="334" text-anchor="middle">10.0.13.0/30</text>
<line x1="845" y1="85" x2="1020" y2="225"/>
<text class="port" x="907" y="123" text-anchor="middle">ether3</text>
<text class="port" x="974" y="176" text-anchor="middle">ether2</text>
<text class="net" x="905" y="194" text-anchor="middle">10.0.24.0/30</text>
<line x1="845" y1="365" x2="1020" y2="225"/>
<text class="port" x="891" y="316" text-anchor="middle">ether3</text>
<text class="port" x="958" y="263" text-anchor="middle">ether3</text>
<text class="net" x="960" y="334" text-anchor="middle">10.0.34.0/30</text>
<line x1="1020" y1="225" x2="1205" y2="225"/>
<text class="port" x="1093" y="217" text-anchor="middle">ether4</text>
<text class="port" x="1140" y="217" text-anchor="middle">eth0</text>
<text class="net" x="1113" y="265" text-anchor="middle">172.16.0.0/24</text>
<rect class="box" x="14" y="202" width="92" height="46" rx="6"/>
<text class="box-t" x="60" y="231" text-anchor="middle">CLIENT</text>
<rect class="hw" x="224" y="202" width="92" height="46" rx="10"/>
<text class="hw-t" x="270" y="231" text-anchor="middle">HW1</text>
<rect class="hw" x="424" y="202" width="92" height="46" rx="10"/>
<text class="hw-t" x="470" y="231" text-anchor="middle">HW2</text>
<rect class="rt" x="624" y="202" width="92" height="46" rx="10"/>
<text class="rt-t" x="670" y="231" text-anchor="middle">R1</text>
<rect class="rt" x="799" y="62" width="92" height="46" rx="10"/>
<text class="rt-t" x="845" y="91" text-anchor="middle">R2</text>
<rect class="rt" x="799" y="342" width="92" height="46" rx="10"/>
<text class="rt-t" x="845" y="371" text-anchor="middle">R3</text>
<rect class="rt" x="974" y="202" width="92" height="46" rx="10"/>
<text class="rt-t" x="1020" y="231" text-anchor="middle">R4</text>
<rect class="box" x="1159" y="202" width="92" height="46" rx="6"/>
<text class="box-t" x="1205" y="231" text-anchor="middle">SERVER</text>
<text class="port" x="1205" y="186" text-anchor="middle">172.16.0.10</text>
<text class="port" x="560" y="300" text-anchor="middle">lab network</text>
<text class="port" x="560" y="318" text-anchor="middle">(cable or switch)</text>
</svg>
</div>
<!-- /topo -->

Docker Desktop cannot plug a container straight into the PC's Ethernet port, so HW2 reaches the Docker routers through a **WireGuard tunnel**: an encrypted virtual cable that runs over the lab network to UDP port `13231` of the lab PC. For OSPF and for the packets, the tunnel is just one more link.

| Device | Port | Address |
| --- | --- | --- |
| CLIENT | Ethernet | from DHCP (`192.168.10.100`–`200`) |
| HW1 | ether3 | `192.168.10.1/24`, DHCP server |
| HW1 | ether2 | `10.1.12.1/30` |
| HW2 | ether2 | `10.1.12.2/30` |
| HW2 | ether1 | from the lab network (DHCP) |
| HW2 | wg-lab (tunnel) | `10.255.0.1/30` |
| R1 (Docker) | wg-hw (tunnel) | `10.255.0.2/30` |
| R1–R4 (Docker) | links | `10.0.12.0/30`, `10.0.13.0/30`, `10.0.24.0/30`, `10.0.34.0/30` |
| SERVER (Docker) | eth0 | `172.16.0.10/24` behind R4 |

## What you need

- The **lab PC**: Windows with Docker Desktop, connected to the lab network by Ethernet.
- **HW1** and **HW2**: MikroTik RB951-2n (RouterOS 7.25.2) with their power supplies.
- A **client** computer (Windows).
- **WinBox 4.5** on the lab PC and on the client.
- Two Ethernet cables, plus a third one or a free port on the lab network's switch.

WinBox 4 has the same menus and windows as WebFig. The screenshots on this page were taken in WebFig; WinBox shows the same fields.

## 1. Cables

| Cable | From | To |
| --- | --- | --- |
| 1 | client's Ethernet port | HW1 **ether3** |
| 2 | HW1 **ether2** | HW2 **ether2** |
| 3 | HW2 **ether1** | the lab network (the switch or wall port the lab PC uses) |

Power on HW1 and HW2.

??? note "No lab network? Connect HW2 straight to the lab PC"
    Plug cable 3 into the lab PC's Ethernet port instead. Then give both ends a fixed address:

    1. On the lab PC: **Settings → Network & internet → Ethernet → IP assignment → Edit → Manual**. Turn on **IPv4**. **IP address** `192.168.77.1`, **Subnet mask** `255.255.255.0`. Leave **Gateway** empty. Click **Save**.
    2. In section 4, step 1 below, give HW2 the address `192.168.77.2/24` on **ether1** (**IP → Addresses**) instead of a DHCP client.
    3. Your PC's address (section 2) is `192.168.77.1`.

## 2. Start the Docker side

On the lab PC, in PowerShell:

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=15 -p 8081-8085:8081-8085 -p 13231:13231/udp ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 15 ready.` in `docker logs -f mikrotik-lab`. If Windows asks whether **Docker Desktop Backend** may use the network, click **Allow**.

Already set up in Docker: the addresses of R1–R4, OSPF on all their links (like [Lab 3](ospf.md)), the server with its web page, and on R1 a WireGuard interface **wg-hw** (port `13231`, address `10.255.0.2/30`) that waits for HW2.

Find the lab PC's address on the lab network:

```powershell
ipconfig
```

Under the Ethernet adapter, note the **IPv4 Address**, for example `10.0.2.83`. HW2 calls this address. Below it is written as **PC address**.

## 3. Reset the physical routers

Start each physical router empty, so nothing from an earlier class gets in the way. WinBox connects by MAC address, which works even when a router has no IP address: you cannot lock yourself out.

Do this for HW2 from the lab PC (HW2's ether1 is on the lab network), and for HW1 from the client (plugged into HW1).

1. Open WinBox. In the **Neighbors** tab, click the router's **MAC address** (the one on the router's sticker). **Login** `admin`, empty **Password**. Click **Connect**.
2. Click **System → Reset Configuration**. Tick **No Default Configuration**. Click **Reset Configuration** and confirm.
3. The router restarts (about a minute) and WinBox disconnects. Connect again by MAC address as in step 1. If it asks for a new password, set one you will remember.
4. Click **System → Identity**. **Name**: `HW1` or `HW2`. Click **Apply**.

!!! warning
    Reset only the two routers of your lab set. Check the MAC address before you click.

## 4. HW2: the tunnel to the lab PC

On **HW2** (WinBox on the lab PC):

1. Click **IP → DHCP Client**, then **New**. **Interface**: **ether1**. Click **OK**. After a few seconds its **Status** is **bound** with an address from the lab network.
2. Click **WireGuard**, then **New**. **Name**: `wg-lab`. **Listen Port**: `13231`. Click **OK**.
3. Open **wg-lab** again and copy its **Public Key**. Keep it in a text file: R1 needs it in step 6.

On **R1** in Docker (WebFig, <http://localhost:8081>):

4. Click **WireGuard**. Open **wg-hw** and copy its **Public Key**. Click **Cancel**.

    [![R1 WireGuard list](../img/fin-1-wireguard.png){ .shot }](../img/fin-1-wireguard.png)

    [![R1 wg-hw public key](../img/fin-2-r1-key.png){ .shot }](../img/fin-2-r1-key.png)

On **HW2** again:

5. Click **WireGuard → Peers**, then **New**:

    | Field | Value |
    | --- | --- |
    | Name | `to-lab` |
    | Interface | **wg-lab** |
    | Public Key | R1's public key (step 4) |
    | Endpoint | your **PC address** |
    | Endpoint Port | `13231` |
    | Allowed Address | `0.0.0.0/0` (click **+** first) |
    | Persistent Keepalive | `00:00:25` (click **+** first) |

    Click **OK**. **Allowed Address** `0.0.0.0/0` means any address may cross the tunnel, like a cable; the routes decide what does. **Persistent Keepalive** sends a small packet every 25 seconds so the way back through Docker and Windows stays open.

    [![HW2 peer to-lab](../img/fin-3-hw2-peer.png){ .shot }](../img/fin-3-hw2-peer.png)

On **R1** in Docker:

6. Click **WireGuard → Peers**, then **New**. **Name** `to-HW2`, **Interface** **wg-hw**, **Public Key** HW2's key (step 3), **Allowed Address** `0.0.0.0/0`. Leave **Endpoint** empty: R1 learns where HW2 is when HW2 calls. Click **OK**.

    [![R1 Peers tab, New](../img/fin-4-peers.png){ .shot }](../img/fin-4-peers.png)

    [![R1 peer to-HW2](../img/fin-5-r1-peer.png){ .shot }](../img/fin-5-r1-peer.png)

7. Within 25 seconds the peer **to-HW2** shows a **Last Handshake** time and **Rx**/**Tx** traffic: the tunnel is up.

    [![R1 peer to-HW2 with handshake](../img/fin-6-handshake.png){ .shot }](../img/fin-6-handshake.png)

On **HW2** again:

8. Click **IP → Addresses** and add two addresses: `10.255.0.1/30` on **wg-lab**, and `10.1.12.2/30` on **ether2**.
9. Click **Tools → Ping**. Ping `10.255.0.2` (R1, through the tunnel). It answers.
10. Set up OSPF as in [Lab 3](ospf.md), sections 1–3:

    | Setting | Value |
    | --- | --- |
    | Instance | **Name** `ospf1`, **Router ID** `10.10.10.2` |
    | Area | **Name** `backbone`, **Instance** `ospf1`, **Area ID** `0.0.0.0` |
    | Interface template | **Networks** `10.255.0.0/30` and `10.1.12.0/30`, **Area** `backbone`, **Network Type** **ptp** |

    **Network Type ptp** (point-to-point) is needed on the tunnel: a WireGuard link has exactly two ends, and OSPF must not wait for other routers on it. R1's side of the tunnel uses it too.

## 5. HW1: the client's network

On **HW1** (WinBox on the client):

1. Click **IP → Addresses** and add `10.1.12.1/30` on **ether2**, and `192.168.10.1/24` on **ether3**.
2. Create a DHCP server for the client as in [Lab 1: DHCP](../lab1/dhcp.md):

    | Setting | Value |
    | --- | --- |
    | Pool | **Name** `dhcp-client`, **Addresses** `192.168.10.100-192.168.10.200` |
    | Network | **Address** `192.168.10.0/24`, **Gateway** `192.168.10.1` |
    | Server | **Name** `dhcp-client`, **Interface** **ether3**, **Address Pool** `dhcp-client` |

3. Set up OSPF:

    | Setting | Value |
    | --- | --- |
    | Instance | **Name** `ospf1`, **Router ID** `10.10.10.1` |
    | Area | **Name** `backbone`, **Instance** `ospf1`, **Area ID** `0.0.0.0` |
    | Interface template 1 | **Networks** `10.1.12.0/30`, **Area** `backbone`, **Network Type** **ptp** |
    | Interface template 2 | **Networks** `192.168.10.0/24`, **Area** `backbone` |

## 6. Check

1. On **R1** in Docker, click **Routing → OSPF → Neighbors**. HW2 (`10.255.0.1`) is there, next to R2 and R3, in state **Full**.

    [![R1 OSPF neighbors with HW2](../img/fin-7-neighbors.png){ .shot }](../img/fin-7-neighbors.png)

2. On R1, click **IP → Routes**. The client's network `192.168.10.0/24` and the HW1–HW2 link `10.1.12.0/30` arrived by OSPF through the tunnel (gateway `10.255.0.1`).

    [![R1 routes to the physical networks](../img/fin-8-routes.png){ .shot }](../img/fin-8-routes.png)

3. On the **client**, get an address from HW1, then open the server's page:

    ```powershell
    ipconfig /renew
    ```

    Open <http://172.16.0.10> in the browser. It shows `Hello from SERVER`.

4. Trace the path:

    ```powershell
    tracert -d 172.16.0.10
    ```

    | Hop | Address | Router |
    | --- | --- | --- |
    | 1 | `192.168.10.1` | HW1 |
    | 2 | `10.1.12.2` | HW2 |
    | 3 | `10.255.0.2` | R1, through the tunnel |
    | 4 | `10.0.12.2` or `10.0.13.2` | R2 or R3 |
    | 5 | `10.0.24.2` or `10.0.34.2` | R4 |
    | 6 | `172.16.0.10` | SERVER |

    R1 has two equal paths to R4 (through R2 and through R3), so hops 4 and 5 can be either.

## 7. Pull cables in Docker

1. On the client, ping the server without stopping:

    ```powershell
    ping -t 172.16.0.10
    ```

2. On the lab PC, pull the cable between R1 and R2. The ping goes on: OSPF moves everything to R3 in a few seconds.

    ```powershell
    docker exec mikrotik-lab cable cut R1 R2
    ```

3. Pull the cable between R1 and R3 too. Now R1 has no way to R4: the ping fails (`Destination net unreachable` or `Request timed out`).

    ```powershell
    docker exec mikrotik-lab cable cut R1 R3
    ```

4. Plug R1–R3 back in. Within about 20 seconds the replies return.

    ```powershell
    docker exec mikrotik-lab cable fix R1 R3
    ```

5. Plug R1–R2 back in, and stop the ping with ++ctrl+c++.

    ```powershell
    docker exec mikrotik-lab cable fix R1 R2
    ```

## If something fails

- **No handshake** (R1's peer shows no **Last Handshake**):
    - On HW2, **Tools → Ping** your PC address. No answer: check cable 3 and the DHCP client (or the fixed addresses).
    - Check the `docker run` command has `-p 13231:13231/udp`.
    - Check the **Endpoint** on HW2 is the PC address and the two public keys are not swapped: each router has the **other** router's key.
    - Windows firewall: in **Windows Security → Firewall & network protection → Allow an app through firewall**, **Docker Desktop Backend** must be allowed on **Private** and **Public**.
- **Tunnel up, no OSPF neighbor**: both ends need **Network Type ptp** in the interface template, and the template's network must match the tunnel address (`10.255.0.0/30`).
- **Client gets no address**: check HW1's DHCP server is on **ether3** and cable 1 is in ether3.

This is the last lab.
