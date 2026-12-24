export const COST_TEMPLATE_HEADERS = [
  '采购单号(必填)',
  '平台订单号(必填)',
  '线上产品编码(必填)',
  'SKU规格型号(必填)',
  '采购总额(必填)',
  '商品成本',
  '采购运费',
  '退款金额',
  '运费退费',
  '采购数量',
  '国内运单号',
  '采购产品规格',
  '采购渠道',
  '采购源链接',
  '供应商名称',
  '买手号',
  '采购账号',
  '备注',
];

function textOf(value: any): string {
  return value === null || value === undefined ? '' : String(value);
}

function amountOf(value: any): string {
  return value === null || value === undefined || value === 0 || value === '' ? '' : String(value);
}

function specText(row: any): string {
  const varietals = Array.isArray(row.saleSkuVarietals) ? row.saleSkuVarietals.filter(Boolean) : [];
  if (!varietals.length) return '';
  return varietals.map((item: any) => textOf(item.value)).filter(Boolean).join(' / ');
}

export function buildCostTemplateRows(rows: any[]): string[][] {
  return rows.map((row) => {
    const po = row.purchaseOrder || {};
    return [
      textOf(po.platformOrderNo),
      textOf(row.saleOrderNo || (row.saleOrder && row.saleOrder.orderNo)),
      textOf(row.saleItemCode),
      textOf(row.saleItemSku || row.purchaseItemSku),
      amountOf(po.orderAmount),
      amountOf(po.goodsCost),
      amountOf(po.shippingFee),
      amountOf(po.refundAmount),
      amountOf(po.shippingRefund),
      amountOf(row.purchaseQty),
      textOf(po.shippingNo),
      specText(row),
      textOf(po.platformName || po.platformCode),
      '',
      textOf(po.supplierName),
      textOf(po.buyerNo),
      textOf(po.purchaseAccountName || po.buyerAccount),
      textOf(row.purchaseRemark),
    ];
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCell(value: string): string {
  return `<td style="mso-number-format:'\\@'">${escapeHtml(value)}</td>`;
}

export function downloadCostTemplate(rows: any[], filename: string): void {
  const dataRows = buildCostTemplateRows(rows);
  const headHtml = COST_TEMPLATE_HEADERS.map((header) => `<th>${escapeHtml(header)}</th>`).join('');
  const bodyHtml = dataRows
    .map((cells) => `<tr>${cells.map(buildCell).join('')}</tr>`)
    .join('');
  const html = [
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">',
    '<head><meta charset="utf-8">',
    '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>采购成本模板</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->',
    '</head><body>',
    '<table border="1" cellspacing="0" cellpadding="4">',
    `<thead><tr>${headHtml}</tr></thead>`,
    `<tbody>${bodyHtml}</tbody>`,
    '</table></body></html>',
  ].join('');
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
