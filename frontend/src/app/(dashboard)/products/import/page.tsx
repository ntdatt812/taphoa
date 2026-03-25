'use client';

import { useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Download, Upload, FileSpreadsheet, X, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useImportProducts } from '@/hooks/use-products';
import { productsService } from '@/services/products.service';

interface ParsedRow {
  sku: string;
  name: string;
  barcode: string;
  categoryName: string;
  baseUnit: string;
  unitName1: string;
  convRate1: string;
  salePrice1: string;
  unitName2: string;
  convRate2: string;
  salePrice2: string;
  initialStock: string;
  costPrice: string;
}

export default function ImportProductsPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ParsedRow[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [result, setResult] = useState<{
    created: number;
    updated: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importMutation = useImportProducts();

  const parsePreview = useCallback(async (f: File) => {
    // Use SheetJS-like approach: read as ArrayBuffer, parse manually
    // Since we don't have SheetJS on frontend, show file name + row count placeholder
    // We'll just show the file is ready and trust backend parsing
    setPreview([]);
    setResult(null);
  }, []);

  const handleFile = useCallback(
    (f: File) => {
      if (!f.name.match(/\.(xlsx|xls)$/i)) {
        toast.error('Chỉ chấp nhận file .xlsx hoặc .xls');
        return;
      }
      setFile(f);
      setResult(null);
      parsePreview(f);
    },
    [parsePreview],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile],
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await productsService.downloadTemplate();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'template-import-sanpham.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Không thể tải template');
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast.error('Vui lòng chọn file trước');
      return;
    }
    try {
      const res = await importMutation.mutateAsync(file);
      const data = (res as any).data ?? res;
      setResult(data);
      if (data.errors.length === 0) {
        toast.success(`Import thành công: ${data.created} thêm mới, ${data.updated} cập nhật`);
      } else {
        toast.warning(`Import hoàn tất với ${data.errors.length} lỗi`);
      }
    } catch {
      toast.error('Import thất bại. Vui lòng kiểm tra lại file');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/products">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-foreground">Import sản phẩm từ Excel</h1>
      </div>

      {/* Template download */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bước 1: Tải template</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Tải file mẫu Excel, điền thông tin sản phẩm theo đúng định dạng, sau đó upload lại.
          </p>
          <Button variant="outline" onClick={handleDownloadTemplate}>
            <Download className="w-4 h-4 mr-2" />
            Tải template Excel
          </Button>
        </CardContent>
      </Card>

      {/* File upload */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bước 2: Chọn file Excel</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className={`border-2 border-dashed rounded-lg p-10 text-center cursor-pointer transition-colors ${
              isDragging
                ? 'border-blue-500 bg-blue-50'
                : 'border-border hover:border-muted-foreground hover:bg-muted'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleInputChange}
            />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileSpreadsheet className="w-8 h-8 text-green-600" />
                <div className="text-left">
                  <p className="font-medium text-foreground">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  type="button"
                  className="ml-2 p-1 rounded hover:bg-muted"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setPreview([]);
                    setResult(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload className="w-10 h-10 text-muted-foreground mx-auto" />
                <p className="text-foreground font-medium">Kéo thả file vào đây</p>
                <p className="text-sm text-muted-foreground">hoặc click để chọn file .xlsx</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Import button */}
      <div className="flex justify-end gap-3">
        <Link href="/products">
          <Button variant="outline">Huỷ</Button>
        </Link>
        <Button
          onClick={handleImport}
          disabled={!file || importMutation.isPending}
          className="min-w-[120px]"
        >
          {importMutation.isPending ? (
            'Đang import...'
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              Import
            </>
          )}
        </Button>
      </div>

      {/* Results */}
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kết quả import</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-6">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">{result.created}</span>
                <span className="text-sm">thêm mới</span>
              </div>
              <div className="flex items-center gap-2 text-blue-700">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">{result.updated}</span>
                <span className="text-sm">cập nhật</span>
              </div>
              {result.errors.length > 0 && (
                <div className="flex items-center gap-2 text-red-600">
                  <AlertCircle className="w-5 h-5" />
                  <span className="font-medium">{result.errors.length}</span>
                  <span className="text-sm">lỗi</span>
                </div>
              )}
            </div>

            {result.errors.length > 0 && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-4">
                <p className="text-sm font-medium text-red-700 mb-2">Chi tiết lỗi:</p>
                <ul className="space-y-1">
                  {result.errors.map((err, i) => (
                    <li key={i} className="text-sm text-red-600 flex items-start gap-2">
                      <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      {err}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.errors.length === 0 && (
              <div className="flex gap-3">
                <Link href="/products">
                  <Button size="sm">Xem danh sách sản phẩm</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
