FROM node:22-alpine
WORKDIR /app
COPY public ./public
COPY server.mjs ./
USER node
ENV PORT=8080
CMD ["node","server.mjs"]
