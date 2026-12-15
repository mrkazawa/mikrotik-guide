# MikroTik lab: three RouterOS CHR routers and two PCs in one container.
#   PC1 ── ether2 R1 ether3 ── ether2 R2 ether3 ── ether2 R3 ether3 ── PC2
FROM debian:bookworm-slim
ARG ROS_VERSION=7.25.3
RUN apt-get update && apt-get install -y --no-install-recommends \
      qemu-system-x86 qemu-utils iproute2 socat isc-dhcp-client iputils-ping \
      traceroute tcpdump iperf3 dnsutils busybox curl ca-certificates unzip procps less nano \
    && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL --retry 5 --retry-all-errors -o /tmp/chr.zip https://download.mikrotik.com/routeros/${ROS_VERSION}/chr-${ROS_VERSION}.img.zip \
    && mkdir -p /images && unzip -q /tmp/chr.zip -d /images && mv /images/chr-*.img /images/chr.img && rm /tmp/chr.zip
COPY lab.sh /lab.sh
COPY pc /usr/local/bin/pc1
COPY pc /usr/local/bin/pc2
COPY dhclient-hook /etc/dhcp/dhclient-enter-hooks.d/zz-pc-resolv
RUN mkdir -p /srv/pc1 /srv/pc2 && echo "Hello from PC1" > /srv/pc1/index.html && echo "Hello from PC2" > /srv/pc2/index.html
RUN chmod +x /lab.sh /usr/local/bin/pc1 /usr/local/bin/pc2
EXPOSE 8081 8082 8083
CMD ["/lab.sh"]
