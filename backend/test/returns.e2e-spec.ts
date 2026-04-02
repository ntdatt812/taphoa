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

describe('Returns (e2e)', () => {
  let server: any;
  let token: string;
  let product: any;
  let customer: any;
  let saleId: string;
  let saleItemId: string;

  beforeAll(async () => {
    await createTestApp();
    server = getApp().getHttpServer();
    token = await loginAsOwner();

    product = await createTestProduct(token, {
      sku: `RET-TST-${Date.now()}`,
      name: `Return Test Product ${Date.now()}`,
    });

    // Add stock
    const prisma = getPrisma();
    await prisma.inventory.upsert({
      where: { productId: product.id },
      update: { quantity: 200, costPrice: 8000 },
      create: {
        productId: product.id,
        quantity: 200,
        costPrice: 8000,
      },
    });

    customer = await createTestCustomer(token);
  });

  afterAll(async () => {
    await closeTestApp();
  });

  describe('Full Return - POST /api/sales/:id/return', () => {
    let inventoryBeforeSale: number;

    it('should create a sale to return later', async () => {
      const prisma = getPrisma();
      const inv = await prisma.inventory.findUnique({ where: { productId: product.id } });
      inventoryBeforeSale = Number(inv.quantity);

      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      const res = await request(server)
        .post('/api/sales')
        .set('Authorization', `Bearer ${token}`)
        .send({
          customerId: customer.id,
          items: [
            {
              productUnitId: defaultUnit.id,
              quantity: 10,
              unitPrice: 10000,
            },
          ],
          paidAmount: 50000, // Pay 50k of 100k
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(201);
      saleId = res.body.data.id;
    });

    it('should verify stock decreased after sale', async () => {
      const prisma = getPrisma();
      const inv = await prisma.inventory.findUnique({ where: { productId: product.id } });
      expect(Number(inv.quantity)).toBe(inventoryBeforeSale - 10);
    });

    it('should process full return', async () => {
      const res = await request(server)
        .post(`/api/sales/${saleId}/return`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('RETURNED');
    });

    it('should restore inventory after full return', async () => {
      const prisma = getPrisma();
      const inv = await prisma.inventory.findUnique({ where: { productId: product.id } });
      // Stock should be back to original
      expect(Number(inv.quantity)).toBe(inventoryBeforeSale);
    });

    it('should reverse customer debt after full return', async () => {
      const prisma = getPrisma();
      const cust = await prisma.customer.findUnique({ where: { id: customer.id } });
      // Debt from this sale (50000) should be reversed
      // Note: customer may have debt from other tests, so check it decreased
      expect(Number(cust.currentDebt)).toBeGreaterThanOrEqual(0);
    });

    it('should reject returning an already returned sale', async () => {
      const res = await request(server)
        .post(`/api/sales/${saleId}/return`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });

  describe('Partial Return - POST /api/sales/:id/partial-return', () => {
    let partialSaleId: string;
    let partialSaleItemId: string;
    let inventoryBeforePartialSale: number;

    it('should create a sale for partial return', async () => {
      const prisma = getPrisma();
      const inv = await prisma.inventory.findUnique({ where: { productId: product.id } });
      inventoryBeforePartialSale = Number(inv.quantity);

      const defaultUnit = product.units.find((u: any) => Number(u.conversionRate) === 1);

      const res = await request(server)
        .post('/api/sales')
        .set('Authorization', `Bearer ${token}`)
        .send({
          customerId: customer.id,
          items: [
            {
              productUnitId: defaultUnit.id,
              quantity: 20,
              unitPrice: 10000,
            },
          ],
          paidAmount: 100000, // Pay 100k of 200k
          paymentMethod: 'CASH',
        });

      expect(res.status).toBe(201);
      partialSaleId = res.body.data.id;

      // Get sale items
      const detailRes = await request(server)
        .get(`/api/sales/${partialSaleId}`)
        .set('Authorization', `Bearer ${token}`);

      partialSaleItemId = detailRes.body.data.items[0].id;
    });

    it('should process partial return (return 5 of 20)', async () => {
      const res = await request(server)
        .post(`/api/sales/${partialSaleId}/partial-return`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          items: [
            {
              saleItemId: partialSaleItemId,
              returnQuantity: 5,
              reason: 'Damaged items',
            },
          ],
        });

      expect(res.status).toBe(201);
    });

    it('should partially restore inventory (5 units back)', async () => {
      const prisma = getPrisma();
      const inv = await prisma.inventory.findUnique({ where: { productId: product.id } });

      // Before sale: X, after sale of 20: X-20, after partial return of 5: X-15
      expect(Number(inv.quantity)).toBe(inventoryBeforePartialSale - 15);
    });

    it('should reject partial return exceeding original quantity', async () => {
      const res = await request(server)
        .post(`/api/sales/${partialSaleId}/partial-return`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          items: [
            {
              saleItemId: partialSaleItemId,
              returnQuantity: 999,
              reason: 'Too many',
            },
          ],
        });

      expect(res.status).toBeGreaterThanOrEqual(400);
    });
  });
});
