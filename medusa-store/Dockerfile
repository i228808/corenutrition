FROM node:20-alpine

WORKDIR /app/medusa

COPY package.json pnpm-lock.yaml ./

RUN npm install -g pnpm
RUN pnpm install

COPY . .

RUN pnpm run build

EXPOSE 9000

CMD ["pnpm", "run", "start"]
