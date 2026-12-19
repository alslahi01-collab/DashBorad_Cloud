# Full mode: static app + Node proxy (/api/proxy) for remote sources (KoboToolbox, URLs).
# GitHub Pages cannot run the proxy, so deploy this image to a Node host (Render, Railway, Fly.io, a VPS).
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
