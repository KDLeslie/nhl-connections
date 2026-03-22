FROM node:20.20.1-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
COPY scripts/install-git-hooks.mjs ./scripts/install-git-hooks.mjs

RUN npm ci --omit=dev --workspace backend --include-workspace-root=false

COPY backend ./backend

EXPOSE 3100

CMD ["npm", "run", "start", "-w", "backend"]
