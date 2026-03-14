import express, { Application } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import healthRouter from '@modules/health/healthRouter';
import userRouter from '@modules/users/userRouter';
import traderRouter from '@modules/traders/traderRouter';
import jobRouter from '@modules/jobs/jobRouter';
import traderJobsRouter from '@modules/jobs/traderJobsRouter';
import messageRouter from '@modules/messaging/messageRouter';
import traderPublicRouter from '@modules/traders/traderPublicRouter';

dotenv.config();

/**
 * Creates and configures the Express application.
 * Separating app creation from server startup allows the app to be imported
 * in tests without binding to a port.
 *
 * Middleware applied:
 * - express.json()  – parses incoming JSON request bodies
 * - cors()          – enables cross-origin requests (all origins in dev)
 *
 * Routers mounted:
 * - /health         – liveness/readiness check
 * - /me             – authenticated user profile
 * - /trader/profile – trader service area and availability
 * - /jobs           – job creation, retrieval, interest and acceptance
 * - /trader/jobs    – trader's job pipeline
 * - /jobs/:id/messages – job chat
 * - /traders          – public trader profiles (no auth)
 */
function createApp(): Application {
  const app = express();

  // Parse incoming JSON bodies
  app.use(express.json());

  // Allow cross-origin requests
  app.use(cors());

  // Mount module routers
  app.use('/health', healthRouter);
  app.use('/me', userRouter);
  app.use('/trader/profile', traderRouter);
  app.use('/jobs', jobRouter);
  app.use('/trader/jobs', traderJobsRouter);
  app.use('/jobs/:id/messages', messageRouter);
  app.use('/traders', traderPublicRouter);

  return app;
}

export default createApp;
