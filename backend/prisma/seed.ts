import { PrismaClient, UserRole } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ============================================
  // 1. USERS
  // ============================================
  const passwordHash = await bcrypt.hash('123456', 10);

  const owner = await prisma.user.create({
    data: {
      email: 'owner@taphoastore.vn',
      passwordHash,
      fullName: 'Nguyễn Văn Chủ',
      phone: '0901000001',
      role: UserRole.OWNER,
    },
  });

  const cashier = await prisma.user.create({
    data: {
      email: 'cashier@taphoastore.vn',
      passwordHash,
      fullName: 'Trần Thị Thu Ngân',
      phone: '0901000002',
      role: UserRole.CASHIER,
    },
  });

  const stockKeeper = await prisma.user.create({
    data: {
      email: 'stock@taphoastore.vn',
      passwordHash,
      fullName: 'Lê Văn Kho',
      phone: '0901000003',
      role: UserRole.STOCK_KEEPER,
    },
  });

  await prisma.user.create({
    data: {
      email: 'accountant@taphoastore.vn',
      passwordHash,
      fullName: 'Phạm Thị Kế Toán',
      phone: '0901000004',
      role: UserRole.ACCOUNTANT,
    },
  });

  console.log('✅ Users created');

  // ============================================
  // 2. CATEGORIES
  // ============================================
  const catNuocUong = await prisma.category.create({
    data: { name: 'Nước uống', slug: 'nuoc-uong', sortOrder: 1 },
  });

  const catNuocNgot = await prisma.category.create({
    data: {
      name: 'Nước ngọt',
      slug: 'nuoc-ngot',
      parentId: catNuocUong.id,
      sortOrder: 1,
    },
  });

  const catBia = await prisma.category.create({
    data: {
      name: 'Bia',
      slug: 'bia',
      parentId: catNuocUong.id,
      sortOrder: 2,
    },
  });

  const catMiAnLien = await prisma.category.create({
    data: { name: 'Mì ăn liền', slug: 'mi-an-lien', sortOrder: 2 },
  });

  const catBanhKeo = await prisma.category.create({
    data: { name: 'Bánh kẹo', slug: 'banh-keo', sortOrder: 3 },
  });

  const catGiaDung = await prisma.category.create({
    data: { name: 'Gia dụng', slug: 'gia-dung', sortOrder: 4 },
  });

  console.log('✅ Categories created');

  // ============================================
  // 3. PRODUCTS + UNITS + INVENTORY
  // ============================================

  // --- Coca-Cola 330ml ---
  const coca = await prisma.product.create({
    data: {
      sku: 'COCA-330',
      barcode: '8935049500100',
      name: 'Coca-Cola 330ml',
      slug: 'coca-cola-330ml',
      categoryId: catNuocNgot.id,
      baseUnit: 'LON',
      minStock: new Decimal(24),
      units: {
        create: [
          {
            unitName: 'LON',
            conversionRate: new Decimal(1),
            barcode: '8935049500100',
            salePrice: new Decimal(10000),
            isDefault: true,
            sortOrder: 1,
          },
          {
            unitName: 'LỐC',
            conversionRate: new Decimal(6),
            barcode: '8935049500106',
            salePrice: new Decimal(55000),
            sortOrder: 2,
          },
          {
            unitName: 'THÙNG',
            conversionRate: new Decimal(24),
            barcode: '8935049500124',
            salePrice: new Decimal(200000),
            sortOrder: 3,
          },
        ],
      },
      inventory: {
        create: {
          quantity: new Decimal(240),
          costPrice: new Decimal(7500),
          totalCostValue: new Decimal(1800000),
        },
      },
    },
  });

  // --- Pepsi 330ml ---
  const pepsi = await prisma.product.create({
    data: {
      sku: 'PEPSI-330',
      barcode: '8934588012013',
      name: 'Pepsi 330ml',
      slug: 'pepsi-330ml',
      categoryId: catNuocNgot.id,
      baseUnit: 'LON',
      minStock: new Decimal(24),
      units: {
        create: [
          {
            unitName: 'LON',
            conversionRate: new Decimal(1),
            barcode: '8934588012013',
            salePrice: new Decimal(10000),
            isDefault: true,
            sortOrder: 1,
          },
          {
            unitName: 'LỐC',
            conversionRate: new Decimal(6),
            barcode: '8934588012016',
            salePrice: new Decimal(55000),
            sortOrder: 2,
          },
          {
            unitName: 'THÙNG',
            conversionRate: new Decimal(24),
            barcode: '8934588012024',
            salePrice: new Decimal(198000),
            sortOrder: 3,
          },
        ],
      },
      inventory: {
        create: {
          quantity: new Decimal(120),
          costPrice: new Decimal(7200),
          totalCostValue: new Decimal(864000),
        },
      },
    },
  });

  // --- Bia 333 ---
  const bia333 = await prisma.product.create({
    data: {
      sku: 'BIA333-330',
      barcode: '8935217400013',
      name: 'Bia 333 lon 330ml',
      slug: 'bia-333-lon-330ml',
      categoryId: catBia.id,
      baseUnit: 'LON',
      minStock: new Decimal(48),
      units: {
        create: [
          {
            unitName: 'LON',
            conversionRate: new Decimal(1),
            barcode: '8935217400013',
            salePrice: new Decimal(12000),
            isDefault: true,
            sortOrder: 1,
          },
          {
            unitName: 'LỐC',
            conversionRate: new Decimal(6),
            barcode: '8935217400016',
            salePrice: new Decimal(68000),
            sortOrder: 2,
          },
          {
            unitName: 'THÙNG',
            conversionRate: new Decimal(24),
            barcode: '8935217400024',
            salePrice: new Decimal(260000),
            sortOrder: 3,
          },
        ],
      },
      inventory: {
        create: {
          quantity: new Decimal(480),
          costPrice: new Decimal(9500),
          totalCostValue: new Decimal(4560000),
        },
      },
    },
  });

  // --- Mì Hảo Hảo ---
  const miHaoHao = await prisma.product.create({
    data: {
      sku: 'HAOHAO-75G',
      barcode: '8934563138240',
      name: 'Mì Hảo Hảo tôm chua cay 75g',
      slug: 'mi-hao-hao-tom-chua-cay-75g',
      categoryId: catMiAnLien.id,
      baseUnit: 'GÓI',
      minStock: new Decimal(30),
      units: {
        create: [
          {
            unitName: 'GÓI',
            conversionRate: new Decimal(1),
            barcode: '8934563138240',
            salePrice: new Decimal(4500),
            isDefault: true,
            sortOrder: 1,
          },
          {
            unitName: 'LỐC',
            conversionRate: new Decimal(5),
            barcode: '8934563138245',
            salePrice: new Decimal(21000),
            sortOrder: 2,
          },
          {
            unitName: 'THÙNG',
            conversionRate: new Decimal(30),
            barcode: '8934563138230',
            salePrice: new Decimal(120000),
            sortOrder: 3,
          },
        ],
      },
      inventory: {
        create: {
          quantity: new Decimal(300),
          costPrice: new Decimal(3500),
          totalCostValue: new Decimal(1050000),
        },
      },
    },
  });

  // --- Nước suối Lavie 500ml ---
  const lavie = await prisma.product.create({
    data: {
      sku: 'LAVIE-500',
      barcode: '8935001700012',
      name: 'Nước khoáng Lavie 500ml',
      slug: 'nuoc-khoang-lavie-500ml',
      categoryId: catNuocUong.id,
      baseUnit: 'CHAI',
      minStock: new Decimal(24),
      units: {
        create: [
          {
            unitName: 'CHAI',
            conversionRate: new Decimal(1),
            barcode: '8935001700012',
            salePrice: new Decimal(5000),
            isDefault: true,
            sortOrder: 1,
          },
          {
            unitName: 'LỐC',
            conversionRate: new Decimal(6),
            barcode: '8935001700016',
            salePrice: new Decimal(27000),
            sortOrder: 2,
          },
          {
            unitName: 'THÙNG',
            conversionRate: new Decimal(24),
            barcode: '8935001700024',
            salePrice: new Decimal(95000),
            sortOrder: 3,
          },
        ],
      },
      inventory: {
        create: {
          quantity: new Decimal(120),
          costPrice: new Decimal(3200),
          totalCostValue: new Decimal(384000),
        },
      },
    },
  });

  // --- Bánh Oreo ---
  await prisma.product.create({
    data: {
      sku: 'OREO-133G',
      barcode: '8996001600146',
      name: 'Bánh Oreo socola 133g',
      slug: 'banh-oreo-socola-133g',
      categoryId: catBanhKeo.id,
      baseUnit: 'GÓI',
      minStock: new Decimal(10),
      units: {
        create: [
          {
            unitName: 'GÓI',
            conversionRate: new Decimal(1),
            barcode: '8996001600146',
            salePrice: new Decimal(18000),
            isDefault: true,
            sortOrder: 1,
          },
          {
            unitName: 'HỘP',
            conversionRate: new Decimal(12),
            barcode: '8996001600112',
            salePrice: new Decimal(200000),
            sortOrder: 2,
          },
        ],
      },
      inventory: {
        create: {
          quantity: new Decimal(60),
          costPrice: new Decimal(14000),
          totalCostValue: new Decimal(840000),
        },
      },
    },
  });

  // --- Nước rửa chén Sunlight ---
  await prisma.product.create({
    data: {
      sku: 'SUNLIGHT-750',
      barcode: '8934868081111',
      name: 'Nước rửa chén Sunlight chanh 750g',
      slug: 'nuoc-rua-chen-sunlight-chanh-750g',
      categoryId: catGiaDung.id,
      baseUnit: 'CHAI',
      minStock: new Decimal(5),
      units: {
        create: [
          {
            unitName: 'CHAI',
            conversionRate: new Decimal(1),
            barcode: '8934868081111',
            salePrice: new Decimal(29000),
            isDefault: true,
            sortOrder: 1,
          },
          {
            unitName: 'THÙNG',
            conversionRate: new Decimal(12),
            barcode: '8934868081112',
            salePrice: new Decimal(320000),
            sortOrder: 2,
          },
        ],
      },
      inventory: {
        create: {
          quantity: new Decimal(24),
          costPrice: new Decimal(23000),
          totalCostValue: new Decimal(552000),
        },
      },
    },
  });

  console.log('✅ Products, Units & Inventory created');

  // ============================================
  // 4. CUSTOMERS
  // ============================================
  const khachSi = await prisma.customer.create({
    data: {
      code: 'KH001',
      name: 'Tiệm tạp hoá Bà Năm',
      phone: '0912345678',
      address: '123 Nguyễn Trãi, Q.5, TP.HCM',
      debtLimit: new Decimal(5000000),
      note: 'Khách sỉ quen, mua hàng tuần',
    },
  });

  await prisma.customer.create({
    data: {
      code: 'KH002',
      name: 'Quán cơm Anh Tú',
      phone: '0923456789',
      address: '45 Lê Lợi, Q.1, TP.HCM',
      debtLimit: new Decimal(3000000),
    },
  });

  await prisma.customer.create({
    data: {
      code: 'KH003',
      name: 'Chị Hương - Mua lẻ',
      phone: '0934567890',
      debtLimit: new Decimal(500000),
    },
  });

  console.log('✅ Customers created');

  // ============================================
  // 5. SUPPLIERS
  // ============================================
  const nccCocaCola = await prisma.supplier.create({
    data: {
      code: 'NCC001',
      name: 'Đại lý Coca-Cola Miền Nam',
      phone: '028-38001234',
      address: '789 Đại lộ Bình Dương, Thủ Dầu Một',
      contactPerson: 'Anh Minh',
      taxCode: '3600123456',
    },
  });

  await prisma.supplier.create({
    data: {
      code: 'NCC002',
      name: 'Đại lý Acecook Việt Nam',
      phone: '028-38005678',
      address: '100 KCN Tân Bình, TP.HCM',
      contactPerson: 'Chị Lan',
      taxCode: '3600789012',
    },
  });

  await prisma.supplier.create({
    data: {
      code: 'NCC003',
      name: 'NPP Sabeco khu vực HCM',
      phone: '028-39001111',
      address: '201 Nguyễn Chí Thanh, Q.10, TP.HCM',
      contactPerson: 'Anh Phong',
      taxCode: '3600345678',
    },
  });

  console.log('✅ Suppliers created');

  // ============================================
  // 6. STORE SETTINGS
  // ============================================
  await prisma.storeSetting.create({
    data: {
      storeName: 'Tạp Hoá Phát Đạt',
      address: '456 Lý Thường Kiệt, Q.10, TP.HCM',
      phone: '028-38123456',
      taxCode: '3100567890',
      receiptFooter: 'Cảm ơn quý khách! Hẹn gặp lại.',
    },
  });

  console.log('✅ Store settings created');

  // ============================================
  // 7. SAMPLE INVENTORY TRANSACTIONS (Initial stock)
  // ============================================
  const productsWithInventory = await prisma.product.findMany({
    include: { inventory: true },
  });

  for (const product of productsWithInventory) {
    if (!product.inventory) continue;

    await prisma.inventoryTransaction.create({
      data: {
        productId: product.id,
        transactionType: 'PURCHASE_IN',
        referenceType: 'InitialStock',
        referenceId: product.id, // self-reference for initial stock
        quantityChange: product.inventory.quantity,
        unitCost: product.inventory.costPrice,
        quantityBefore: new Decimal(0),
        quantityAfter: product.inventory.quantity,
        costBefore: new Decimal(0),
        costAfter: product.inventory.costPrice,
        note: 'Tồn kho ban đầu',
        createdBy: owner.id,
      },
    });
  }

  console.log('✅ Initial inventory transactions created');

  console.log('');
  console.log('🎉 Seed completed successfully!');
  console.log('');
  console.log('📋 Login credentials:');
  console.log('   Owner:       owner@taphoastore.vn / 123456');
  console.log('   Cashier:     cashier@taphoastore.vn / 123456');
  console.log('   StockKeeper: stock@taphoastore.vn / 123456');
  console.log('   Accountant:  accountant@taphoastore.vn / 123456');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
