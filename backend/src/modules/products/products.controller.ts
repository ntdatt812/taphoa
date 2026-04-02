import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UploadedFile,
  UseInterceptors,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Response } from 'express';
import * as ExcelJS from 'exceljs';
import { UserRole } from '@prisma/client';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateProductUnitDto } from './dto/create-product-unit.dto';
import { UpdateProductUnitDto } from './dto/update-product-unit.dto';
import { ProductQueryDto } from './dto/product-query.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('products')
export class ProductsController {
  constructor(private productsService: ProductsService) {}

  @Get()
  findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  @Get('search')
  search(@Query('q') q: string) {
    return this.productsService.search(q);
  }

  @Get('import/template')
  @Roles(UserRole.OWNER)
  async downloadTemplate(@Res() res: Response) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sản phẩm');

    sheet.columns = [
      { header: 'SKU *', key: 'sku', width: 15 },
      { header: 'Tên SP *', key: 'name', width: 30 },
      { header: 'Barcode', key: 'barcode', width: 15 },
      { header: 'Danh mục', key: 'categoryName', width: 20 },
      { header: 'ĐV gốc *', key: 'baseUnit', width: 10 },
      { header: 'ĐV bán 1 *', key: 'unitName1', width: 12 },
      { header: 'Hệ số 1 *', key: 'convRate1', width: 10 },
      { header: 'Giá bán 1 *', key: 'salePrice1', width: 12 },
      { header: 'Barcode ĐV1', key: 'unitBarcode1', width: 14 },
      { header: 'ĐV bán 2', key: 'unitName2', width: 12 },
      { header: 'Hệ số 2', key: 'convRate2', width: 10 },
      { header: 'Giá bán 2', key: 'salePrice2', width: 12 },
      { header: 'Barcode ĐV2', key: 'unitBarcode2', width: 14 },
      { header: 'Tồn kho ban đầu', key: 'initialStock', width: 16 },
      { header: 'Giá vốn', key: 'costPrice', width: 12 },
    ];

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFD9E1F2' },
    };

    // Example row
    sheet.addRow({
      sku: 'SP001',
      name: 'Nước suối Lavie',
      barcode: '8934588014015',
      categoryName: 'Nước giải khát',
      baseUnit: 'Chai',
      unitName1: 'Chai',
      convRate1: 1,
      salePrice1: 5000,
      unitBarcode1: '8934588014015',
      unitName2: 'Thùng',
      convRate2: 24,
      salePrice2: 108000,
      unitBarcode2: '',
      initialStock: 100,
      costPrice: 4000,
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="template-import-sanpham.xlsx"',
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  @Post('import')
  @Roles(UserRole.OWNER)
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: 2 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const allowed = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
      ];
      if (!allowed.includes(file.mimetype)) {
        cb(new BadRequestException('Only .xlsx/.xls files are accepted'), false);
        return;
      }
      cb(null, true);
    },
  }))
  async importExcel(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: { id: string },
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file Excel');
    }

    const workbook = new ExcelJS.Workbook();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(file.buffer as any);

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw new BadRequestException('File Excel không hợp lệ');
    }

    const rows: Array<{
      sku: string;
      name: string;
      barcode?: string;
      categoryName?: string;
      baseUnit: string;
      units: Array<{
        unitName: string;
        conversionRate: number;
        salePrice: number;
        barcode?: string;
      }>;
      initialStock?: number;
      costPrice?: number;
    }> = [];

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // skip header

      const sku = String(row.getCell(1).value ?? '').trim();
      const name = String(row.getCell(2).value ?? '').trim();
      const barcode = String(row.getCell(3).value ?? '').trim() || undefined;
      const categoryName =
        String(row.getCell(4).value ?? '').trim() || undefined;
      const baseUnit = String(row.getCell(5).value ?? '').trim();

      if (!sku || !name || !baseUnit) return;

      const units: Array<{
        unitName: string;
        conversionRate: number;
        salePrice: number;
        barcode?: string;
      }> = [];

      // Unit 1
      const unitName1 = String(row.getCell(6).value ?? '').trim();
      const convRate1 = Number(row.getCell(7).value ?? 1);
      const salePrice1 = Number(row.getCell(8).value ?? 0);
      const unitBarcode1 =
        String(row.getCell(9).value ?? '').trim() || undefined;
      if (unitName1) {
        units.push({
          unitName: unitName1,
          conversionRate: convRate1,
          salePrice: salePrice1,
          barcode: unitBarcode1,
        });
      }

      // Unit 2 (optional)
      const unitName2 = String(row.getCell(10).value ?? '').trim();
      const convRate2 = Number(row.getCell(11).value ?? 1);
      const salePrice2 = Number(row.getCell(12).value ?? 0);
      const unitBarcode2 =
        String(row.getCell(13).value ?? '').trim() || undefined;
      if (unitName2) {
        units.push({
          unitName: unitName2,
          conversionRate: convRate2,
          salePrice: salePrice2,
          barcode: unitBarcode2,
        });
      }

      if (units.length === 0) return;

      const initialStock =
        row.getCell(14).value != null
          ? Number(row.getCell(14).value)
          : undefined;
      const costPrice =
        row.getCell(15).value != null
          ? Number(row.getCell(15).value)
          : undefined;

      rows.push({ sku, name, barcode, categoryName, baseUnit, units, initialStock, costPrice });
    });

    if (rows.length === 0) {
      throw new BadRequestException('Không tìm thấy dữ liệu hợp lệ trong file');
    }

    return this.productsService.importFromExcel(rows, user.id);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.productsService.findById(id);
  }

  @Post()
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER, UserRole.STOCK_KEEPER)
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER)
  deactivate(@Param('id') id: string) {
    return this.productsService.deactivate(id);
  }

  @Post(':id/image')
  @Roles(UserRole.OWNER)
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './uploads/products',
        filename: (req, file, cb) => {
          const ext = extname(file.originalname);
          cb(null, `${req.params.id}${ext}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          cb(new BadRequestException('Chỉ chấp nhận file ảnh (jpg, png, webp)'), false);
          return;
        }
        cb(null, true);
      },
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadImage(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file ảnh');
    }
    const imageUrl = `/uploads/products/${file.filename}`;
    await this.productsService.update(id, { imageUrl });
    return { imageUrl };
  }

  @Post(':id/units')
  @Roles(UserRole.OWNER)
  addUnit(@Param('id') id: string, @Body() dto: CreateProductUnitDto) {
    return this.productsService.addUnit(id, dto);
  }

  @Patch(':id/units/:unitId')
  @Roles(UserRole.OWNER)
  updateUnit(
    @Param('id') id: string,
    @Param('unitId') unitId: string,
    @Body() dto: UpdateProductUnitDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.productsService.updateUnit(id, unitId, dto, user.id);
  }

  @Delete(':id/units/:unitId')
  @Roles(UserRole.OWNER)
  removeUnit(@Param('id') id: string, @Param('unitId') unitId: string) {
    return this.productsService.removeUnit(id, unitId);
  }

  @Get(':id/units/:unitId/price-history')
  @Roles(UserRole.OWNER)
  getPriceHistory(@Param('id') id: string, @Param('unitId') unitId: string) {
    return this.productsService.getPriceHistory(id, unitId);
  }
}
