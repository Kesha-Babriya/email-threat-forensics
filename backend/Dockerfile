FROM node:20-bookworm-slim

# Install Python 3 for backend/ai_engine.py (stdlib only, no pip packages required)
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install production Node.js dependencies
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy backend application source (Windows python_runtime excluded via .dockerignore)
COPY ai_engine.py ./
COPY src ./src

ENV NODE_ENV=production
ENV PORT=5000
ENV PYTHON_BIN=python3

USER node

EXPOSE 5000

CMD ["node", "src/server.js"]
