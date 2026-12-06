import cloudinary from './cloudinary.ts';
import logger from '../logger.ts';

/**
 * Extracts the Cloudinary public_id from a secure_url, e.g.
 * https://res.cloudinary.com/<cloud>/image/upload/v1712345678/announcements/abc123.jpg
 * -> announcements/abc123
 */
const getPublicId = (imageUrl: string): string | null => {
  const [, path] = imageUrl.split('/upload/');
  if (!path) {
    return null;
  }

  return path.replace(/^v\d+\//, '').replace(/\.[^/.]+$/, '');
};

/**
 * Deletes a photo from Cloudinary. Never throws: a failed cleanup
 * must not break the request, it is only logged.
 */
export const deletePhoto = async (
  imageUrl: string | null | undefined,
): Promise<void> => {
  if (!imageUrl) {
    return;
  }

  const publicId = getPublicId(imageUrl);
  if (!publicId) {
    logger.warn({ imageUrl }, 'Cannot get Cloudinary public_id from URL');
    return;
  }

  try {
    const { result } = await cloudinary.uploader.destroy(publicId);
    logger.info({ publicId, result }, 'Photo deleted from Cloudinary');
  } catch (err) {
    logger.warn({ err, publicId }, 'Failed to delete photo from Cloudinary');
  }
};
