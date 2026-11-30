import type { Request, Response, NextFunction } from 'express';
import { verifyToken, type TokenPayload } from '../services/auth.ts';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res
      .status(401)
      .json({ error: 'Authorization header missing or malformed' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  if (!token) {
    return res.status(401).json({ error: 'Token missing' });
  }

  try {
    req.user = verifyToken(token, 'access');
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export default authenticate;
