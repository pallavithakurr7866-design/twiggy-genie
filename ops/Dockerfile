# One image recipe for every Node service: docker build --build-arg SERVICE=catalog
FROM node:26-slim AS build
RUN npm install --global pnpm@12.30.1
WORKDIR /repo
COPY . .
ARG SERVICE
RUN pnpm install --frozen-lockfile --filter "@twiggy/${SERVICE}..." \
 && pnpm --filter "@twiggy/${SERVICE}..." run build \
 && pnpm --filter "@twiggy/${SERVICE}" deploy --legacy --prod /out \
 && cp -r dataset /out/dataset

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out /app
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
