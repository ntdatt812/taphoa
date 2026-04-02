import request from 'supertest';
import { createTestApp, closeTestApp, getApp, getPrisma } from './helpers';

describe('Auth (e2e)', () => {
  let server: any;
  let accessToken: string;
  let refreshToken: string;

  beforeAll(async () => {
    await createTestApp();
    server = getApp().getHttpServer();

    // Seed owner user
    const bcrypt = await import('bcrypt');
    const hashed = await bcrypt.hash('Test1234!', 10);
    const prisma = getPrisma();
    await prisma.user.upsert({
      where: { email: 'auth-test@test.com' },
      update: {},
      create: {
        email: 'auth-test@test.com',
        passwordHash: hashed,
        fullName: 'Auth Test User',
        role: 'OWNER',
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({ email: 'auth-test@test.com', password: 'Test1234!' });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
      expect(typeof res.body.data.accessToken).toBe('string');

      // Save for later tests
      accessToken = res.body.data.accessToken;
      refreshToken = res.body.data.refreshToken;
    });

    it('should reject invalid password', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({ email: 'auth-test@test.com', password: 'WrongPass!' });

      expect(res.status).toBe(401);
    });

    it('should reject non-existent user', async () => {
      const res = await request(server)
        .post('/api/auth/login')
        .send({ email: 'nobody@test.com', password: 'Test1234!' });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('should refresh tokens with valid refresh token', async () => {
      const res = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
      // New tokens should be different
      expect(res.body.data.refreshToken).not.toBe(refreshToken);

      // Update tokens for next tests
      accessToken = res.body.data.accessToken;
      refreshToken = res.body.data.refreshToken;
    });

    it('should reject invalid refresh token', async () => {
      const res = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-token-here' });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user profile', async () => {
      const res = await request(server)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('email', 'auth-test@test.com');
      expect(res.body.data).toHaveProperty('role', 'OWNER');
    });

    it('should reject request without token', async () => {
      const res = await request(server).get('/api/auth/me');

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout and invalidate refresh tokens', async () => {
      // Logout
      const logoutRes = await request(server)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(logoutRes.status).toBe(200);

      // Old refresh token should no longer work
      const refreshRes = await request(server)
        .post('/api/auth/refresh')
        .send({ refreshToken });

      expect(refreshRes.status).toBeGreaterThanOrEqual(400);
    });
  });
});
