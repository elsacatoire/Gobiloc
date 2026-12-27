# Two images of the client:
#   dev         `next dev`, used by compose.yaml.
#   production  the standalone build run by Node, non-root user. The default target.

FROM node:24-slim AS deps

WORKDIR /frontend

COPY package.json package-lock.json ./
RUN npm ci


FROM deps AS dev

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]


FROM deps AS build

# Next.js writes this address into the JavaScript bundle: it is fixed when the image is built.
ARG NEXT_PUBLIC_API_URL
RUN test -n "$NEXT_PUBLIC_API_URL" || (echo "Set --build-arg NEXT_PUBLIC_API_URL=https://<api host>" && exit 1)
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_TELEMETRY_DISABLED=1

COPY . .
RUN npm run build


FROM node:24-slim AS production

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

WORKDIR /frontend

# The standalone build holds the server and only the packages it needs.
COPY --from=build --chown=node:node /frontend/.next/standalone ./
COPY --from=build --chown=node:node /frontend/.next/static ./.next/static
COPY --from=build --chown=node:node /frontend/public ./public

USER node

EXPOSE 3000

CMD ["node", "server.js"]
