import { describe, it, expect, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import prisma from '../prisma/client.ts';
import {
  ACCESS_TOKEN_LIFETIME,
  REFRESH_TOKEN_LIFETIME,
} from '../src/constants/time.ts';

import { createTokens } from '../src/services/auth.ts';

const testUser = {
  username: 'test_user',
  name: 'Test User',
  email: 'test@gmail.com',
  password: '12345678',
};

const INVALID_USER_ID = -1;

describe('test createTokens function', () => {
  let userId: number;

  beforeEach(async () => {
    const user = await prisma.user.create({
      data: {
        ...testUser,
        password: 'some_hashed_password',
      },
    });
    userId = user.id;
  });

  it('should create valid access and refresh tokens with valid input data', async () => {
    const { accessToken, refreshToken } = await createTokens(userId);

    const payloadAccess = jwt.verify(
      accessToken,
      process.env.JWT_SECRET!,
    ) as jwt.JwtPayload;
    const payloadRefresh = jwt.verify(
      refreshToken,
      process.env.JWT_SECRET!,
    ) as jwt.JwtPayload;

    expect(typeof accessToken).toBe('string');
    expect(typeof refreshToken).toBe('string');

    expect(payloadAccess).toMatchObject({
      sub: String(userId),
      type: 'access',
    });
    expect(payloadRefresh).toMatchObject({
      sub: String(userId),
      type: 'refresh',
    });

    expect(payloadAccess.exp! - payloadAccess.iat!).toBe(
      ACCESS_TOKEN_LIFETIME / 1000,
    );
    expect(payloadRefresh.exp! - payloadRefresh.iat!).toBe(
      REFRESH_TOKEN_LIFETIME / 1000,
    );
  });

  it('should save refresh token in the database', async () => {
    const { refreshToken } = await createTokens(userId);
    const savedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
    });
    expect(savedToken).not.toBeNull();
    expect(savedToken?.token).toBe(refreshToken);
    expect(savedToken?.userId).toBe(userId);
  });

  it('should replace refresh token with the new one if it already exists', async () => {
    const { refreshToken: oldToken } = await createTokens(userId);
    const { refreshToken: newToken } = await createTokens(userId);

    expect(newToken).not.toBe(oldToken);

    const savedToken = await prisma.refreshToken.findUnique({
      where: { token: newToken },
    });

    expect(savedToken).not.toBeNull();
    expect(savedToken?.token).toBe(newToken);
    expect(savedToken?.userId).toBe(userId);
    expect(await prisma.refreshToken.count({ where: { userId } })).toBe(1);

    const oldSavedToken = await prisma.refreshToken.findUnique({
      where: { token: oldToken },
    });
    expect(oldSavedToken).toBeNull();
  });

  it('should throw if user does not exist', async () => {
    await expect(createTokens(INVALID_USER_ID)).rejects.toThrow();
  });
});
