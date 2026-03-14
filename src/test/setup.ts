/**
 * Jest global setup file – runs before every test module is loaded.
 *
 * Sets environment variables required by the application so that modules
 * which read from process.env at initialisation time find them already set.
 * Use JWT_SECRET (HS256) so tests can sign tokens without a real OAuth provider.
 */
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.DATABASE_URL = 'postgres://postgres:postgres@localhost:5433/app_dev';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.JWT_SECRET = 'test-secret-key-for-jest-tests-min-32-chars!';
