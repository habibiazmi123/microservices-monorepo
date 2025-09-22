FROM node:22-alpine

WORKDIR /app

# Copy package files
COPY package.json turbo.json ./
COPY apps/user-service/package.json ./apps/user-service/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/messaging/package.json ./packages/messaging/

# Install dependencies
RUN npm install

# Copy source code
COPY apps/user-service ./apps/user-service
COPY packages/shared-types ./packages/shared-types
COPY packages/messaging ./packages/messaging

# Build the application
RUN npm run build

EXPOSE 3001

RUN printf '#!/bin/sh\n\
echo "🔄 Running Prisma generate..."\n\
npx prisma generate --schema=apps/user-service/prisma/schema.prisma\n\
echo "🔄 Running Prisma migrations..."\n\
npx prisma db push --schema=apps/user-service/prisma/schema.prisma\n\
echo "🌱 Running database seed..."\n\
npm run db:seed --workspace=user-service || true\n\
echo "🚀 Starting user service..."\n\
npm run dev --workspace=user-service\n' > /app/start.sh \
&& chmod +x /app/start.sh

CMD ["sh", "/app/start.sh"]