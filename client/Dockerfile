# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
# The nginx image renders /etc/nginx/templates/*.template into conf.d at start,
# filling in environment variables. Defaults suit Docker Compose; Render overrides them.
ENV PORT=80
ENV API_UPSTREAM=http://api:4000
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
