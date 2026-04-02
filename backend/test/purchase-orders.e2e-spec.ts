import request from 'supertest';
import {
  createTestApp,
  closeTestApp,
  getApp,
  getPrisma,
  loginAsOwner,
  createTestProduct,
  createTestSupplier,
} from './helpers';

describe('Purchase Orders (e2e)', () => {
  let server: any;
  let token: string;
  let product: any;
  let supplier: any;
  let poId: string;

  beforeAll(async () => {
    await createTestApp();
    server = getApp().getHttpServer();
    token = await loginAsOwner();

    product = await createTestProduct(token, {
      sku: `PO-TST-${Date.now()}`,
      name: `PO Test Product ${Date.now()}`,
    });

    supplier = await createTestSupplier(token);
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('POST /api/purchase-orders - Create PO', () => {
    it('should create a draft purchase order', async () => {
      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      const res = await request(server)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${token}`)
        .send({
          supplierId: supplier.id,
          items: [
            {
              productId: product.id,
              productUnitId: defaultUnit.id,
              quantity: 100,
              unitPrice: 8000,
            },
          ],
          paidAmount: 0,
          orderDate: new Date().toISOString(),
          note: 'E2E test PO',
        });

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('code');
      expect(res.body.data.status).toBe('DRAFT');
      expect(Number(res.body.data.totalAmount)).toBe(800000);
      poId = res.body.data.id;
    });
  });

  describe('POST /api/purchase-orders/:id/confirm', () => {
    it('should confirm a draft PO', async () => {
      const res = await request(server)
        .post(`/api/purchase-orders/${poId}/confirm`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('CONFIRMED');
    });

    it('should reject confirming an already confirmed PO', async () => {
      const res = await request(server)
        .post(`/api/purchase-orders/${poId}/confirm`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('POST /api/purchase-orders/:id/receive', () => {
    let inventoryBefore: any;

    it('should record inventory before receiving', async () => {
      const prisma = getPrisma();
      inventoryBefore = await prisma.inventory.findUnique({
        where: { productId: product.id },
      });
    });

    it('should receive PO and increase stock', async () => {
      const res = await request(server)
        .post(`/api/purchase-orders/${poId}/receive`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('RECEIVED');
    });

    it('should have increased inventory quantity', async () => {
      const prisma = getPrisma();
      const inventoryAfter = await prisma.inventory.findUnique({
        where: { productId: product.id },
      });

      const qtyBefore = Number(inventoryBefore?.quantity ?? 0);
      const qtyAfter = Number(inventoryAfter.quantity);

      // Received 100 units
      expect(qtyAfter).toBe(qtyBefore + 100);
    });

    it('should have calculated weighted average cost (MAC)', async () => {
      const prisma = getPrisma();
      const inventory = await prisma.inventory.findUnique({
        where: { productId: product.id },
      });

      // avgCost should be updated using MAC formula
      expect(Number(inventory.costPrice)).toBeGreaterThan(0);
    });

    it('should have created inventory transaction records', async () => {
      const prisma = getPrisma();
      const transactions = await prisma.inventoryTransaction.findMany({
        where: {
          productId: product.id,
          referenceId: poId,
        },
      });

      expect(transactions.length).toBeGreaterThan(0);
      expect(transactions[0].transactionType).toBe('PURCHASE_IN');
    });

    it('should create supplier debt if unpaid', async () => {
      const prisma = getPrisma();
      const updatedSupplier = await prisma.supplier.findUnique({
        where: { id: supplier.id },
      });

      // PO total was 800000, paid 0 → debt = 800000
      expect(Number(updatedSupplier.currentDebt)).toBe(800000);
    });

    it('should reject receiving an already received PO', async () => {
      const res = await request(server)
        .post(`/api/purchase-orders/${poId}/receive`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('PO Cancel flow', () => {
    it('should cancel a draft PO', async () => {
      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      // Create new PO
      const createRes = await request(server)
        .post('/api/purchase-orders')
        .set('Authorization', `Bearer ${token}`)
        .send({
          supplierId: supplier.id,
          items: [
            {
              productId: product.id,
              productUnitId: defaultUnit.id,
              quantity: 10,
              unitPrice: 8000,
            },
          ],
          paidAmount: 0,
          orderDate: new Date().toISOString(),
        });

      const newPoId = createRes.body.data.id;

      const res = await request(server)
        .post(`/api/purchase-orders/${newPoId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('CANCELLED');
    });
  });

  describe('GET /api/purchase-orders', () => {
    it('should return paginated list', async () => {
      const res = await request(server)
        .get('/api/purchase-orders')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('data');
      expect(Array.isArray(res.body.data.data)).toBe(true);
    });
  });
});
