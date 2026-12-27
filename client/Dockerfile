# Development image of the client. It runs `next dev`: not for production.
FROM node:24-slim

WORKDIR /frontend

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]
