export function printReceipt(contentHtml: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(`
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        @page {
          size: 80mm auto;
          margin: 0;
        }
        body {
          font-family: 'Courier New', Courier, monospace;
          font-size: 12px;
          line-height: 1.4;
          padding: 4mm;
          margin: 0;
          width: 72mm;
          color: #000;
        }
        .receipt-center { text-align: center; }
        .receipt-bold { font-weight: bold; }
        .receipt-divider { border: none; border-top: 1px dashed #000; margin: 4px 0; }
        .receipt-divider-solid { border: none; border-top: 1px solid #000; margin: 4px 0; }
        .receipt-row { display: flex; justify-content: space-between; }
        .receipt-total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 13px; }
        .receipt-item-name { flex: 1; margin-right: 4px; }
        .receipt-item-qty { width: 20px; text-align: right; margin-right: 4px; }
        .receipt-item-amount { width: 70px; text-align: right; }
        .receipt-footer { text-align: center; margin-top: 6px; }
      </style>
    </head>
    <body>${contentHtml}</body>
    </html>
  `);
  doc.close();

  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();

  setTimeout(() => {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  }, 1000);
}
