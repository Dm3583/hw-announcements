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
import authenticate from '../middleware/authenticate.ts';
import {
  CreateAnnouncementSchema,
  UpdateAnnouncementSchema,
  AnnouncementParamsSchema,
  GetAnnouncementsQuerySchema,
} from '../validators/announcements.validator.ts';

const announcementsRouter = express.Router();

announcementsRouter.get(
  '/announcements',
  validateQuery(GetAnnouncementsQuerySchema),
  getAnnouncements,
);
announcementsRouter.get(
  '/announcements/:id',
  validateParams(AnnouncementParamsSchema),
  getAnnouncementById,
);
announcementsRouter.post(
  '/announcements',
  authenticate,
  validateBody(CreateAnnouncementSchema),
  createAnnouncement,
);
announcementsRouter.patch(
  '/announcements/:id',
  authenticate,
  validateParams(AnnouncementParamsSchema),
  validateBody(UpdateAnnouncementSchema),
  updateAnnouncement,
);
announcementsRouter.delete(
  '/announcements/:id',
  authenticate,
  validateParams(AnnouncementParamsSchema),
  deleteAnnouncement,
);

export default announcementsRouter;
