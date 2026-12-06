import "dotenv/config";
import app from './app.ts';
import logger from './src/logger.ts';

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  logger.info({ port: PORT }, `Server is running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  logger.fatal(err, 'Failed to start server');
  process.exit(1);
});