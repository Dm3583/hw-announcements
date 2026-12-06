import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import createHttpError from 'http-errors';
import { pinoHttp } from 'pino-http';
import multer from 'multer';

import authRouter from './src/routes/auth.routes.ts';
import announcementsRouter from './src/routes/announcements.routes.ts';
import { generateOpenApiDocument } from './src/openapi.ts';
import logger from './src/logger.ts';
import { MAX_FILE_SIZE_MB } from './src/middleware/upload.ts';

const allowedOrigins =
  process.env.ALLOWED_ORIGINS?.split(',')
    .map((o) => o.trim())
    .filter(Boolean) || [];

const app = express();

app.use(pinoHttp({ logger }));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin))
        return callback(null, true);
      callback(createHttpError(403, 'Not allowed by CORS'));
    },
    credentials: true,
  }),
);
app.use(
  helmet({
    contentSecurityPolicy: false,
  }),
);

app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRouter);
app.use('/announcements', announcementsRouter);

const openApiDocument = generateOpenApiDocument();
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  logger.error(err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Validation failed',
      details: {
        body: ['Invalid JSON format in request body'],
      },
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File is too large, max size is ${MAX_FILE_SIZE_MB} MB`
        : err.message;
    return res.status(400).json({ error: message });
  }

  if (err.status && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Resource not found' });
  }

  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'Unique constraint violation' });
  }

  if (err.code === 'P2003') {
    return res.status(400).json({ error: 'Foreign key constraint failed' });
  }

  res.status(500).json({ error: 'Internal server error' });
});

export default app;
