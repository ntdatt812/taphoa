import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

let app: INestApplication;
let prisma: PrismaService;

export async function createTestApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = moduleFixture.createNestApplication();

  app.setGlobalPrefix('api', { exclude: ['health'] });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.init();

  prisma = app.get(PrismaService);

  return app;
}

export function getApp(): INestApplication {
  return app;
}

export function getPrisma(): PrismaService {
  return prisma;
}

export async function closeTestApp(): Promise<void> {
  if (app) {
    await app.close();
  }
}

/**
 * Login as owner and return access token.
 * Creates the owner user if it doesn't exist.
 */
export async function loginAsOwner(): Promise<string> {
  const server = app.getHttpServer();

  // Try login first
  const loginRes = await request(server)
    .post('/api/auth/login')
    .send({ email: 'owner@test.com', password: 'Test1234!' });

  if (loginRes.status === 201 || loginRes.status === 200) {
    return loginRes.body.data?.accessToken ?? loginRes.body.accessToken;
  }

  // If login fails, create user via Prisma directly
  const bcrypt = await import('bcrypt');
  const hashed = await bcrypt.hash('Test1234!', 10);

  await prisma.user.upsert({
    where: { email: 'owner@test.com' },
    update: {},
    create: {
      email: 'owner@test.com',
      passwordHash: hashed,
      fullName: 'Test Owner',
      role: 'OWNER',
      isActive: true,
    },
  });

  const res = await request(server)
    .post('/api/auth/login')
    .send({ email: 'owner@test.com', password: 'Test1234!' });

  return res.body.data?.accessToken ?? res.body.accessToken;
}

/**
 * Create a test product with units, return the product.
 */
export async function createTestProduct(token: string, overrides?: Record<string, unknown>) {
  const server = app.getHttpServer();
  const body = {
    sku: `TST-${Date.now()}`,
    name: `Test Product ${Date.now()}`,
    baseUnit: 'Chai',
    units: [
      { unitName: 'Chai', conversionRate: 1, salePrice: 10000, isDefault: true },
      { unitName: 'Thùng', conversionRate: 24, salePrice: 220000 },
    ],
    ...overrides,
  };

  const res = await request(server)
    .post('/api/products')
    .set('Authorization', `Bearer ${token}`)
    .send(body);

  expect(res.status).toBe(201);
  return res.body.data;
}

/**
 * Create a test supplier, return the supplier.
 */
export async function createTestSupplier(token: string) {
  const server = app.getHttpServer();
  const res = await request(server)
    .post('/api/suppliers')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: `Supplier ${Date.now()}`,
      phone: '0901234567',
    });

  return res.body.data;
}

/**
 * Create a test customer, return the customer.
 */
export async function createTestCustomer(token: string) {
  const server = app.getHttpServer();
  const res = await request(server)
    .post('/api/customers')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: `Customer ${Date.now()}`,
      phone: '0901234568',
      debtLimit: 5000000,
    });

  return res.body.data;
}
