FROM node:22-alpine AS builder

ARG VITE_API_URL=/graphql
ARG VITE_PUBLIC_SITE_URL=http://localhost:5173
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_PUBLIC_SITE_URL=$VITE_PUBLIC_SITE_URL

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

# nginx-unprivileged runs the master process as the nginx user (non-root).
# Ports 80/443 are bound via the NET_BIND_SERVICE capability granted in
# docker-compose.prod.yml, so no privileged root process is required.
FROM nginxinc/nginx-unprivileged:alpine AS production

ENV NGINX_SERVER_NAME=_
ENV NGINX_ENABLE_HTTPS=false

COPY nginx.conf.http.template nginx.conf.https.template /etc/nginx/templates/
COPY --chmod=755 docker-entrypoint.sh /etc/nginx/docker-entrypoint.sh

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
EXPOSE 443

ENTRYPOINT ["/etc/nginx/docker-entrypoint.sh"]
