import dotenv from 'dotenv';
import createApp from './app';

dotenv.config();

const PORT = process.env.PORT ?? '3000';

/**
 * Entry point for the API server.
 * Creates the Express application and starts listening on the configured PORT.
 * The app factory is kept separate so tests can import it without starting the server.
 */
async function bootstrap(): Promise<void> {
  const app = createApp();

  app.listen(Number(PORT), () => {
    console.log(`QuickJobs API listening on port ${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
