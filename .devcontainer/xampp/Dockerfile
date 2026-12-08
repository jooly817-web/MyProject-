FROM mcr.microsoft.com/devcontainers/base:ubuntu-22.04
USER root
ARG XAMPP_VERSION=8.3.37
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends curl ca-certificates libaio1 libnsl2 libcrypt1 net-tools procps && rm -rf /var/lib/apt/lists/*
RUN curl --fail --location --retry 3 --output /tmp/xampp.run "https://downloads.sourceforge.net/project/xampp/XAMPP%20Linux/${XAMPP_VERSION}/xampp-linux-x64-${XAMPP_VERSION}-0-installer.run" && chmod 755 /tmp/xampp.run && /tmp/xampp.run --mode unattended --unattendedmodeui none && test -x /opt/lampp/lampp && rm /tmp/xampp.run
EXPOSE 80
