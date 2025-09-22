import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createUserRoutes } from './presentation/routes/userRoutes';
import { messageBroker } from '@monorepo/messaging';
import { PrismaUserRepository } from './infrastructure/repositories/PrismaUserRepository';
import prisma from './infrastructure/database/prisma';
import morgan from 'morgan';
import { morganFormat, stream } from './infrastructure/morganWinston';
import logger from './infrastructure/logger';

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use(morgan(morganFormat, {stream}))

// Initialize repositories
const userRepository = new PrismaUserRepository();

// Routes
app.use('/api', createUserRoutes(userRepository));

// Health check
app.get('/health', async (req, res) => {
  try {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: 'ok', service: 'user-service lah', database: 'connected' });
  } catch (error) {
    res.status(503).json({
      status: error,
      service: 'user-service',
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Unknown error'
    })
  }
});

async function startServer() {
  await messageBroker.connect(process.env.RABBITMQ_URL);

  const MAX_RETRIES = 5;

  // Retry Prisma (PostgreSQL)
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      await prisma.$connect();
      console.log('✅ Connected to PostgreSQL');
      break;
    } catch (error) {
      console.log(`⏳ PostgreSQL attempt ${i + 1}/${MAX_RETRIES} failed:`, error);
      if (i === MAX_RETRIES - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  // Start server
  app.listen(port, () => {
    console.log(`🚀 User service running on port ${port}`);
  });
}

process.on('SIGINT', async () => {
  logger.info('🔌 Shutting down gracefully...');
  await prisma.$disconnect();
  await messageBroker.close();
  process.exit(0)
})

startServer().catch((error) => {
  logger.error('❌ Failed to start server after retries:', error);
  process.exit(1);
});