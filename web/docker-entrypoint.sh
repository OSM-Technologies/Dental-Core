#!/bin/sh
set -e

export NGINX_SERVER_NAME="${NGINX_SERVER_NAME:-_}"

if [ "${NGINX_ENABLE_HTTPS}" = "true" ]; then
  envsubst '$NGINX_SERVER_NAME' < /etc/nginx/templates/nginx.conf.https.template > /etc/nginx/conf.d/default.conf
else
  envsubst '$NGINX_SERVER_NAME' < /etc/nginx/templates/nginx.conf.http.template > /etc/nginx/conf.d/default.conf
fi

exec nginx -g 'daemon off;'
