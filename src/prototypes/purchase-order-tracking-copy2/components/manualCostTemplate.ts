export interface ManualCostTemplateGoods {
  title: string;
  platformOrderNo: string;
  productCode: string;
  skuCode: string;
  productSpec: string;
  planQty: number | string;
  actualQty: string;
  unitPrice: string;
  goodsCost: string;
}

export interface ManualCostTemplateData {
  orderNo: string;
  supplier: string;
  channel: string;
  purchaseTime: string;
  trackingNo: string;
  goods: ManualCostTemplateGoods[];
}

export const MANUAL_COST_TEMPLATE_HEADERS = [
  '商品',
  '平台订单号',
  '线上产品编码',
  'SKU规格型号',
  '采购产品规格',
  '计划数量',
  '实际采购数量',
  '采购单价',
  '商品成本',
];

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCell(value: string | number): string {
  return `<td style="mso-number-format:'\\@'">${escapeHtml(String(value ?? ''))}</td>`;
}

export function downloadManualCostTemplate(data: ManualCostTemplateData): void {
  const orderRows: [string, string][] = [
    ['采购单号', data.orderNo],
    ['供应商', data.supplier],
    ['采购渠道', data.channel],
    ['采购时间', data.purchaseTime],
    ['国内运单号', data.trackingNo],
  ];
  const orderHtml = orderRows
    .map(([label, value]) => `<tr><th>${escapeHtml(label)}</th>${buildCell(value)}</tr>`)
    .join('');
  const headHtml = MANUAL_COST_TEMPLATE_HEADERS.map((header) => `<th>${escapeHtml(header)}</th>`).join('');
  const bodyHtml = data.goods
    .map(
      (item) =>
        `<tr>${[
          item.title,
          item.platformOrderNo,
          item.productCode,
          item.skuCode,
          item.productSpec,
          item.planQty,
          item.actualQty,
          item.unitPrice,
          item.goodsCost,
        ]
          .map(buildCell)
          .join('')}</tr>`,
    )
    .join('');
  const html = [
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">',
    '<head><meta charset="utf-8">',
    '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>手工采购单成本</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->',
    '</head><body>',
    '<table border="1" cellspacing="0" cellpadding="4">',
    `<tbody>${orderHtml}</tbody>`,
    '</table><br/>',
    '<table border="1" cellspacing="0" cellpadding="4">',
    `<thead><tr>${headHtml}</tr></thead>`,
    `<tbody>${bodyHtml}</tbody>`,
    '</table></body></html>',
  ].join('');
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${data.orderNo}-采购成本表格.xls`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
