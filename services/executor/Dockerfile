FROM node:20-bookworm-slim AS build

WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --no-audit --no-fund
COPY src ./src
COPY test ./test
RUN npx tsc -p tsconfig.json


FROM node:20-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y --no-install-recommends \
      time \
      ca-certificates \
      python3 \
      gcc \
      g++ \
      libc6-dev \
      default-jdk-headless \
      golang-go \
      ruby \
      php-cli \
      bash \
      util-linux \
      rustc \
      mono-mcs \
      r-base-core \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g esbuild@0.23.1 --no-audit --no-fund \
    && npm cache clean --force

RUN useradd --create-home --shell /usr/sbin/nologin runner

WORKDIR /app
COPY --from=build /app/dist ./dist
COPY package.json ./

ENV NODE_ENV=production \
    PORT=8080 \
    MAX_CONCURRENCY=2 \
    EXECUTOR_RUN_AS=runner \
    GOFLAGS=-mod=mod \
    GOTOOLCHAIN=local

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get({host:'127.0.0.1',port:process.env.PORT||8080,path:'/health'},r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"

CMD ["node", "dist/src/server.js"]
