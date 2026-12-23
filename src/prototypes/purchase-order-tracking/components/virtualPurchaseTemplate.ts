export const VIRTUAL_TEMPLATE_HEADERS = [
  '采购单号(必填)',
  '平台订单号(必填)',
  '在线产品编码(必填)',
  'SKU规格型号(必填)',
  '采购总额(必填)',
  '采购运费',
  '采购数量',
  '国内运单号',
  '采购产品规格',
  '采购渠道',
  '供应商名称',
  '备注',
];

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildCell(value: string): string {
  return `<td style="mso-number-format:'\\@'">${escapeHtml(value)}</td>`;
}

export function downloadVirtualTemplate(filename: string): void {
  const headHtml = VIRTUAL_TEMPLATE_HEADERS.map((header) => `<th>${escapeHtml(header)}</th>`).join('');
  const html = [
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">',
    '<head><meta charset="utf-8">',
    '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>虚拟采购单模板</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->',
    '</head><body>',
    '<table border="1" cellspacing="0" cellpadding="4">',
    `<thead><tr>${headHtml}</tr></thead>`,
    `<tbody><tr>${VIRTUAL_TEMPLATE_HEADERS.map(() => buildCell('')).join('')}</tr></tbody>`,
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

const AMOUNT_PATTERN = /^-?\d+(\.\d+)?$/;
const TWO_DECIMALS_PATTERN = /^\d+(\.\d{1,2})?$/;

export function validateAmountText(value: string, required: boolean): string {
  const text = String(value ?? '').trim();
  if (!text) return required ? '必填项，不能为空' : '';
  if (!AMOUNT_PATTERN.test(text)) return '金额格式不正确，请输入数字';
  if (Number(text) < 0) return '金额不能为负数';
  if (!TWO_DECIMALS_PATTERN.test(text)) return '金额最多保留 2 位小数';
  return '';
}

export function validateQtyText(value: string, required: boolean): string {
  const text = String(value ?? '').trim();
  if (!text) return required ? '必填项，不能为空' : '';
  if (!/^\d+$/.test(text) || Number(text) <= 0) return '采购数量必须为正整数';
  return '';
}
