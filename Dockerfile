FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node services services
COPY --chown=node:node web web
RUN mkdir data && chown node:node data
USER node
CMD ["node","services/gateway.cjs"]
