export const VIRTUAL_TEMPLATE_HEADERS = [
  '采购单号(必填)',
  '平台订单号',
  '线上产品编码',
  'SKU规格型号',
  '采购总额(必填)',
  '商品成本',
  '采购运费',
  '采购数量(必填)',
  '国内运单号',
  '采购产品规格(必填)',
  '采购渠道',
  '供应商名称',
  '采购时间',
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
    '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>补录采购单模板</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->',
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

export function validateDateTimeText(value: string, required: boolean): string {
  const text = String(value ?? '').trim();
  if (!text) return required ? '必填项，不能为空' : '';
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(text);
  if (!match) return '采购时间格式不正确，请按 YYYY-MM-DD HH:mm:ss 填写';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4] || 0);
  const minute = Number(match[5] || 0);
  const second = Number(match[6] || 0);
  const date = new Date(year, month - 1, day);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '采购时间格式不正确，请按 YYYY-MM-DD HH:mm:ss 填写';
  }
  return '';
}
