import jwt from "jsonwebtoken";
import crypto from "crypto";
import prisma from "../../prisma/client.ts";
import {
  ACCESS_TOKEN_LIFETIME,
  REFRESH_TOKEN_LIFETIME,
} from "../constants/time.ts";

export type TokenType = "access" | "refresh";

export interface TokenPayload extends jwt.JwtPayload {
  sub: string;
  type: TokenType;
}

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return secret;
};

const signToken = (userId: number, type: TokenType, lifetimeMs: number) =>
  jwt.sign({ type }, getSecret(), {
    subject: String(userId),
    expiresIn: lifetimeMs / 1000,
    jwtid: crypto.randomUUID(),
  });

export const verifyToken = (token: string, type: TokenType): TokenPayload => {
  const payload = jwt.verify(token, getSecret());

  if (typeof payload === "string" || payload.type !== type || !payload.sub) {
    throw new jwt.JsonWebTokenError("Invalid token type");
  }

  return payload as TokenPayload;
};

export const createTokens = async (userId: number) => {
  const accessToken = signToken(userId, "access", ACCESS_TOKEN_LIFETIME);
  const refreshToken = signToken(userId, "refresh", REFRESH_TOKEN_LIFETIME);

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({ where: { userId } }),
    prisma.refreshToken.create({
      data: {
        userId,
        token: refreshToken,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_LIFETIME),
      },
    }),
  ]);

  return { accessToken, refreshToken };
};
