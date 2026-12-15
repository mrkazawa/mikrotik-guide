# Lab 11: Site-to-site VPN

Two offices want their private networks to talk across the internet, which does not route private addresses. A **site-to-site VPN** builds an encrypted tunnel between the two routers; private traffic travels inside it. You use **WireGuard**: each side has a key pair and lists the other side's public key.

Here **R2 is the internet**. R1 (office 1, PC1) and R3 (office 2, PC2) build a tunnel through it.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=11 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 11 ready` in `docker logs -f mikrotik-lab`.

The routers start with addresses and DHCP from Lab 1. R1 and R3 can reach each other's outside address (`10.0.12.1` and `10.0.23.2`), but **R2 knows no private network**, so PC1 cannot reach PC2.

| | R1 | R3 |
| --- | --- | --- |
| WireGuard interface | `wg1`, port `13231` | `wg1`, port `13231` |
| Peer name | `to-R3` | `to-R1` |
| Peer public key | R3's public key | R1's public key |
| Endpoint, port | `10.0.23.2`, `13231` | `10.0.12.1`, `13231` |
| Allowed Address | `10.99.0.2/32`, `192.168.3.0/24` | `10.99.0.1/32`, `192.168.1.0/24` |
| Tunnel address on wg1 | `10.99.0.1/24` | `10.99.0.2/24` |
| Route | `192.168.3.0/24` via `10.99.0.2` | `192.168.1.0/24` via `10.99.0.1` |

On PC1, ping PC2 first. It fails.

```bash
ping -c 3 192.168.3.200
```

## 1. WireGuard interface

Do this on **R1** and on **R3**.

1. Click **WireGuard** in the left menu, then **New**.

    [![WireGuard list, New](../img/vpn-1-wireguard.png){ .shot }](../img/vpn-1-wireguard.png)

2. **Name**: `wg1`. Click **+** next to **Listen Port** and type `13231`. Click **OK**. The router makes the key pair.

    [![New WireGuard interface](../img/vpn-2-interface-form.png){ .shot }](../img/vpn-2-interface-form.png)

3. Click the **wg1** row. Select the **Public Key** and copy it (++ctrl+c++). Click **Cancel**. Keep it for the other router.

    [![wg1 with its public key](../img/vpn-3-public-key.png){ .shot }](../img/vpn-3-public-key.png)

## 2. Peer

Do this on **R1**, then on **R3** with the R3 column. Paste the *other* router's public key.

1. In **WireGuard**, click the **Peers** tab, then **New**.

    [![WireGuard Peers tab, New](../img/vpn-4-peers.png){ .shot }](../img/vpn-4-peers.png)

2. Click **+** next to **Name** and type `to-R3`.
3. **Interface**: **wg1**.
4. **Public Key**: paste R3's public key.
5. Click **+** next to **Endpoint** and type `10.0.23.2`. Click **+** next to **Endpoint Port** and type `13231`.
6. Click **+** next to **Allowed Address** and type `10.99.0.2/32`. Click the **+** at the end of that row and type `192.168.3.0/24`. These are the addresses that may use the tunnel.
7. Click **OK**.

    [![New WireGuard peer on R1](../img/vpn-5-peer-form.png){ .shot }](../img/vpn-5-peer-form.png)

## 3. Tunnel address and route

On **R1**, then on **R3** with the R3 column.

1. Click **IP → Addresses**, **New**. **Address**: `10.99.0.1/24`. **Interface**: **wg1**. Click **OK**.

    [![Tunnel address on wg1](../img/vpn-6-address-form.png){ .shot }](../img/vpn-6-address-form.png)

2. Click **IP → Routes**, **New**. **Dst. Address**: `192.168.3.0/24`. **Gateway**: `10.99.0.2`. Click **OK**.

    [![Route to office 2 through the tunnel](../img/vpn-7-route-form.png){ .shot }](../img/vpn-7-route-form.png)

## Check

1. On PC1, ping and trace PC2. The first packet makes the routers start the tunnel (the **handshake**).

    ```bash
    ping -c 3 192.168.3.200
    traceroute -n 192.168.3.200
    ```

    ```text
     1  192.168.1.1  0.907 ms  1.005 ms  1.017 ms
     2  10.99.0.2  5.946 ms  6.304 ms  6.388 ms
     3  192.168.3.200  6.941 ms  6.953 ms  6.948 ms
    ```

    R2 is not in the path: the packets cross it inside the tunnel, as encrypted WireGuard traffic between `10.0.12.1` and `10.0.23.2`.

2. On **R1**, **WireGuard → Peers**: **to-R3** now shows a **Last Handshake** time and **Rx**/**Tx** traffic.

    [![Peer to-R3 with handshake](../img/vpn-8-handshake.png){ .shot }](../img/vpn-8-handshake.png)

That is the last lab.
