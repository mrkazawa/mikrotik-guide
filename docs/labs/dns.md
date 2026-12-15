# Lab 9: DNS

**DNS** turns names into IP addresses. A MikroTik router can be the DNS server for its network: it answers from its own **static** entries and forwards other names to upstream servers. DHCP tells the PCs which DNS server to use.

You make R1 the DNS server for PC1 and give PC2 the name `pc2.lab`.

## Start

Start a fresh lab for this lab number, then log in to the routers as in [Set up the lab](../setup.md#log-in-to-webfig).

```powershell
docker rm -f mikrotik-lab
```

```powershell
docker run -d --name mikrotik-lab --privileged -e LAB=9 -p 8081-8083:8081-8083 ghcr.io/mrkazawa/mikrotik-lab
```

Wait for `Lab 9 ready` in `docker logs -f mikrotik-lab`.

The routers start with Lab 1 complete.

## The problem

On PC1, ping PC2 by name. It fails: PC1 has no DNS server.

```bash
ping -c 1 pc2.lab
```

```text
ping: pc2.lab: Temporary failure in name resolution
```

## 1. DNS server on R1

All steps on **R1**.

1. Click **IP → DNS**. Tick **Allow Remote Requests** (answer other devices, not only the router itself). Click **Apply**.

    [![DNS settings, Allow Remote Requests ticked](../img/dns-1-settings.png){ .shot }](../img/dns-1-settings.png)

2. Click **Static** on the right.

    [![Static link in the DNS page](../img/dns-2-static-link.png){ .shot }](../img/dns-2-static-link.png)

3. Click **New**.

    [![DNS Static list, New](../img/dns-3-static.png){ .shot }](../img/dns-3-static.png)

4. **Name**: `pc2.lab`. **Address**: `192.168.3.200`. Click **OK**.

    [![New static DNS entry pc2.lab](../img/dns-4-static-form.png){ .shot }](../img/dns-4-static-form.png)

!!! warning
    On a router connected to the internet, **Allow Remote Requests** also answers strangers. Block DNS (port 53) from the outside port with a firewall input rule ([Lab 7](firewall.md)).

## 2. Hand out the DNS server by DHCP

1. Click **IP → DHCP Server**, then the **Networks** tab. Click the row `192.168.1.0/24` to open it.

    [![DHCP Networks tab, row 192.168.1.0/24](../img/dns-5-networks.png){ .shot }](../img/dns-5-networks.png)

2. Click **+** next to **DNS Servers** and type `192.168.1.1` (R1). Click **OK**.

    [![DHCP network with DNS server 192.168.1.1](../img/dns-6-network-form.png){ .shot }](../img/dns-6-network-form.png)

## Check

1. On PC1, release the address and ask again, so the PC learns the DNS server:

    ```bash
    dhclient -r eth0
    dhclient eth0
    cat /etc/resolv.conf
    ```

    ```text
    nameserver 192.168.1.1
    ```

2. Ping and open PC2 by name:

    ```bash
    ping -c 3 pc2.lab
    curl http://pc2.lab
    ```

    ```text
    PING pc2.lab (192.168.3.200) 56(84) bytes of data.
    64 bytes from pc2.lab (192.168.3.200): icmp_seq=1 ttl=61 time=2.21 ms
    ...
    Hello from PC2
    ```

3. Ask R1 directly with `dig`, a DNS test tool:

    ```bash
    dig @192.168.1.1 pc2.lab +short
    ```

    ```text
    192.168.3.200
    ```

Next: [Lab 10: IPv6](ipv6.md).
