import "dotenv/config";
import pino from 'pino';

const env = process.env.NODE_ENV;
const isProd = env === 'production';

const logger = pino({
  level: env === 'test' ? 'silent' : isProd ? 'info' : 'debug',
  redact: ['req.headers.authorization', 'req.headers.cookie'],
  ...(!isProd && {
    transport: {
      target: 'pino-pretty',
    },
  }),
})

export default logger;