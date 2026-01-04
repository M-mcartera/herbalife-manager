FROM node:20-alpine

WORKDIR /app

# Install dependencies
RUN apk add --no-cache libc6-compat openssl openssl-dev

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm ci

# Copy all files
COPY . .

# Copy and make entrypoint executable
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

# Generate Prisma Client
RUN npx prisma generate

# Build Next.js
RUN npm run build

# Create directory for database
RUN mkdir -p /app/prisma/data

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"
ENV DATABASE_URL="file:/app/prisma/data/dev.db"
ENV NODE_ENV production

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["npm", "start"]

