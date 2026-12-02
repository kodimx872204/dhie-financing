# Static site served by nginx. Build: docker build -t dhie-financing .  Run: docker run -p 8080:80 dhie-financing
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY public/ /usr/share/nginx/html/
EXPOSE 80
HEALTHCHECK CMD wget -qO- http://localhost/ >/dev/null || exit 1
