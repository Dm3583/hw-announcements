import type { Prisma } from '../../generated/prisma/client.ts';
import type { Request, Response } from 'express';
import createHttpError from 'http-errors';
import prisma from '../../prisma/client.ts';
import {
  ESort,
  type AnnouncementParams,
  type CreateAnnouncementBody,
  type UpdateAnnouncementBody,
  type GetAnnouncementsQuery,
} from '../validators/announcements.validator.ts';

const PER_PAGE = 10;

const includeAuthor = {
  user: {
    select: { id: true, username: true, email: true, name: true },
  },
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
      include: includeAuthor,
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
    include: includeAuthor,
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
  const { title, description, price, category } = req.body;

  const announcement = await prisma.announcement.create({
    data: {
      title,
      description,
      price,
      category,
      userId: Number(req.user!.sub),
    },
    include: includeAuthor,
  });

  res.status(201).json(announcement);
};

export const updateAnnouncement = async (
  req: Request<{}, {}, UpdateAnnouncementBody>,
  res: Response,
) => {
  const { id } = res.locals.params as AnnouncementParams;

  await findOwnAnnouncement(id, req);

  const { title, description, price, category } = req.body;

  const announcement = await prisma.announcement.update({
    where: { id },
    data: { title, description, price, category },
    include: includeAuthor,
  });

  res.status(200).json(announcement);
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
  const { id } = res.locals.params as AnnouncementParams;

  await findOwnAnnouncement(id, req);

  await prisma.announcement.delete({
    where: { id },
  });

  res.status(204).end();
};
