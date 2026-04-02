import {
  PrismaClient,
  UserRole,
  SaleStatus,
  PurchaseOrderStatus,
  PaymentMethod,
  PaymentPartyMethod,
  InventoryTransactionType,
  DebtTransactionType,
  PaymentType,
  PartyType,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();
const D = (n: number) => new Decimal(n);

// ─── helpers ──────────────────────────────────────────────────────────────────
function daysAgo(n: number): Date {
  const d = new Date('2026-03-25T08:00:00Z');
  d.setDate(d.getDate() - n);
  return d;
}
function dateOnly(daysBack: number): Date {
  const d = daysAgo(daysBack);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

async function main() {
  console.log('🌱  Seeding realistic data...\n');

  // ══════════════════════════════════════════════════════════════════════════
  // 1. USERS
  // ══════════════════════════════════════════════════════════════════════════
  const hash = await bcrypt.hash('123456', 10);

  const owner = await prisma.user.create({
    data: { email: 'owner@taphoastore.vn', passwordHash: hash, fullName: 'Nguyễn Văn Chủ', phone: '0901000001', role: UserRole.OWNER },
  });
  const cashier = await prisma.user.create({
    data: { email: 'cashier@taphoastore.vn', passwordHash: hash, fullName: 'Trần Thị Thu Ngân', phone: '0901000002', role: UserRole.CASHIER },
  });
  await prisma.user.create({
    data: { email: 'stock@taphoastore.vn', passwordHash: hash, fullName: 'Lê Văn Kho', phone: '0901000003', role: UserRole.STOCK_KEEPER },
  });
  await prisma.user.create({
    data: { email: 'accountant@taphoastore.vn', passwordHash: hash, fullName: 'Phạm Thị Kế Toán', phone: '0901000004', role: UserRole.ACCOUNTANT },
  });
  console.log('✅  Users');

  // ══════════════════════════════════════════════════════════════════════════
  // 2. STORE SETTINGS
  // ══════════════════════════════════════════════════════════════════════════
  await prisma.storeSetting.create({
    data: {
      storeName: 'Tạp Hoá Phát Đạt',
      address: '456 Lý Thường Kiệt, Phường 9, Q.10, TP.HCM',
      phone: '028-38123456',
      taxCode: '3100567890',
      receiptFooter: 'Cảm ơn quý khách! Hẹn gặp lại.',
    },
  });
  console.log('✅  Store settings');

  // ══════════════════════════════════════════════════════════════════════════
  // 3. CATEGORIES
  // ══════════════════════════════════════════════════════════════════════════
  const cNuocUong   = await prisma.category.create({ data: { name: 'Nước uống',        slug: 'nuoc-uong',       sortOrder: 1 } });
  const cNuocNgot   = await prisma.category.create({ data: { name: 'Nước ngọt & nước tăng lực', slug: 'nuoc-ngot', parentId: cNuocUong.id, sortOrder: 1 } });
  const cBia        = await prisma.category.create({ data: { name: 'Bia',              slug: 'bia',             parentId: cNuocUong.id, sortOrder: 2 } });
  const cNuocSuoi   = await prisma.category.create({ data: { name: 'Nước suối & khoáng', slug: 'nuoc-suoi',     parentId: cNuocUong.id, sortOrder: 3 } });
  const cMiAnLien   = await prisma.category.create({ data: { name: 'Mì ăn liền',       slug: 'mi-an-lien',      sortOrder: 2 } });
  const cBanhKeo    = await prisma.category.create({ data: { name: 'Bánh kẹo & snack', slug: 'banh-keo',        sortOrder: 3 } });
  const cGiaVi      = await prisma.category.create({ data: { name: 'Gia vị & thực phẩm', slug: 'gia-vi',        sortOrder: 4 } });
  const cGiaDung    = await prisma.category.create({ data: { name: 'Chăm sóc nhà cửa', slug: 'gia-dung',        sortOrder: 5 } });
  const cSua        = await prisma.category.create({ data: { name: 'Sữa & cà phê',     slug: 'sua-ca-phe',      sortOrder: 6 } });
  console.log('✅  Categories');

  // ══════════════════════════════════════════════════════════════════════════
  // 4. SUPPLIERS
  // ══════════════════════════════════════════════════════════════════════════
  const ncc1 = await prisma.supplier.create({ data: { code: 'NCC001', name: 'Đại lý Coca-Cola Miền Nam',    phone: '028-38001234', address: '789 Đại lộ Bình Dương, Thủ Dầu Một', contactPerson: 'Anh Minh',  taxCode: '3600123456' } });
  const ncc2 = await prisma.supplier.create({ data: { code: 'NCC002', name: 'Công ty Acecook Việt Nam',      phone: '028-38005678', address: '100 KCN Tân Bình, TP.HCM',           contactPerson: 'Chị Lan',   taxCode: '3600789012' } });
  const ncc3 = await prisma.supplier.create({ data: { code: 'NCC003', name: 'NPP Sabeco khu vực HCM',       phone: '028-39001111', address: '201 Nguyễn Chí Thanh, Q.10, TP.HCM', contactPerson: 'Anh Phong', taxCode: '3600345678' } });
  const ncc4 = await prisma.supplier.create({ data: { code: 'NCC004', name: 'Đại lý Unilever Việt Nam',     phone: '028-39002222', address: '50 Phạm Văn Đồng, Bình Thạnh, HCM',  contactPerson: 'Chị Hà',   taxCode: '3600456789' } });
  const ncc5 = await prisma.supplier.create({ data: { code: 'NCC005', name: 'NPP Masan Tiêu Dùng HCM',      phone: '028-39003333', address: '80 Hoàng Văn Thụ, Phú Nhuận, HCM',   contactPerson: 'Anh Đức',  taxCode: '3600567890' } });
  console.log('✅  Suppliers');

  // ══════════════════════════════════════════════════════════════════════════
  // 5. PRODUCTS (25 items với multi-unit + tồn kho thực tế)
  // ══════════════════════════════════════════════════════════════════════════

  // helper tạo product + inventory
  async function mkProd(p: {
    sku: string; barcode: string; name: string; slug: string;
    catId: string; baseUnit: string; minStock: number; cost: number; qty: number;
    units: { unitName: string; conv: number; barcode?: string; salePrice: number; isDefault?: boolean }[];
  }) {
    const totalCost = p.cost * p.qty;
    return prisma.product.create({
      data: {
        sku: p.sku, barcode: p.barcode, name: p.name, slug: p.slug,
        categoryId: p.catId, baseUnit: p.baseUnit, minStock: D(p.minStock),
        units: {
          create: p.units.map((u, i) => ({
            unitName: u.unitName, conversionRate: D(u.conv),
            barcode: u.barcode, salePrice: D(u.salePrice),
            isDefault: u.isDefault ?? i === 0, sortOrder: i + 1, isActive: true,
          })),
        },
        inventory: {
          create: {
            quantity: D(p.qty), costPrice: D(p.cost),
            totalCostValue: D(totalCost),
          },
        },
      },
    });
  }

  // NƯỚC NGỌT & TĂNG LỰC
  const coca  = await mkProd({ sku:'COCA-330',    barcode:'8935049500100', name:'Coca-Cola 330ml',           slug:'coca-cola-330ml',           catId:cNuocNgot.id, baseUnit:'LON',  minStock:24, cost:7500,  qty:192, units:[{unitName:'LON',  conv:1,  barcode:'8935049500100', salePrice:10000, isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8935049500106', salePrice:55000},{unitName:'THÙNG',conv:24, barcode:'8935049500124', salePrice:200000}] });
  const pepsi = await mkProd({ sku:'PEPSI-330',   barcode:'8934588012013', name:'Pepsi 330ml',               slug:'pepsi-330ml',               catId:cNuocNgot.id, baseUnit:'LON',  minStock:24, cost:7200,  qty:144, units:[{unitName:'LON',  conv:1,  barcode:'8934588012013', salePrice:10000, isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8934588012016', salePrice:54000},{unitName:'THÙNG',conv:24, barcode:'8934588012024', salePrice:198000}] });
  const rb    = await mkProd({ sku:'REDBULL-250', barcode:'9310018152453', name:'Red Bull 250ml',            slug:'red-bull-250ml',            catId:cNuocNgot.id, baseUnit:'LON',  minStock:24, cost:8000,  qty:96,  units:[{unitName:'LON',  conv:1,  barcode:'9310018152453', salePrice:10000, isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'9310018152456', salePrice:56000},{unitName:'THÙNG',conv:24, barcode:'9310018152424', salePrice:220000}] });
  const sting = await mkProd({ sku:'STING-330',   barcode:'8934741020015', name:'Sting dâu 330ml',          slug:'sting-dau-330ml',           catId:cNuocNgot.id, baseUnit:'CHAI', minStock:24, cost:6000,  qty:96,  units:[{unitName:'CHAI', conv:1,  barcode:'8934741020015', salePrice:8000,  isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8934741020016', salePrice:45000},{unitName:'THÙNG',conv:24, barcode:'8934741020024', salePrice:180000}] });

  // BIA
  const b333  = await mkProd({ sku:'BIA333-330',  barcode:'8935217400013', name:'Bia 333 lon 330ml',        slug:'bia-333-lon-330ml',         catId:cBia.id,      baseUnit:'LON',  minStock:48, cost:9500,  qty:336, units:[{unitName:'LON',  conv:1,  barcode:'8935217400013', salePrice:12000, isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8935217400016', salePrice:68000},{unitName:'THÙNG',conv:24, barcode:'8935217400024', salePrice:260000}] });
  const bSG   = await mkProd({ sku:'BIASG-330',   barcode:'8935049501200', name:'Bia Sài Gòn đỏ 330ml',    slug:'bia-sai-gon-do-330ml',      catId:cBia.id,      baseUnit:'LON',  minStock:48, cost:8000,  qty:240, units:[{unitName:'LON',  conv:1,  barcode:'8935049501200', salePrice:10000, isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8935049501206', salePrice:56000},{unitName:'THÙNG',conv:24, barcode:'8935049501224', salePrice:220000}] });
  const hei   = await mkProd({ sku:'HEI-330',     barcode:'8714700304839', name:'Heineken 330ml',           slug:'heineken-330ml',            catId:cBia.id,      baseUnit:'LON',  minStock:24, cost:11000, qty:120, units:[{unitName:'LON',  conv:1,  barcode:'8714700304839', salePrice:14000, isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8714700304836', salePrice:80000},{unitName:'THÙNG',conv:24, barcode:'8714700304824', salePrice:300000}] });

  // NƯỚC SUỐI
  const lavie = await mkProd({ sku:'LAVIE-500',   barcode:'8935001700012', name:'Nước khoáng Lavie 500ml',  slug:'nuoc-khoang-lavie-500ml',   catId:cNuocSuoi.id, baseUnit:'CHAI', minStock:24, cost:3200,  qty:120, units:[{unitName:'CHAI', conv:1,  barcode:'8935001700012', salePrice:5000,  isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8935001700016', salePrice:27000},{unitName:'THÙNG',conv:24, barcode:'8935001700024', salePrice:95000}] });
  const aqua  = await mkProd({ sku:'AQUA-500',    barcode:'8935049502300', name:'Aquafina 500ml',           slug:'aquafina-500ml',            catId:cNuocSuoi.id, baseUnit:'CHAI', minStock:24, cost:3000,  qty:96,  units:[{unitName:'CHAI', conv:1,  barcode:'8935049502300', salePrice:5000,  isDefault:true},{unitName:'LỐC',  conv:6,  barcode:'8935049502306', salePrice:27000},{unitName:'THÙNG',conv:24, barcode:'8935049502324', salePrice:92000}] });

  // MÌ ĂN LIỀN
  const mhh   = await mkProd({ sku:'HAOHAO-75',   barcode:'8934563138240', name:'Mì Hảo Hảo tôm chua cay 75g', slug:'mi-hao-hao-tom-75g',   catId:cMiAnLien.id, baseUnit:'GÓI',  minStock:60, cost:3500,  qty:300, units:[{unitName:'GÓI',  conv:1,  barcode:'8934563138240', salePrice:4500,  isDefault:true},{unitName:'LỐC',  conv:5,  barcode:'8934563138245', salePrice:21000},{unitName:'THÙNG',conv:30, barcode:'8934563138230', salePrice:120000}] });
  const m3m   = await mkProd({ sku:'3MIEN-65',    barcode:'8936047880019', name:'Mì 3 Miền hương gà 65g',  slug:'mi-3-mien-ga-65g',          catId:cMiAnLien.id, baseUnit:'GÓI',  minStock:60, cost:3000,  qty:240, units:[{unitName:'GÓI',  conv:1,  barcode:'8936047880019', salePrice:4000,  isDefault:true},{unitName:'LỐC',  conv:5,  barcode:'8936047880015', salePrice:18000},{unitName:'THÙNG',conv:30, barcode:'8936047880030', salePrice:110000}] });
  const mgd   = await mkProd({ sku:'GAUUU-80',    barcode:'8936047880026', name:'Mì Gấu Đỏ xào giòn 80g',  slug:'mi-gau-do-xao-80g',         catId:cMiAnLien.id, baseUnit:'GÓI',  minStock:30, cost:4200,  qty:150, units:[{unitName:'GÓI',  conv:1,  barcode:'8936047880026', salePrice:5500,  isDefault:true},{unitName:'LỐC',  conv:5,  barcode:'8936047880025', salePrice:25000},{unitName:'THÙNG',conv:30, barcode:'8936047880020', salePrice:145000}] });

  // BÁNH KẸO & SNACK
  const oreo  = await mkProd({ sku:'OREO-133',    barcode:'8996001600146', name:'Bánh Oreo socola 133g',    slug:'banh-oreo-socola-133g',     catId:cBanhKeo.id,  baseUnit:'GÓI',  minStock:12, cost:14000, qty:60,  units:[{unitName:'GÓI',  conv:1,  barcode:'8996001600146', salePrice:18000, isDefault:true},{unitName:'HỘP',  conv:12, barcode:'8996001600112', salePrice:200000}] });
  const oishi = await mkProd({ sku:'OISHI-40',    barcode:'8850006110307', name:'Snack Oishi tôm cay 40g',  slug:'snack-oishi-tom-cay-40g',   catId:cBanhKeo.id,  baseUnit:'GÓI',  minStock:20, cost:7500,  qty:80,  units:[{unitName:'GÓI',  conv:1,  barcode:'8850006110307', salePrice:10000, isDefault:true},{unitName:'HỘP',  conv:10, barcode:'8850006110310', salePrice:90000}] });
  const chupa = await mkProd({ sku:'CHUPA-1',     barcode:'7891164018506', name:'Kẹo Chupa Chups nhiều vị', slug:'keo-chupa-chups',           catId:cBanhKeo.id,  baseUnit:'CÁI',  minStock:50, cost:2000,  qty:200, units:[{unitName:'CÁI',  conv:1,  barcode:'7891164018506', salePrice:3000,  isDefault:true},{unitName:'HỘP',  conv:50, barcode:'7891164018550', salePrice:110000}] });

  // GIA VỊ & THỰC PHẨM
  const chinsu= await mkProd({ sku:'CHINSU-500',  barcode:'8934868010209', name:'Nước mắm Chin-su 500ml',   slug:'nuoc-mam-chinsu-500ml',     catId:cGiaVi.id,    baseUnit:'CHAI', minStock:12, cost:21000, qty:48,  units:[{unitName:'CHAI', conv:1,  barcode:'8934868010209', salePrice:28000, isDefault:true},{unitName:'THÙNG',conv:10, barcode:'8934868010210', salePrice:260000}] });
  const dau   = await mkProd({ sku:'NEPTUNE-1L',  barcode:'8934868020108', name:'Dầu ăn Neptune 1L',        slug:'dau-an-neptune-1l',         catId:cGiaVi.id,    baseUnit:'CHAI', minStock:12, cost:27000, qty:36,  units:[{unitName:'CHAI', conv:1,  barcode:'8934868020108', salePrice:35000, isDefault:true},{unitName:'THÙNG',conv:10, barcode:'8934868020110', salePrice:320000}] });
  const ajino = await mkProd({ sku:'AJINO-400',   barcode:'8850016110027', name:'Bột ngọt Ajinomoto 400g',  slug:'bot-ngot-ajinomoto-400g',   catId:cGiaVi.id,    baseUnit:'GÓI',  minStock:12, cost:22000, qty:36,  units:[{unitName:'GÓI',  conv:1,  barcode:'8850016110027', salePrice:28000, isDefault:true},{unitName:'THÙNG',conv:10, barcode:'8850016110010', salePrice:260000}] });
  const muoi  = await mkProd({ sku:'MUOI-500',    barcode:'8938505440012', name:'Muối iốt Cầu Tre 500g',    slug:'muoi-iot-cau-tre-500g',     catId:cGiaVi.id,    baseUnit:'GÓI',  minStock:12, cost:4500,  qty:60,  units:[{unitName:'GÓI',  conv:1,  barcode:'8938505440012', salePrice:6000,  isDefault:true},{unitName:'THÙNG',conv:24, barcode:'8938505440024', salePrice:130000}] });

  // GIA DỤNG
  const sun   = await mkProd({ sku:'SUNLIGHT-750',barcode:'8934868081111', name:'Nước rửa chén Sunlight chanh 750g', slug:'sunlight-chanh-750g', catId:cGiaDung.id, baseUnit:'CHAI', minStock:6, cost:23000, qty:36,  units:[{unitName:'CHAI', conv:1,  barcode:'8934868081111', salePrice:29000, isDefault:true},{unitName:'THÙNG',conv:12, barcode:'8934868081112', salePrice:320000}] });
  const omo   = await mkProd({ sku:'OMO-800',     barcode:'8934680003015', name:'Bột giặt Omo đậm đặc 800g', slug:'bot-giat-omo-800g',        catId:cGiaDung.id,  baseUnit:'TÚI',  minStock:6,  cost:41000, qty:36,  units:[{unitName:'TÚI',  conv:1,  barcode:'8934680003015', salePrice:52000, isDefault:true},{unitName:'THÙNG',conv:12, barcode:'8934680003012', salePrice:560000}] });
  const comf  = await mkProd({ sku:'COMFORT-800', barcode:'8934868091014', name:'Nước xả vải Comfort 800ml', slug:'comfort-800ml',            catId:cGiaDung.id,  baseUnit:'CHAI', minStock:6,  cost:28000, qty:36,  units:[{unitName:'CHAI', conv:1,  barcode:'8934868091014', salePrice:36000, isDefault:true},{unitName:'THÙNG',conv:12, barcode:'8934868091012', salePrice:390000}] });

  // SỮA & CÀ PHÊ
  const ot    = await mkProd({ sku:'ONGTHO-380',  barcode:'8934563400014', name:'Sữa đặc Ông Thọ có đường 380g', slug:'sua-dac-ong-tho-380g',  catId:cSua.id,      baseUnit:'HỘP',  minStock:12, cost:18000, qty:60,  units:[{unitName:'HỘP',  conv:1,  barcode:'8934563400014', salePrice:24000, isDefault:true},{unitName:'THÙNG',conv:48, barcode:'8934563400048', salePrice:1050000}] });
  const g7    = await mkProd({ sku:'G7-3IN1',     barcode:'8935024100019', name:'Cà phê G7 3in1 hộp 21 gói', slug:'ca-phe-g7-3in1-hop-21',  catId:cSua.id,      baseUnit:'HỘP',  minStock:10, cost:48000, qty:48,  units:[{unitName:'HỘP',  conv:1,  barcode:'8935024100019', salePrice:62000, isDefault:true}] });
  const vm    = await mkProd({ sku:'VINAMILK-1L', barcode:'8934693100018', name:'Sữa tươi Vinamilk có đường 1L', slug:'sua-tuoi-vinamilk-1l', catId:cSua.id,      baseUnit:'HỘP',  minStock:12, cost:20000, qty:60,  units:[{unitName:'HỘP',  conv:1,  barcode:'8934693100018', salePrice:26000, isDefault:true},{unitName:'LỐC',  conv:4,  barcode:'8934693100014', salePrice:98000}] });

  // Tạo initial inventory transactions
  const allProds = [coca,pepsi,rb,sting,b333,bSG,hei,lavie,aqua,mhh,m3m,mgd,oreo,oishi,chupa,chinsu,dau,ajino,muoi,sun,omo,comf,ot,g7,vm];
  for (const prod of allProds) {
    const inv = await prisma.inventory.findUnique({ where: { productId: prod.id } });
    if (!inv) continue;
    await prisma.inventoryTransaction.create({
      data: {
        productId: prod.id, transactionType: InventoryTransactionType.PURCHASE_IN,
        referenceType: 'InitialStock', referenceId: prod.id,
        quantityChange: inv.quantity, unitCost: inv.costPrice,
        quantityBefore: D(0), quantityAfter: inv.quantity,
        costBefore: D(0), costAfter: inv.costPrice,
        note: 'Tồn kho ban đầu', createdBy: owner.id,
        createdAt: daysAgo(35),
      },
    });
  }
  console.log('✅  Products (25) + Inventory + Transactions');

  // ══════════════════════════════════════════════════════════════════════════
  // 6. CUSTOMERS
  // ══════════════════════════════════════════════════════════════════════════
  const kh1 = await prisma.customer.create({ data: { code:'KH001', name:'Tiệm tạp hoá Bà Năm',     phone:'0912345678', address:'123 Nguyễn Trãi, Q.5, TP.HCM',          debtLimit:D(5000000),  currentDebt:D(0),       note:'Khách sỉ quen, mua hàng tuần'             } });
  const kh2 = await prisma.customer.create({ data: { code:'KH002', name:'Quán cơm Anh Tú',          phone:'0923456789', address:'45 Lê Lợi, Q.1, TP.HCM',               debtLimit:D(3000000),  currentDebt:D(0)                                                 } });
  const kh3 = await prisma.customer.create({ data: { code:'KH003', name:'Chị Hương',                phone:'0934567890',                                                   debtLimit:D(500000),   currentDebt:D(0),       note:'Khách lẻ gần nhà'                         } });
  const kh4 = await prisma.customer.create({ data: { code:'KH004', name:'Tiệm tạp hoá Cô Ba',       phone:'0945678901', address:'88 Trần Hưng Đạo, Q.1, TP.HCM',         debtLimit:D(5000000),  currentDebt:D(0)                                                 } });
  const kh5 = await prisma.customer.create({ data: { code:'KH005', name:'Nhà hàng Bông Sen',         phone:'0956789012', address:'200 Nam Kỳ Khởi Nghĩa, Q.3, TP.HCM',   debtLimit:D(10000000), currentDebt:D(0),       note:'Mua bia số lượng lớn mỗi tháng'           } });
  const kh6 = await prisma.customer.create({ data: { code:'KH006', name:'Café Thanh Tâm',            phone:'0967890123', address:'12 Nguyễn Huệ, Q.1, TP.HCM',            debtLimit:D(2000000),  currentDebt:D(0)                                                 } });
  const kh7 = await prisma.customer.create({ data: { code:'KH007', name:'Anh Bình',                  phone:'0978901234',                                                   debtLimit:D(0),        currentDebt:D(0),       note:'Khách lẻ, thường mua bia cuối tuần'        } });
  const kh8 = await prisma.customer.create({ data: { code:'KH008', name:'Chị Mai',                   phone:'0989012345',                                                   debtLimit:D(200000),   currentDebt:D(0)                                                 } });
  console.log('✅  Customers (8)');

  // ══════════════════════════════════════════════════════════════════════════
  // 7. PURCHASE ORDERS (2 đơn đã nhận hàng)
  // ══════════════════════════════════════════════════════════════════════════

  // PO1 - Coca-Cola (đã thanh toán đủ)
  const po1 = await prisma.purchaseOrder.create({
    data: {
      code: 'PO-20260220-001', supplierId: ncc1.id,
      status: PurchaseOrderStatus.RECEIVED,
      totalAmount: D(9600000), paidAmount: D(9600000), debtAmount: D(0),
      orderDate: dateOnly(34), receivedDate: dateOnly(33), createdBy: owner.id,
      note: 'Nhập Coca, Pepsi, Red Bull, Sting',
    },
  });
  // PO items
  const po1Items = [
    { prod: coca,  unitName:'THÙNG', conv:24, qty:4,  unitCost:180000  }, // 4 thùng = 96 lon
    { prod: pepsi, unitName:'THÙNG', conv:24, qty:3,  unitCost:172800  }, // 3 thùng = 72 lon
    { prod: rb,    unitName:'THÙNG', conv:24, qty:2,  unitCost:192000  }, // 2 thùng = 48 lon
    { prod: sting, unitName:'THÙNG', conv:24, qty:2,  unitCost:144000  }, // 2 thùng = 48 chai
  ];
  for (const item of po1Items) {
    const inv = await prisma.inventory.findUnique({ where: { productId: item.prod.id } });
    await prisma.purchaseOrderItem.create({
      data: {
        purchaseOrderId: po1.id, productId: item.prod.id,
        unitName: item.unitName, conversionRate: D(item.conv),
        quantity: D(item.qty), unitPrice: D(item.unitCost),
        baseQuantity: D(item.qty * item.conv),
        baseUnitCost: D(item.unitCost / item.conv),
        totalAmount: D(item.qty * item.unitCost),
        productUnitId: (await prisma.productUnit.findFirst({ where: { productId: item.prod.id, unitName: item.unitName } }))!.id,
      },
    });
  }

  // PO2 - Sabeco bia (còn nợ 3.52tr)
  const po2 = await prisma.purchaseOrder.create({
    data: {
      code: 'PO-20260310-001', supplierId: ncc3.id,
      status: PurchaseOrderStatus.RECEIVED,
      totalAmount: D(5520000), paidAmount: D(2000000), debtAmount: D(3520000),
      orderDate: dateOnly(15), receivedDate: dateOnly(14), createdBy: owner.id,
      note: 'Nhập Bia 333, Bia SG, Heineken số lượng lớn',
    },
  });
  const po2Items = [
    { prod: b333, unitName:'THÙNG', conv:24, qty:5, unitCost:228000 }, // 120 lon
    { prod: bSG,  unitName:'THÙNG', conv:24, qty:4, unitCost:192000 }, // 96 lon
    { prod: hei,  unitName:'THÙNG', conv:24, qty:2, unitCost:264000 }, // 48 lon
  ];
  for (const item of po2Items) {
    await prisma.purchaseOrderItem.create({
      data: {
        purchaseOrderId: po2.id, productId: item.prod.id,
        unitName: item.unitName, conversionRate: D(item.conv),
        quantity: D(item.qty), unitPrice: D(item.unitCost),
        baseQuantity: D(item.qty * item.conv),
        baseUnitCost: D(item.unitCost / item.conv),
        totalAmount: D(item.qty * item.unitCost),
        productUnitId: (await prisma.productUnit.findFirst({ where: { productId: item.prod.id, unitName: item.unitName } }))!.id,
      },
    });
  }

  // Cập nhật supplier currentDebt
  await prisma.supplier.update({ where: { id: ncc3.id }, data: { currentDebt: D(3520000) } });

  // Tạo debt transactions cho PO2
  await prisma.debtTransaction.create({
    data: {
      partyType: PartyType.SUPPLIER, partyId: ncc3.id,
      transactionType: DebtTransactionType.PURCHASE_DEBT,
      referenceType: 'PurchaseOrder', referenceId: po2.id,
      amount: D(5520000), balanceBefore: D(0), balanceAfter: D(5520000),
      note: `Mua hàng PO-20260310-001`, createdBy: owner.id, createdAt: daysAgo(14),
    },
  });
  await prisma.debtTransaction.create({
    data: {
      partyType: PartyType.SUPPLIER, partyId: ncc3.id,
      transactionType: DebtTransactionType.PAYMENT_OUT,
      referenceType: 'Payment', referenceId: po2.id,
      amount: D(-2000000), balanceBefore: D(5520000), balanceAfter: D(3520000),
      note: 'Trả một phần tiền nhập bia', createdBy: owner.id, createdAt: daysAgo(13),
    },
  });
  console.log('✅  Purchase Orders (2)');

  // ══════════════════════════════════════════════════════════════════════════
  // 8. SALES (15 đơn trong 30 ngày qua)
  // ══════════════════════════════════════════════════════════════════════════

  // Helper tạo sale + items + debt
  let customerDebt: Record<string, number> = {};

  async function mkSale(s: {
    code: string; customer: typeof kh1 | null; daysBack: number;
    payMethod: PaymentMethod; paid: number;
    items: { prod: typeof coca; unitName: string; qty: number; unitPrice: number }[];
  }) {
    // Fetch product units
    const itemsData = await Promise.all(s.items.map(async (it) => {
      const pu = await prisma.productUnit.findFirst({ where: { productId: it.prod.id, unitName: it.unitName } });
      const inv = await prisma.inventory.findUnique({ where: { productId: it.prod.id } });
      const cost = Number(inv!.costPrice);
      const conv = Number(pu!.conversionRate);
      const baseQty = it.qty * conv;
      const totalAmt = it.qty * it.unitPrice;
      const totalCost = baseQty * cost;
      return { ...it, pu: pu!, cost, conv, baseQty, totalAmt, totalCost, profit: totalAmt - totalCost };
    }));

    const subtotal = itemsData.reduce((s, i) => s + i.totalAmt, 0);
    const totalCost = itemsData.reduce((s, i) => s + i.totalCost, 0);
    const profit = subtotal - totalCost;
    const debtAmt = subtotal - s.paid;
    const saleDate = daysAgo(s.daysBack);

    const sale = await prisma.sale.create({
      data: {
        code: s.code,
        customerId: s.customer?.id ?? null,
        status: SaleStatus.COMPLETED,
        subtotal: D(subtotal), discountAmount: D(0), totalAmount: D(subtotal),
        paidAmount: D(s.paid), debtAmount: D(Math.max(0, debtAmt)),
        paymentMethod: s.payMethod,
        totalCost: D(totalCost), profit: D(profit),
        soldAt: saleDate, createdAt: saleDate, createdBy: cashier.id,
        items: {
          create: itemsData.map((it) => ({
            productId: it.prod.id, productUnitId: it.pu.id,
            unitName: it.unitName, conversionRate: D(it.conv),
            quantity: D(it.qty), unitPrice: D(it.unitPrice), discount: D(0),
            baseQuantity: D(it.baseQty), costPriceSnapshot: D(it.cost),
            totalCost: D(it.totalCost), totalAmount: D(it.totalAmt), profit: D(it.profit),
          })),
        },
      },
    });

    // Debt transaction nếu nợ
    if (s.customer && debtAmt > 0) {
      const before = customerDebt[s.customer.id] ?? 0;
      const after = before + debtAmt;
      customerDebt[s.customer.id] = after;
      await prisma.debtTransaction.create({
        data: {
          partyType: PartyType.CUSTOMER, partyId: s.customer.id,
          transactionType: DebtTransactionType.SALE_DEBT,
          referenceType: 'Sale', referenceId: sale.id,
          amount: D(debtAmt), balanceBefore: D(before), balanceAfter: D(after),
          note: `Bán hàng ${s.code} - nợ thêm`, createdBy: cashier.id, createdAt: saleDate,
        },
      });
    }
    return sale;
  }

  // 15 đơn hàng thực tế
  const s1 = await mkSale({ code:'HD-20260224-001', customer:kh1,  daysBack:30, payMethod:PaymentMethod.CASH,     paid:495000,  items:[{prod:coca, unitName:'LON',   qty:24, unitPrice:10000},{prod:pepsi,unitName:'LON',  qty:12,unitPrice:10000},{prod:mhh, unitName:'GÓI', qty:30, unitPrice:4500}] });
  const s2 = await mkSale({ code:'HD-20260227-001', customer:kh3,  daysBack:27, payMethod:PaymentMethod.CASH,     paid:81000,   items:[{prod:oreo, unitName:'GÓI',   qty:2,  unitPrice:18000},{prod:oishi,unitName:'GÓI', qty:3, unitPrice:10000},{prod:chupa,unitName:'CÁI',qty:5,unitPrice:3000}] });
  const s3 = await mkSale({ code:'HD-20260301-001', customer:kh2,  daysBack:24, payMethod:PaymentMethod.MIXED,    paid:120000,  items:[{prod:b333, unitName:'THÙNG', qty:1,  unitPrice:260000},{prod:coca, unitName:'THÙNG',qty:1,unitPrice:200000}] });
  const s4 = await mkSale({ code:'HD-20260303-001', customer:null, daysBack:22, payMethod:PaymentMethod.CASH,     paid:68000,   items:[{prod:lavie,unitName:'CHAI',  qty:6,  unitPrice:5000},{prod:rb,   unitName:'LON',  qty:2, unitPrice:10000},{prod:oreo, unitName:'GÓI', qty:1,unitPrice:18000}] });
  const s5 = await mkSale({ code:'HD-20260305-001', customer:kh4,  daysBack:20, payMethod:PaymentMethod.MIXED,    paid:376000,  items:[{prod:sun,  unitName:'CHAI',  qty:12, unitPrice:29000},{prod:omo,  unitName:'TÚI',  qty:6, unitPrice:52000},{prod:comf, unitName:'CHAI',qty:6,unitPrice:36000}] });
  const s6 = await mkSale({ code:'HD-20260307-001', customer:kh5,  daysBack:18, payMethod:PaymentMethod.MIXED,    paid:200000,  items:[{prod:b333, unitName:'THÙNG', qty:2,  unitPrice:260000},{prod:hei,  unitName:'THÙNG',qty:1,unitPrice:300000}] });
  const s7 = await mkSale({ code:'HD-20260308-001', customer:kh1,  daysBack:17, payMethod:PaymentMethod.CASH,     paid:882000,  items:[{prod:lavie,unitName:'THÙNG', qty:2,  unitPrice:95000},{prod:g7,   unitName:'HỘP',  qty:10,unitPrice:62000},{prod:muoi, unitName:'GÓI', qty:12,unitPrice:6000}] });
  const s8 = await mkSale({ code:'HD-20260310-001', customer:kh6,  daysBack:15, payMethod:PaymentMethod.MIXED,    paid:1074000, items:[{prod:g7,   unitName:'HỘP',   qty:20, unitPrice:62000},{prod:vm,   unitName:'HỘP',  qty:12,unitPrice:26000},{prod:ot,   unitName:'HỘP', qty:15,unitPrice:24000}] });
  const s9 = await mkSale({ code:'HD-20260312-001', customer:kh2,  daysBack:13, payMethod:PaymentMethod.TRANSFER, paid:0,       items:[{prod:b333, unitName:'THÙNG', qty:2,  unitPrice:260000}] });
  const s10= await mkSale({ code:'HD-20260313-001', customer:kh7,  daysBack:12, payMethod:PaymentMethod.CASH,     paid:236000,  items:[{prod:b333, unitName:'LỐC',   qty:2,  unitPrice:68000},{prod:pepsi,unitName:'LON',  qty:6, unitPrice:10000},{prod:oishi,unitName:'GÓI',qty:4,unitPrice:10000}] });
  const s11= await mkSale({ code:'HD-20260315-001', customer:kh4,  daysBack:10, payMethod:PaymentMethod.TRANSFER, paid:0,       items:[{prod:chinsu,unitName:'CHAI', qty:12, unitPrice:28000},{prod:dau,  unitName:'CHAI', qty:6, unitPrice:35000},{prod:ajino,unitName:'GÓI',qty:6,unitPrice:28000}] });
  const s12= await mkSale({ code:'HD-20260317-001', customer:kh5,  daysBack:8,  payMethod:PaymentMethod.TRANSFER, paid:0,       items:[{prod:b333, unitName:'THÙNG', qty:1,  unitPrice:260000},{prod:hei,  unitName:'THÙNG',qty:2,unitPrice:300000}] });
  const s13= await mkSale({ code:'HD-20260320-001', customer:kh2,  daysBack:5,  payMethod:PaymentMethod.TRANSFER, paid:0,       items:[{prod:coca, unitName:'THÙNG', qty:3,  unitPrice:200000}] });
  const s14= await mkSale({ code:'HD-20260320-002', customer:kh4,  daysBack:5,  payMethod:PaymentMethod.TRANSFER, paid:16000,   items:[{prod:omo,  unitName:'TÚI',   qty:12, unitPrice:52000},{prod:comf, unitName:'CHAI', qty:12,unitPrice:36000},{prod:sun,  unitName:'CHAI',qty:12,unitPrice:29000},{prod:chinsu,unitName:'CHAI',qty:4,unitPrice:28000}] });
  const s15= await mkSale({ code:'HD-20260322-001', customer:kh5,  daysBack:3,  payMethod:PaymentMethod.TRANSFER, paid:0,       items:[{prod:b333, unitName:'THÙNG', qty:4,  unitPrice:260000},{prod:hei,  unitName:'THÙNG',qty:5,unitPrice:300000},{prod:bSG,  unitName:'THÙNG',qty:2,unitPrice:220000}] });

  // Thêm 2 đơn lẻ hôm nay
  const s16= await mkSale({ code:'HD-20260325-001', customer:kh8,  daysBack:0,  payMethod:PaymentMethod.CASH,     paid:125000,  items:[{prod:mhh,  unitName:'LỐC',   qty:2,  unitPrice:21000},{prod:oreo, unitName:'GÓI',  qty:2, unitPrice:18000},{prod:muoi, unitName:'GÓI', qty:3,unitPrice:6000},{prod:vm,unitName:'HỘP',qty:2,unitPrice:26000}] });
  const s17= await mkSale({ code:'HD-20260325-002', customer:null, daysBack:0,  payMethod:PaymentMethod.CASH,     paid:87000,   items:[{prod:sting, unitName:'CHAI',  qty:4,  unitPrice:8000},{prod:chupa,unitName:'CÁI',  qty:5, unitPrice:3000},{prod:oishi,unitName:'GÓI',qty:4,unitPrice:10000},{prod:mhh,unitName:'GÓI',qty:2,unitPrice:4500}] });

  // Cập nhật currentDebt cho từng khách hàng
  for (const [custId, debt] of Object.entries(customerDebt)) {
    await prisma.customer.update({ where: { id: custId }, data: { currentDebt: D(debt) } });
  }
  console.log('✅  Sales (17) + Debt transactions');

  // ══════════════════════════════════════════════════════════════════════════
  // 9. PAYMENTS (3 phiếu thu từ khách)
  // ══════════════════════════════════════════════════════════════════════════
  const payments = [
    { code:'PT-20260312-001', cust:kh2, amount:340000, daysBack:13, note:'Trả nợ đơn HD-20260301-001' },
    { code:'PT-20260318-001', cust:kh4, amount:500000, daysBack:7,  note:'Trả một phần nợ tháng 3'    },
    { code:'PT-20260323-001', cust:kh5, amount:800000, daysBack:2,  note:'Chuyển khoản trả nợ bia'    },
  ];
  for (const p of payments) {
    const before = customerDebt[p.cust.id] ?? 0;
    const after = Math.max(0, before - p.amount);
    customerDebt[p.cust.id] = after;

    const payDate = dateOnly(p.daysBack);
    const pt = await prisma.payment.create({
      data: {
        code: p.code, partyType: PartyType.CUSTOMER, partyId: p.cust.id,
        paymentType: PaymentType.PAYMENT_IN, amount: D(p.amount),
        paymentMethod: PaymentPartyMethod.CASH, note: p.note,
        paymentDate: payDate, createdBy: cashier.id, createdAt: daysAgo(p.daysBack),
      },
    });
    await prisma.debtTransaction.create({
      data: {
        partyType: PartyType.CUSTOMER, partyId: p.cust.id,
        transactionType: DebtTransactionType.PAYMENT_IN,
        referenceType: 'Payment', referenceId: pt.id,
        amount: D(-p.amount), balanceBefore: D(before), balanceAfter: D(after),
        note: p.note, createdBy: cashier.id, createdAt: daysAgo(p.daysBack),
      },
    });
    await prisma.customer.update({ where: { id: p.cust.id }, data: { currentDebt: D(after) } });
  }
  console.log('✅  Payments (3)');

  // ══════════════════════════════════════════════════════════════════════════
  // 10. PRODUCT BATCHES (hạn sử dụng)
  // ══════════════════════════════════════════════════════════════════════════
  const batchData = [
    { prod: mhh,   batchNo:'LOT-MHH-001', qty:120, cost:3500,  exp: daysAgo(-270) }, // HSD còn 270 ngày
    { prod: oreo,  batchNo:'LOT-ORE-001', qty:36,  cost:14000, exp: daysAgo(-180) },
    { prod: vm,    batchNo:'LOT-VM-001',  qty:24,  cost:20000, exp: daysAgo(-10)  }, // SẮP HẾT HẠN 10 ngày
    { prod: ot,    batchNo:'LOT-OT-001',  qty:24,  cost:18000, exp: daysAgo(-90)  },
    { prod: g7,    batchNo:'LOT-G7-001',  qty:20,  cost:48000, exp: daysAgo(-320) },
    { prod: b333,  batchNo:'LOT-333-001', qty:240, cost:9500,  exp: daysAgo(-345) },
    { prod: chinsu,batchNo:'LOT-CS-001',  qty:24,  cost:21000, exp: daysAgo(-350) },
  ];
  for (const b of batchData) {
    await prisma.productBatch.create({
      data: {
        productId: b.prod.id, batchNumber: b.batchNo,
        quantity: D(b.qty), costPrice: D(b.cost),
        expiryDate: b.exp, note: 'Nhập theo lô', createdBy: owner.id,
      },
    });
  }
  console.log('✅  Product Batches (7 lô, 1 sắp hết hạn)');

  // ══════════════════════════════════════════════════════════════════════════
  // 11. CODE SEQUENCES (để tiếp tục sinh mã đúng thứ tự)
  // ══════════════════════════════════════════════════════════════════════════
  const today = new Date('2026-03-25T00:00:00.000Z');
  await prisma.codeSequence.createMany({
    data: [
      { prefix: 'HD', currentDate: today, currentNumber: 2 },  // HD-20260325-002 đã dùng
      { prefix: 'PO', currentDate: new Date('2026-03-10T00:00:00.000Z'), currentNumber: 1 },
      { prefix: 'PT', currentDate: new Date('2026-03-23T00:00:00.000Z'), currentNumber: 1 },
    ],
  });
  console.log('✅  Code sequences');

  // ══════════════════════════════════════════════════════════════════════════
  // SUMMARY
  // ══════════════════════════════════════════════════════════════════════════
  const debtSummary = Object.entries(customerDebt)
    .filter(([, v]) => v > 0)
    .map(async ([id, debt]) => {
      const c = await prisma.customer.findUnique({ where: { id }, select: { name: true } });
      return `   ${c?.name}: ${debt.toLocaleString('vi-VN')}đ`;
    });

  console.log('\n🎉  Seed hoàn tất!');
  console.log('\n📋  Tài khoản đăng nhập (mật khẩu: 123456)');
  console.log('   Owner:       owner@taphoastore.vn');
  console.log('   Cashier:     cashier@taphoastore.vn');
  console.log('   StockKeeper: stock@taphoastore.vn');
  console.log('   Accountant:  accountant@taphoastore.vn');
  console.log('\n💰  Công nợ khách hàng hiện tại:');
  for (const line of await Promise.all(debtSummary)) console.log(line);
  console.log(`\n🏭  Nợ nhà cung cấp: NCC003 Sabeco = 3,520,000đ`);
}

main()
  .catch((e) => { console.error('❌  Seed thất bại:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
