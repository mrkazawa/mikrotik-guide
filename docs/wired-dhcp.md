# Wired DHCP

Configure R1 to assign an address to the PC through `bridge-lan`. Keep the PC's manual address until the DHCP server has been prepared.

## Configure R1

1. Open **IP → Pool**. Add `pool-wired` with **Addresses** set to `192.168.88.100-192.168.88.200`. Reuse or edit a matching pool if one already exists.
2. Open **IP → DHCP Server → Networks**. Add or edit the `192.168.88.0/24` entry. Set **Gateway** to `192.168.88.1`. Leave **DNS Servers** empty for this address-only lab. If **DNS None** is available, enable it to suppress inherited DNS servers.
3. In the **DHCP** tab, add `dhcp-wired`, choose `bridge-lan` for **Interface**, choose `pool-wired` for **Address Pool**, set **Lease Time** to `01:00:00`, and enable it. If a server already serves this bridge, update that one server. Verify the server is valid.

## Verify the lease

1. On the PC, return to the primary Ethernet adapter's IPv4 properties. Select **Obtain an IP address automatically** and **Obtain DNS server address automatically**.
2. In Windows, run `ipconfig` and find the primary Ethernet adapter. Expect `192.168.88.100`–`192.168.88.200`, a `255.255.255.0` mask, and gateway `192.168.88.1`. If necessary, disconnect and reconnect the Ethernet cable.
3. In WinBox, open **IP → DHCP Server → Leases** and match the PC's address to a **bound** lease. Ping `192.168.88.1` and `10.0.23.2` from the PC. Record the PC's current address for [Wireshark](wireshark.md).

[MikroTik DHCP server reference](https://manual.mikrotik.com/docs/network-management/dhcp/server/)
