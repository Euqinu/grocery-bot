FROM node:22-slim

WORKDIR /app

RUN apt-get update -qq && \
    apt-get install -y --no-install-recommends python3 make g++ && \
    rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY tsconfig.json ./
COPY src ./src

RUN mkdir -p /data

ENV NODE_ENV=production
ENV DB_PATH=/data/grocery.db

CMD ["node", "--import", "tsx", "src/index.ts"]