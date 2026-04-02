import request from 'supertest';
import {
  createTestApp,
  closeTestApp,
  getApp,
  getPrisma,
  loginAsOwner,
  createTestProduct,
  createTestCustomer,
} from './helpers';

describe('Sales / POS (e2e)', () => {
  let server: any;
  let token: string;
  let product: any;
  let customer: any;

  beforeAll(async () => {
    await createTestApp();
    server = getApp().getHttpServer();
    token = await loginAsOwner();

    // Create test product
    product = await createTestProduct(token);

    // Add stock via Prisma directly (simulate purchase)
    const prisma = getPrisma();
    const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);
    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: { quantity: 100, costPrice: 8000 },
      create: {
        productId: product.id,
        quantity: 100,
        costPrice: 8000,
      },
    });

    // Create test customer with debt limit
    customer = await createTestCustomer(token);
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('POST /api/sales - Create Sale', () => {
    it('should create a cash sale successfully', async () => {
      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      const res = await request(server)
        .post('/api/sales')
        .set('Authorization', `Bearer ${token}`)
        .send({
          items: [
            {
              productUnitId: defaultUnit.id,
              quantity: 5,
              unitPrice: 10000,
            },
          ],
          paidAmount: 50000,
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('code');
      expect(res.body.data.status).toBe('COMPLETED');
      expect(Number(res.body.data.totalAmount)).toBe(50000);
      expect(Number(res.body.data.paidAmount)).toBe(50000);
      expect(Number(res.body.data.debtAmount)).toBe(0);
    });

    it('should decrease inventory after sale', async () => {
      const prisma = getPrisma();
      const inventory = await prisma.inventory.findUnique({
        where: { productId: product.id },
      });

      // Started with 100, sold 5 = 95
      expect(Number(inventory.quantity)).toBe(95);
    });

    it('should create a debt sale for named customer', async () => {
      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      const res = await request(server)
        .post('/api/sales')
        .set('Authorization', `Bearer ${token}`)
        .send({
          customerId: customer.id,
          items: [
            {
              productUnitId: defaultUnit.id,
              quantity: 3,
              unitPrice: 10000,
            },
          ],
          paidAmount: 10000, // Pay 10k of 30k total
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(201);
      expect(Number(res.body.data.totalAmount)).toBe(30000);
      expect(Number(res.body.data.debtAmount)).toBe(20000);
    });

    it('should update customer debt after debt sale', async () => {
      const prisma = getPrisma();
      const updatedCustomer = await prisma.customer.findUnique({
        where: { id: customer.id },
      });

      expect(Number(updatedCustomer.currentDebt)).toBe(20000);
    });

    it('should reject debt for retail customer (no customerId)', async () => {
      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      const res = await request(server)
        .post('/api/sales')
        .set('Authorization', `Bearer ${token}`)
        .send({
          items: [
            {
              productUnitId: defaultUnit.id,
              quantity: 2,
              unitPrice: 10000,
            },
          ],
          paidAmount: 10000, // Under-pay without customer = should fail
          paymentMethod: 'CASH',
        });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('should reject sale when insufficient stock', async () => {
      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      const res = await request(server)
        .post('/api/sales')
        .set('Authorization', `Bearer ${token}`)
        .send({
          items: [
            {
              productUnitId: defaultUnit.id,
              quantity: 9999,
              unitPrice: 10000,
            },
          ],
          paidAmount: 99990000,
          paymentMethod: 'CASH',
        });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });

    it('should reject request without auth token', async () => {
      const res = await request(server)
        .post('/api/sales')
        .send({ items: [], paidAmount: 0, paymentMethod: 'CASH' });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/sales - List Sales', () => {
    it('should return paginated sales list', async () => {
      const res = await request(server)
        .get('/api/sales')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('data');
      expect(res.body.data).toHaveProperty('meta');
      expect(Array.isArray(res.body.data.data)).toBe(true);
      expect(res.body.data.data.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/sales/today', () => {
    it('should return today summary', async () => {
      const res = await request(server)
        .get('/api/sales/today')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('totalRevenue');
      expect(res.body.data).toHaveProperty('orderCount');
    });
  });

  describe('GET /api/sales/:id', () => {
    it('should return sale detail with items', async () => {
      // Get first sale
      const listRes = await request(server)
        .get('/api/sales')
        .set('Authorization', `Bearer ${token}`);

      const saleId = listRes.body.data.data[0].id;

      const res = await request(server)
        .get(`/api/sales/${saleId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('items');
      expect(Array.isArray(res.body.data.items)).toBe(true);
    });
  });
});
