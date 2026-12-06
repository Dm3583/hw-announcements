import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';

import app from '../app.ts';

import prisma from '../prisma/client.ts';

enum ERoutes {
  REGISTER = '/auth/register',
  LOGIN = '/auth/login',
}

const testUser = {
  username: 'test_user',
  name: 'Test User',
  email: 'test@gmail.com',
  password: '12345678',
};

const testUserInvalid = {
  username: 'ok',
  email: 'invalid-email',
  password: '123',
  name: '',
};
describe('Auth API', () => {
  describe(`POST ${ERoutes.REGISTER}`, () => {
    it('should register new user with valid data', async () => {
      const response = await request(app).post(ERoutes.REGISTER).send(testUser);

      expect(response.status).toBe(201);
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user.username).toBe(testUser.username);
      expect(response.body.user.name).toBe(testUser.name);
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user).not.toHaveProperty('password');

      const user = await prisma.user.findUniqueOrThrow({
        where: {
          email: testUser.email,
        },
      });
      expect(user.id).toBe(response.body.user.id);

      expect(await bcrypt.compare(testUser.password, user.password)).toBe(true);
    });

    it('should return 409, if username is already taken', async () => {
      await prisma.user.create({
        data: {
          ...testUser,
          password: await bcrypt.hash(testUser.password, 10),
        },
      });

      const response = await request(app).post(ERoutes.REGISTER).send(testUser);
      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 422, if registration data is invalid', async () => {
      const response = await request(app)
        .post(ERoutes.REGISTER)
        .send(testUserInvalid);

      expect(response.status).toBe(422);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('details');
    });
  });

  describe(`POST ${ERoutes.LOGIN}`, () => {
    beforeEach(async () => {
      await prisma.user.create({
        data: {
          ...testUser,
          password: await bcrypt.hash(testUser.password, 10),
        },
      });
    });

    it('should return tokens for valid credentials', async () => {
      const response = await request(app).post(ERoutes.LOGIN).send({
        username: testUser.username,
        password: testUser.password,
      });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.username).toBe(testUser.username);
    });

    it('should return 401 for incorrect password', async () => {
      const response = await request(app).post(ERoutes.LOGIN).send({
        username: testUser.username,
        password: 'wrong_password',
      });

      expect(response.status).toBe(401);
    });

    it('should return 401 for non-existent user', async () => {
      const response = await request(app).post(ERoutes.LOGIN).send({
        username: 'nonexistent',
        password: 'secret123',
      });

      expect(response.status).toBe(401);
    });
  });
});
