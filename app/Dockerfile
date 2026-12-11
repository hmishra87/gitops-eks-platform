FROM node:22-alpine
LABEL org.opencontainers.image.source=https://github.com/hmishra87/gitops-eks-platform
# npm is not needed at runtime; removing it shrinks the attack surface
RUN apk upgrade --no-cache && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
WORKDIR /app
COPY server.js .
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
USER 1000
EXPOSE 8080
CMD ["node", "server.js"]
