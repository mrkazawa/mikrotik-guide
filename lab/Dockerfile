# MikroTik lab: RouterOS CHR routers (QEMU) and Linux hosts in one container.
# Each lab (docker run -e LAB=n) has its own network: see labs/<n>.sh.
FROM debian:bookworm-slim
ARG ROS_VERSION=7.25.3
RUN apt-get update && apt-get install -y --no-install-recommends \
      qemu-system-x86 qemu-utils iproute2 socat isc-dhcp-client iputils-ping \
      traceroute tcpdump iperf3 dnsutils dnsmasq-base busybox curl ca-certificates unzip procps less nano \
    && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL --retry 5 --retry-all-errors -o /tmp/chr.zip https://download.mikrotik.com/routeros/${ROS_VERSION}/chr-${ROS_VERSION}.img.zip \
    && mkdir -p /images && unzip -q /tmp/chr.zip -d /images && mv /images/chr-*.img /images/chr.img && rm /tmp/chr.zip
COPY lab.sh /lab/lab.sh
COPY labs /lab/labs
COPY host cable power /usr/local/bin/
COPY dhclient-hook /etc/dhcp/dhclient-enter-hooks.d/zz-pc-resolv
RUN chmod +x /lab/lab.sh /usr/local/bin/host /usr/local/bin/cable /usr/local/bin/power
EXPOSE 8081 8082 8083 8084 8085 13231/udp
CMD ["/lab/lab.sh"]
