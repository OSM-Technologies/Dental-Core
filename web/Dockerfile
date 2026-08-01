FROM node:22-alpine AS builder

ARG VITE_API_URL=/graphql
ENV VITE_API_URL=$VITE_API_URL

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

FROM nginx:alpine AS production

ENV NGINX_SERVER_NAME=_
ENV NGINX_ENABLE_HTTPS=false

COPY nginx.conf.http.template nginx.conf.https.template /etc/nginx/templates/
COPY docker-entrypoint.sh /etc/nginx/docker-entrypoint.sh

RUN chmod +x /etc/nginx/docker-entrypoint.sh

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
EXPOSE 443

ENTRYPOINT ["/etc/nginx/docker-entrypoint.sh"]
