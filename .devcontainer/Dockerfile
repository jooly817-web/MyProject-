FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends mariadb-client curl libonig-dev \
    && docker-php-ext-install mysqli pdo_mysql mbstring \
    && a2enmod rewrite \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html
EXPOSE 80
