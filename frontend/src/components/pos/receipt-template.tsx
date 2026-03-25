'use client';

import * as React from 'react';
import { Sale } from '@/types';

interface StoreInfo {
  name: string;
  address: string;
  phone: string;
}

interface ReceiptTemplateProps {
  sale: Sale;
  storeInfo: StoreInfo;
  paperWidth?: '58mm' | '80mm';
}

/** Max chars per line: 58mm ~32, 80mm ~48 */
function padLine(left: string, right: string, totalWidth: number): string {
  const gap = totalWidth - left.length - right.length;
  if (gap <= 0) return left + ' ' + right;
  return left + ' '.repeat(gap) + right;
}

function formatAmt(n: number): string {
  return n.toLocaleString('vi-VN');
}

function formatDateVN(dateStr: string): string {
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function ReceiptTemplate({ sale, storeInfo, paperWidth = '80mm' }: ReceiptTemplateProps) {
  const colWidth = paperWidth === '58mm' ? 32 : 48;
  const divider = '─'.repeat(colWidth);
  const dividerDouble = '═'.repeat(colWidth);
  const changeAmount = Math.max(0, sale.paidAmount - sale.totalAmount);

  return (
    <div
      style={{
        fontFamily: "'Courier New', Courier, monospace",
        fontSize: paperWidth === '58mm' ? '11px' : '12px',
        lineHeight: '1.4',
        whiteSpace: 'pre',
        width: paperWidth === '58mm' ? '58mm' : '80mm',
        padding: '4mm',
        color: '#000',
        background: '#fff',
      }}
    >
      {/* Store header */}
      <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: paperWidth === '58mm' ? '12px' : '14px' }}>
        {storeInfo.name}
      </div>
      <div style={{ textAlign: 'center' }}>{storeInfo.address}</div>
      <div style={{ textAlign: 'center' }}>{'ĐT: ' + storeInfo.phone}</div>
      <div>{divider}</div>

      {/* Sale info */}
      <div>{'HĐ: ' + sale.code}</div>
      <div>{'Ngày: ' + formatDateVN(sale.soldAt)}</div>
      {sale.creator && <div>{'Thu ngân: ' + sale.creator.fullName}</div>}
      <div>{'KH: ' + (sale.customer?.name ?? 'Khách lẻ')}</div>
      <div>{divider}</div>

      {/* Items header */}
      <div style={{ display: 'flex' }}>
        <span style={{ width: '24px' }}>SL</span>
        <span style={{ flex: 1 }}>Sản phẩm</span>
        <span style={{ width: '80px', textAlign: 'right' }}>Thành tiền</span>
      </div>
      <div>{divider}</div>

      {/* Items */}
      {sale.items?.map((item) => {
        const itemTotal = item.unitPrice * item.quantity - (item.discount ?? 0) * item.quantity;
        const productName = item.product?.name ?? '—';
        const amtStr = formatAmt(itemTotal);
        const nameMaxLen = colWidth - 4 - amtStr.length - 2;
        const truncatedName = productName.length > nameMaxLen
          ? productName.slice(0, nameMaxLen - 1) + '…'
          : productName;
        return (
          <div key={item.id}>
            <div style={{ display: 'flex' }}>
              <span style={{ width: '24px' }}>{item.quantity}</span>
              <span style={{ flex: 1 }}>{truncatedName}</span>
              <span style={{ width: '80px', textAlign: 'right' }}>{amtStr}</span>
            </div>
            {item.unitName && (
              <div style={{ paddingLeft: '24px', fontSize: '10px', color: '#555' }}>
                {item.unitName}
                {item.discount > 0 ? `  CK: ${formatAmt(item.discount)}/ĐV` : ''}
              </div>
            )}
          </div>
        );
      })}
      <div>{divider}</div>

      {/* Subtotal / discount */}
      <div>{padLine('Tạm tính:', formatAmt(sale.subtotal), colWidth)}</div>
      {sale.discountAmount > 0 && (
        <div>{padLine('Chiết khấu:', '-' + formatAmt(sale.discountAmount), colWidth)}</div>
      )}
      <div>{dividerDouble}</div>

      {/* Grand total */}
      <div style={{ fontWeight: 'bold' }}>
        {padLine('TỔNG CỘNG:', formatAmt(sale.totalAmount), colWidth)}
      </div>
      <div>{padLine('Tiền khách:', formatAmt(sale.paidAmount), colWidth)}</div>
      {changeAmount > 0 && (
        <div>{padLine('Tiền thừa:', formatAmt(changeAmount), colWidth)}</div>
      )}
      {sale.debtAmount > 0 && (
        <div>{padLine('Còn nợ:', formatAmt(sale.debtAmount), colWidth)}</div>
      )}
      <div>{divider}</div>

      {/* Footer */}
      <div style={{ textAlign: 'center' }}>Cảm ơn quý khách! Hẹn gặp lại.</div>
      <div style={{ textAlign: 'center' }}>{'='.repeat(colWidth)}</div>
    </div>
  );
}

/** Render receipt to an HTML string suitable for printReceipt() */
export function renderReceiptHtml(sale: Sale, storeInfo: StoreInfo, paperWidth: '58mm' | '80mm' = '80mm'): string {
  const colWidth = paperWidth === '58mm' ? 32 : 48;
  const divider = '─'.repeat(colWidth);
  const dividerDouble = '═'.repeat(colWidth);
  const changeAmount = Math.max(0, sale.paidAmount - sale.totalAmount);

  function formatDateVNLocal(dateStr: string): string {
    const d = new Date(dateStr);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
  }

  function pad(left: string, right: string): string {
    return padLine(left, right, colWidth);
  }

  const itemRows = (sale.items ?? []).map((item) => {
    const itemTotal = item.unitPrice * item.quantity - (item.discount ?? 0) * item.quantity;
    const productName = item.product?.name ?? '—';
    const amtStr = formatAmt(itemTotal);
    const nameMaxLen = colWidth - 4 - amtStr.length - 2;
    const truncatedName = productName.length > nameMaxLen
      ? productName.slice(0, nameMaxLen - 1) + '…'
      : productName;
    const unitLine = item.unitName
      ? `<div class="item-unit">${item.unitName}${item.discount > 0 ? `  CK: ${formatAmt(item.discount)}/ĐV` : ''}</div>`
      : '';
    return `<div class="item-row"><span class="qty">${item.quantity}</span><span class="name">${truncatedName}</span><span class="amount">${amtStr}</span></div>${unitLine}`;
  }).join('');

  const discountRow = sale.discountAmount > 0
    ? `<div>${pad('Chiết khấu:', '-' + formatAmt(sale.discountAmount))}</div>`
    : '';

  const changeRow = changeAmount > 0
    ? `<div>${pad('Tiền thừa:', formatAmt(changeAmount))}</div>`
    : '';

  const debtRow = sale.debtAmount > 0
    ? `<div>${pad('Còn nợ:', formatAmt(sale.debtAmount))}</div>`
    : '';

  const cashierRow = sale.creator
    ? `<div>Thu ngân: ${sale.creator.fullName}</div>`
    : '';

  return `
<style>
  body { font-size: ${paperWidth === '58mm' ? '11px' : '12px'}; }
  .center { text-align: center; }
  .bold { font-weight: bold; }
  .store-name { text-align: center; font-weight: bold; font-size: ${paperWidth === '58mm' ? '13px' : '15px'}; }
  .item-row { display: flex; }
  .item-row .qty { width: 24px; }
  .item-row .name { flex: 1; }
  .item-row .amount { width: 80px; text-align: right; }
  .item-unit { padding-left: 24px; font-size: 10px; color: #555; }
  .total-row { font-weight: bold; }
</style>
<div class="store-name">${storeInfo.name}</div>
<div class="center">${storeInfo.address}</div>
<div class="center">ĐT: ${storeInfo.phone}</div>
<div>${divider}</div>
<div>HĐ: ${sale.code}</div>
<div>Ngày: ${formatDateVNLocal(sale.soldAt)}</div>
${cashierRow}
<div>KH: ${sale.customer?.name ?? 'Khách lẻ'}</div>
<div>${divider}</div>
<div class="item-row"><span class="qty">SL</span><span class="name">Sản phẩm</span><span class="amount">T.Tiền</span></div>
<div>${divider}</div>
${itemRows}
<div>${divider}</div>
<div>${pad('Tạm tính:', formatAmt(sale.subtotal))}</div>
${discountRow}
<div>${dividerDouble}</div>
<div class="total-row">${pad('TỔNG CỘNG:', formatAmt(sale.totalAmount))}</div>
<div>${pad('Tiền khách:', formatAmt(sale.paidAmount))}</div>
${changeRow}
${debtRow}
<div>${divider}</div>
<div class="center">Cảm ơn quý khách! Hẹn gặp lại.</div>
<div class="center">${'='.repeat(colWidth)}</div>
`;
}
