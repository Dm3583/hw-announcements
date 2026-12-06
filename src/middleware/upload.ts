import multer from 'multer';
import type { Request, Response, NextFunction } from 'express';
import { unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import createHttpError from 'http-errors';

export const MAX_FILE_SIZE_MB = 5;

const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads/',
    filename: (_req, file, callback) => {
      const filename = `${randomUUID()}_${file.originalname}`;
      callback(null, filename);
    },
  }),
  limits: {
    fileSize: 1024 * 1024 * MAX_FILE_SIZE_MB,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return callback(
        createHttpError(400, 'Allow only .jpg, .jpeg, .png and .webp types'),
      );
    }
    callback(null, true);
  },
});

export const cleanupUpload = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  res.on('close', () => {
    if (req.file) unlink(req.file.path).catch(() => {});
  });
  next();
};
