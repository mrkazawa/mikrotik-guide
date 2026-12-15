# Lab 10: IPv6

**IPv6** addresses are 128 bits long, written in hex: `2001:db8:1::1/64`. Every LAN is a `/64`. Hosts usually configure themselves: the router **advertises** the network prefix and each host builds its own address from it (**SLAAC**). No DHCP is needed.

`2001:db8::/32` is the range reserved for documentation and labs.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=10 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 10 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 complete (IPv4 works). There is no IPv6 yet: the PCs only have a `fe80::` link-local address.

| Router | Address | Interface |
| --- | --- | --- |
| R1 | `2001:db8:1::1/64` | ether2 |
| R1 | `2001:db8:12::1/64` | ether3 |
| R2 | `2001:db8:12::2/64` | ether2 |
| R2 | `2001:db8:23::1/64` | ether3 |
| R3 | `2001:db8:23::2/64` | ether2 |
| R3 | `2001:db8:3::1/64` | ether3 |

| Router | Dst. Address | Gateway |
| --- | --- | --- |
| R1 | `2001:db8:3::/64` | `2001:db8:12::2` (R2) |
| R2 | `2001:db8:1::/64` | `2001:db8:12::1` (R1) |
| R2 | `2001:db8:3::/64` | `2001:db8:23::2` (R3) |
| R3 | `2001:db8:1::/64` | `2001:db8:23::1` (R2) |

Do sections 1 and 2 on **R1**, then **R2**, then **R3**.

## 1. Addresses

1. Click **IPv6 → Addresses**.

    [![IPv6 menu with Addresses](../img/v6-1-menu.png){ .shot }](../img/v6-1-menu.png)

2. Click **New**. The list already has `fe80::` link-local addresses (flag **DL**); leave them.

    [![IPv6 Addresses list, New](../img/v6-2-addresses.png){ .shot }](../img/v6-2-addresses.png)

3. **Address**: the first address from the table. **Interface**: its port. Leave **Advertise** ticked: that sends the prefix to the PCs.
4. Click **OK**. Add the router's second address the same way.

    [![New IPv6 address form](../img/v6-3-address-form.png){ .shot }](../img/v6-3-address-form.png)

    [![R1 IPv6 addresses](../img/v6-4-r1-addresses.png){ .shot }](../img/v6-4-r1-addresses.png)

## 2. Routes

1. Click **IPv6 → Routes**, then **New**.
2. **Dst. Address** and **Gateway**: from the route table. Click **OK**. R2 has two routes.

    [![New IPv6 route form](../img/v6-5-route-form.png){ .shot }](../img/v6-5-route-form.png)

    [![R1 IPv6 routes](../img/v6-6-r1-routes.png){ .shot }](../img/v6-6-r1-routes.png)

## Check

1. On PC1, look at the addresses. A few seconds after R1's address was added, PC1 has one in `2001:db8:1::/64`, built from its MAC address `02:00:00:00:01:10`:

    ```bash
    ip -6 addr show eth0 scope global
    ```

    ```text
    inet6 2001:db8:1::ff:fe00:110/64 scope global dynamic mngtmpaddr
    ```

    PC2 gets `2001:db8:3::ff:fe00:310` the same way.

2. On PC1, ping and trace PC2 over IPv6:

    ```bash
    ping -6 -c 3 2001:db8:3::ff:fe00:310
    traceroute -6 -n 2001:db8:3::ff:fe00:310
    ```

    ```text
     1  2001:db8:1::1  1.524 ms  1.754 ms  1.880 ms
     2  2001:db8:12::2  3.565 ms  3.822 ms  3.839 ms
     3  2001:db8:23::2  6.976 ms  7.283 ms  7.513 ms
     4  2001:db8:3::ff:fe00:310  8.473 ms  8.474 ms  8.464 ms
    ```

Next: [Lab 11: Site-to-site VPN](vpn.md).
