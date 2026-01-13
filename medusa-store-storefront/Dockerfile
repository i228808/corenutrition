FROM node:20-alpine

WORKDIR /app/storefront

COPY package.json pnpm-lock.yaml ./

RUN npm install -g pnpm
RUN pnpm install

COPY . .

RUN pnpm run build

EXPOSE 8000

CMD ["pnpm", "run", "start"]
