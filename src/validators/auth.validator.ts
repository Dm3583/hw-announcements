import { z } from 'zod';
import { registry } from '../openapi.ts';

export const RegisterSchema = registry.register(
  'Register',
  z.object({
    username: z.string().min(3).max(30),
    email: z.email(),
    password: z.string().min(6),
    name: z.string().min(2).max(100),
  }),
);

export const LoginSchema = registry.register(
  'Login',
  z.object({
    username: z.string().min(1),
    password: z.string().min(1),
  }),
);

export const RefreshSchema = registry.register(
  'Refresh',
  z.object({
    refreshToken: z.string().min(1),
  }),
);

export type RegisterBody = z.infer<typeof RegisterSchema>;
export type LoginBody = z.infer<typeof LoginSchema>;
export type RefreshBody = z.infer<typeof RefreshSchema>;

registry.registerPath({
  method: 'post',
  path: '/api/auth/register',
  tags: ['Auth'],
  summary: 'Register a new user',
  request: {
    body: {
      content: {
        'application/json': {
          schema: RegisterSchema,
        },
      },
    },
  },
  responses: {
    201: { description: 'User registered successfully' },
    409: { description: 'Username or email already taken' },
    422: { description: 'Validation error' },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/login',
  tags: ['Auth'],
  summary: 'Login user',
  request: {
    body: {
      content: {
        'application/json': { schema: LoginSchema },
      },
    },
  },
  responses: {
    200: { description: 'Login successful' },
    401: { description: 'Invalid credentials' },
    422: { description: 'Validation error' },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/refresh',
  tags: ['Auth'],
  summary: 'Refresh token pair',
  request: {
    body: {
      content: {
        'application/json': { schema: RefreshSchema },
      },
    },
  },
  responses: {
    200: { description: 'Tokens refreshed successfully' },
    401: { description: 'Invalid or expired refresh token' },
    422: { description: 'Validation error' },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/logout',
  tags: ['Auth'],
  summary: 'Logout user',
  security: [{ bearerAuth: [] }],
  responses: {
    204: { description: 'Logged out successfully' },
    401: { description: 'Unauthorized' },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/auth/me',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  summary: 'Get current user info',
  responses: {
    200: { description: 'Current user info retrieved successfully' },
    401: { description: 'Unauthorized' },
  },
});
