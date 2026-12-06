import bcrypt from 'bcrypt';
import createHttpError from 'http-errors';
import type { Request, Response } from 'express';
import prisma from '../../prisma/client.ts';
import { createTokens, verifyToken } from '../services/auth.ts';
import logger from '../logger.ts';
import type {
  RegisterBody,
  LoginBody,
  RefreshBody,
} from '../validators/auth.validator.ts';

const publicUserSelect = {
  id: true,
  username: true,
  email: true,
  name: true,
} as const;

export const register = async (
  req: Request<{}, {}, RegisterBody>,
  res: Response,
) => {
  const { username, email, password, name } = req.body;

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });

  if (existingUser) {
    throw createHttpError(409, 'Username or email already taken');
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      name,
    },
    select: publicUserSelect,
  });

  const tokens = await createTokens(user.id);

  logger.info({ userId: user.id }, 'User registered');
  res.status(201).json({ user, ...tokens });
};

export const login = async (req: Request<{}, {}, LoginBody>, res: Response) => {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user) {
    throw createHttpError(401, 'Invalid credentials');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw createHttpError(401, 'Invalid credentials');
  }

  const tokens = await createTokens(user.id);

  logger.info({ userId: user.id }, 'User logged in');
  res.status(200).json({
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
    },
    ...tokens,
  });
};

export const refresh = async (
  req: Request<{}, {}, RefreshBody>,
  res: Response,
) => {
  const { refreshToken } = req.body;

  try {
    verifyToken(refreshToken, 'refresh');
  } catch {
    throw createHttpError(401, 'Invalid or expired refresh token');
  }

  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
  });

  if (!storedToken) {
    throw createHttpError(401, 'Invalid or expired refresh token');
  }
  const tokens = await createTokens(storedToken.userId);

  res.status(200).json(tokens);
};

export const logout = async (req: Request, res: Response) => {
  await prisma.refreshToken.deleteMany({
    where: { userId: Number(req.user!.sub) },
  });

  res.status(204).end();
};

export const getMe = async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: Number(req.user!.sub) },
    select: { ...publicUserSelect, createdAt: true },
  });

  if (!user) {
    throw createHttpError(404, 'User not found');
  }

  res.json(user);
};
