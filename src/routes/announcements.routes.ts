import express from 'express';
import {
  getAnnouncements,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcements.controller.ts';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../middleware/validate.ts';
import { upload, cleanupUpload } from '../middleware/upload.ts';
import authenticate from '../middleware/authenticate.ts';
import {
  CreateAnnouncementSchema,
  UpdateAnnouncementSchema,
  AnnouncementParamsSchema,
  GetAnnouncementsQuerySchema,
} from '../validators/announcements.validator.ts';

const announcementsRouter = express.Router();

announcementsRouter.get(
  '/',
  validateQuery(GetAnnouncementsQuerySchema),
  getAnnouncements,
);
announcementsRouter.get(
  '/:id',
  validateParams(AnnouncementParamsSchema),
  getAnnouncementById,
);
announcementsRouter.post(
  '/',
  authenticate,
  cleanupUpload,
  upload.single('photo'),
  validateBody(CreateAnnouncementSchema),
  createAnnouncement,
);
announcementsRouter.patch(
  '/:id',
  authenticate,
  cleanupUpload,
  upload.single('photo'),
  validateParams(AnnouncementParamsSchema),
  validateBody(UpdateAnnouncementSchema),
  updateAnnouncement,
);
announcementsRouter.delete(
  '/:id',
  authenticate,
  validateParams(AnnouncementParamsSchema),
  deleteAnnouncement,
);

export default announcementsRouter;
