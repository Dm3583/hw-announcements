import type { Request, Response } from 'express';
import createHttpError from 'http-errors';
import type { Prisma } from '../../generated/prisma/client.ts';
import prisma from '../../prisma/client.ts';
import logger from '../logger.ts';
import {
  ESort,
  type AnnouncementParams,
  type CreateAnnouncementBody,
  type UpdateAnnouncementBody,
  type GetAnnouncementsQuery,
} from '../validators/announcements.validator.ts';
import { uploadPhoto } from '../utils/uploadPhoto.ts';
import { deletePhoto } from '../utils/deletePhoto.ts';

const PER_PAGE = 10;

const announcementResponse = {
  include: {
    user: {
      select: { id: true, username: true, email: true, name: true },
    },
  },
  omit: { userId: true },
} as const;

const findOwnAnnouncement = async (id: number, req: Request) => {
  const announcement = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!announcement) {
    throw createHttpError(404, 'Announcement not found');
  }

  if (announcement.userId !== Number(req.user!.sub)) {
    throw createHttpError(403, 'Access denied');
  }

  return announcement;
};

export const getAnnouncements = async (
  _req: Request,
  res: Response<any, { query: GetAnnouncementsQuery }>,
) => {
  const { search, sort = ESort.newest, page = 1 } = res.locals.query;

  if (page < 1) {
    throw createHttpError(400, 'Page must be greater than or equal to 1');
  }

  const skip = (page - 1) * PER_PAGE;

  const where: Prisma.AnnouncementWhereInput = search
    ? { title: { contains: search, mode: 'insensitive' } }
    : {};

  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy: { createdAt: sort === ESort.oldest ? 'asc' : 'desc' },
      skip,
      take: PER_PAGE,
      ...announcementResponse,
    }),
    prisma.announcement.count({ where }),
  ]);

  res.status(200).json({
    data: announcements,
    pagination: {
      total,
      page,
      totalPages: Math.ceil(total / PER_PAGE),
      perPage: PER_PAGE,
    },
  });
};

export const getAnnouncementById = async (_req: Request, res: Response) => {
  const { id } = res.locals.params as AnnouncementParams;

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    ...announcementResponse,
  });

  if (!announcement) {
    throw createHttpError(404, 'Announcement not found');
  }

  res.status(200).json(announcement);
};

export const createAnnouncement = async (
  req: Request<{}, {}, CreateAnnouncementBody>,
  res: Response,
) => {
  const imageUrl = await uploadPhoto(req.file);
  const { title, description, price, category } = req.body;

  const announcement = await prisma.announcement.create({
    data: {
      title,
      description,
      price,
      category,
      userId: Number(req.user!.sub),
      imageUrl,
    },
    ...announcementResponse,
  });
  logger.info({ announcementId: announcement.id }, 'Announcement created');

  res.status(201).json(announcement);
};

export const updateAnnouncement = async (
  req: Request<{}, {}, UpdateAnnouncementBody>,
  res: Response,
) => {
  const { id } = res.locals.params as AnnouncementParams;

  if (Object.keys(req.body).length === 0 && !req.file) {
    return res.status(422).json({
      error: 'Validation failed',
      details: ['At least one field or photo must be provided'],
    });
  }

  const existing = await findOwnAnnouncement(id, req);

  const imageUrl = await uploadPhoto(req.file);
  const { title, description, price, category } = req.body;

  const announcement = await prisma.announcement.update({
    where: { id },
    data: {
      title,
      description,
      price,
      category,
      ...(imageUrl && { imageUrl }),
    },
    ...announcementResponse,
  });

  // The new photo is saved in the DB, so the old one can be removed from Cloudinary
  if (imageUrl) {
    await deletePhoto(existing.imageUrl);
  }

  res.status(200).json(announcement);
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
  const { id } = res.locals.params as AnnouncementParams;

  const announcement = await findOwnAnnouncement(id, req);

  await prisma.announcement.delete({
    where: { id },
  });

  await deletePhoto(announcement.imageUrl);

  res.status(204).end();
};
