FROM node:22-alpine AS base

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src

FROM base AS test

COPY tests ./tests

CMD ["node", "--test", "tests/*.test.js"]

FROM node:22-alpine AS runtime

WORKDIR /app

# Hardening: el contenedor de produccion solo ejecuta `node`; eliminar npm/yarn reduce superficie de ataque y CVEs heredados.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx \
    /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/src ./src

USER node

EXPOSE 8002

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8002/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/index.js"]
