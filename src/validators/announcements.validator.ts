import { z } from 'zod';
import { registry } from '../openapi.ts';
import { ECategory } from '../../generated/prisma/enums.ts';

export const ESort = {
  newest: 'newest',
  oldest: 'oldest',
} as const;

export type ESort = (typeof ESort)[keyof typeof ESort];

const MAX_INT_32 = 2_147_483_647;

export const AnnouncementParamsSchema = registry.register(
  'AnnouncementParams',
  z.object({
    id: z.coerce.number().int().positive().max(MAX_INT_32),
  }),
);

export const CreateAnnouncementSchema = registry.register(
  'CreateAnnouncement',
  z.object({
    title: z.string().trim().min(5).max(50),
    description: z.string().trim().min(10),
    price: z.coerce.number().positive(),
    category: z.enum(ECategory),
  }),
);

export const UpdateAnnouncementSchema = registry.register(
  'UpdateAnnouncement',
  CreateAnnouncementSchema.partial(),
);

const photoField = z.string().optional().openapi({
  type: 'string',
  format: 'binary',
  description: 'Announcement photo (jpg, png, webp, max 5 MB)',
});

const CreateAnnouncementFormSchema = registry.register(
  'CreateAnnouncementForm',
  z.object({ ...CreateAnnouncementSchema.shape, photo: photoField }),
);

const UpdateAnnouncementFormSchema = registry.register(
  'UpdateAnnouncementForm',
  z.object({ ...UpdateAnnouncementSchema.shape, photo: photoField }),
);

export const GetAnnouncementsQuerySchema = registry.register(
  'GetAnnouncementsQuery',
  z.object({
    search: z.string().trim().optional(),
    sort: z.enum(ESort).default(ESort.newest),
    page: z.coerce.number().int().positive().default(1),
  }),
);

export type AnnouncementParams = z.infer<typeof AnnouncementParamsSchema>;
export type CreateAnnouncementBody = z.infer<typeof CreateAnnouncementSchema>;
export type UpdateAnnouncementBody = z.infer<typeof UpdateAnnouncementSchema>;
export type GetAnnouncementsQuery = z.infer<typeof GetAnnouncementsQuerySchema>;

registry.registerPath({
  method: 'get',
  path: '/announcements',
  tags: ['Announcements'],
  summary: 'Get announcements with pagination, search and sorting',
  request: {
    query: GetAnnouncementsQuerySchema,
  },
  responses: {
    200: { description: 'List of announcements with pagination metadata' },
    422: { description: 'Validation error' },
  },
});

registry.registerPath({
  method: 'get',
  path: '/announcements/{id}',
  tags: ['Announcements'],
  summary: 'Get announcement by ID',
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    200: { description: 'Announcement with author data' },
    404: { description: 'Announcement not found' },
    422: { description: 'Validation error' },
  },
});

registry.registerPath({
  method: 'post',
  path: '/announcements',
  tags: ['Announcements'],
  summary: 'Create announcement (optionally with a photo)',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      required: true,
      content: {
        'multipart/form-data': { schema: CreateAnnouncementFormSchema },
        'application/json': { schema: CreateAnnouncementSchema },
      },
    },
  },
  responses: {
    201: { description: 'Announcement created successfully' },
    400: { description: 'Invalid file type or file too large' },
    401: { description: 'Unauthorized' },
    422: { description: 'Validation error' },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/announcements/{id}',
  tags: ['Announcements'],
  summary: 'Partially update own announcement (fields and/or photo)',
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
    body: {
      required: true,
      content: {
        'multipart/form-data': { schema: UpdateAnnouncementFormSchema },
        'application/json': { schema: UpdateAnnouncementSchema },
      },
    },
  },
  responses: {
    200: { description: 'Announcement updated successfully' },
    400: { description: 'Invalid file type or file too large' },
    401: { description: 'Unauthorized' },
    403: { description: 'Access denied' },
    404: { description: 'Announcement not found' },
    422: { description: 'Validation error' },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/announcements/{id}',
  tags: ['Announcements'],
  summary: 'Delete own announcement',
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    204: { description: 'Announcement deleted successfully' },
    401: { description: 'Unauthorized' },
    403: { description: 'Access denied' },
    404: { description: 'Announcement not found' },
  },
});
