FROM mcr.microsoft.com/devcontainers/base:ubuntu-24.04
USER root
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends apache2 mariadb-server php libapache2-mod-php php-mysql php-mbstring php-cli curl && a2enmod rewrite env && rm -rf /var/lib/apt/lists/*
EXPOSE 80
