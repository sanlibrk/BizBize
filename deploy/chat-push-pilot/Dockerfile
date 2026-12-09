FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
COPY firebase/functions/package.json firebase/functions/package-lock.json ./firebase/functions/
RUN npm --prefix ./firebase/functions ci --omit=dev --ignore-scripts --no-audit --no-fund \
 && npm cache clean --force

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV GOOGLE_APPLICATION_CREDENTIALS=/run/secrets/firebase-pilot.json
COPY --from=dependencies --chown=node:node /app/firebase/functions /app/firebase/functions
COPY --chown=node:node services/chat-push/*.mjs ./services/chat-push/
COPY --chown=node:node deploy/chat-push-pilot/entrypoint.mjs ./deploy/chat-push-pilot/entrypoint.mjs
USER node
CMD ["node", "deploy/chat-push-pilot/entrypoint.mjs"]
