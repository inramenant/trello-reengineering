# syntax=docker/dockerfile:1
# ---- build stage --------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Rollback lever: docker build --build-arg VITE_PERSISTENCE=off .
ARG VITE_PERSISTENCE=on
ENV VITE_PERSISTENCE=$VITE_PERSISTENCE
RUN npm run build

# ---- runtime stage: static files only, non-root nginx ------------------------
FROM nginxinc/nginx-unprivileged:1.27-alpine
LABEL org.opencontainers.image.title="trello-boards" \
      org.opencontainers.image.description="Reengineered Kanban board SPA"
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY deploy/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
