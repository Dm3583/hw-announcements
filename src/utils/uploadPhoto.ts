import { unlink } from 'node:fs/promises';
import createHttpError from 'http-errors';
import cloudinary from './cloudinary.ts';
import logger from '../logger.ts';

const CLOUDINARY_FOLDER = 'announcements';

export const uploadPhoto = async (
  file: Express.Multer.File | undefined,
): Promise<string | null> => {
  if (!file) {
    return null;
  }

  try {
    const { secure_url } = await cloudinary.uploader.upload(file.path, {
      folder: CLOUDINARY_FOLDER,
    });

    logger.info({ imageUrl: secure_url }, 'Photo uploaded to Cloudinary');

    return secure_url;
  } catch (err: any) {
    // Cloudinary rejects files that are not real images (e.g. a .txt sent as image/png)
    if (err?.http_code === 400) {
      throw createHttpError(400, 'Invalid image file');
    }
    throw err;
  } finally {
    await unlink(file.path).catch((err) =>
      logger.warn({ err, path: file.path }, 'Failed to delete temp file'),
    );
  }
};
