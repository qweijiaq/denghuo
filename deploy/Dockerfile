FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4174 LAMP_DIR=/data
RUN mkdir -p /data && chown node:node /data && chmod 700 /data
COPY server/ server/
COPY dist/ dist/
USER node
CMD ["node","server/start.mjs"]
