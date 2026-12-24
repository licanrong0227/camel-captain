export interface VirtualPurchaseRow {
  id: number;
  purchaseOrderNo: string;
  platformOrderNo: string;
  platformName: string;
  productCode: string;
  skuCode: string;
  productSpec: string;
  purchaseQty: string;
  totalAmount: string;
  goodsCost: string;
  shippingFee: string;
  supplierName: string;
  purchaseAccount: string;
  domesticTrackingNo: string;
  purchaseTime: string;
  createdAt: string;
  remark: string;
}

export function virtualRowKey(
  row: Pick<
    VirtualPurchaseRow,
    'purchaseOrderNo' | 'platformOrderNo' | 'productCode' | 'skuCode' | 'productSpec'
  >,
): string {
  const purchaseOrderNo = String(row.purchaseOrderNo ?? '').trim();
  const platformOrderNo = String(row.platformOrderNo ?? '').trim();
  const productCode = String(row.productCode ?? '').trim();
  const skuCode = String(row.skuCode ?? '').trim();
  if (platformOrderNo || productCode || skuCode) {
    return JSON.stringify(['platform', purchaseOrderNo, platformOrderNo, productCode, skuCode]);
  }
  return JSON.stringify(['offline', purchaseOrderNo, String(row.productSpec ?? '').trim()]);
}

const pad2 = (value: number) => String(value).padStart(2, '0');

export function formatVirtualDateTime(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(
    date.getMinutes(),
  )}:${pad2(date.getSeconds())}`;
}

function createdAtTime(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(value || '').trim());
  if (!match) return 0;
  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4]),
    Number(match[5]),
    Number(match[6] || 0),
  ).getTime();
}

export function nextVirtualCreatedAt(rows: Pick<VirtualPurchaseRow, 'createdAt'>[]): string {
  const latest = rows.reduce((max, row) => Math.max(max, createdAtTime(row.createdAt)), 0);
  return formatVirtualDateTime(new Date(Math.max(Date.now(), latest + 1000)));
}

export function sortVirtualRowsByCreatedAt<T extends Pick<VirtualPurchaseRow, 'createdAt'>>(rows: T[]): T[] {
  return [...rows].sort((a, b) => createdAtTime(b.createdAt) - createdAtTime(a.createdAt));
}

export const VIRTUAL_ORDERS: VirtualPurchaseRow[] = [
  {
    id: 1,
    purchaseOrderNo: 'VP202612180001',
    platformOrderNo: '3246901230001',
    platformName: '1688',
    productCode: 'SKU-A1001',
    skuCode: '黑-大号',
    productSpec: '颜色: 黑色 / 尺寸: 大号',
    purchaseQty: '12',
    totalAmount: '360',
    goodsCost: '342',
    shippingFee: '18',
    domesticTrackingNo: 'SF1234567890001',
    supplierName: '广州箱包工厂',
    purchaseAccount: '1688-测试账号A',
    purchaseTime: '2026-12-18 10:20:00',
    createdAt: '2026-12-18 10:25:00',
    remark: '首单试样',
  },
  {
    id: 2,
    purchaseOrderNo: 'VP202612180002',
    platformOrderNo: '3246901230002',
    platformName: '线下采购',
    productCode: 'SKU-B2002',
    skuCode: '银-小号',
    productSpec: '颜色: 银色 / 尺寸: 小号',
    purchaseQty: '5',
    totalAmount: '225.5',
    goodsCost: '',
    shippingFee: '',
    domesticTrackingNo: '',
    supplierName: '深圳皮具供应商',
    purchaseAccount: '线下账号',
    purchaseTime: '2026-12-18 15:40:00',
    createdAt: '2026-12-18 15:45:00',
    remark: '现场提货',
  },
  {
    id: 3,
    purchaseOrderNo: 'VP202612190001',
    platformOrderNo: '3246901230003',
    platformName: '1688',
    productCode: 'SKU-C3003',
    skuCode: '棕-中号',
    productSpec: '颜色: 棕色 / 尺寸: 中号',
    purchaseQty: '8',
    totalAmount: '168.8',
    goodsCost: '156.8',
    shippingFee: '12',
    domesticTrackingNo: 'ZTO345678900001',
    supplierName: '义乌箱包厂',
    purchaseAccount: '1688-测试账号A',
    purchaseTime: '2026-12-19 09:10:00',
    createdAt: '2026-12-19 09:16:00',
    remark: '',
  },
  {
    id: 4,
    purchaseOrderNo: 'VP202612190002',
    platformOrderNo: '3246901230004',
    platformName: '拼多多',
    productCode: 'SKU-D4004',
    skuCode: '白-均码',
    productSpec: '颜色: 白色 / 尺码: 均码',
    purchaseQty: '20',
    totalAmount: '99',
    goodsCost: '91',
    shippingFee: '8',
    domesticTrackingNo: 'SF4567890120004',
    supplierName: '杭州服饰供应商',
    purchaseAccount: '拼多多账号',
    purchaseTime: '2026-12-19 11:30:00',
    createdAt: '2026-12-19 11:35:00',
    remark: '活动备货',
  },
  {
    id: 5,
    purchaseOrderNo: 'VP202612190003',
    platformOrderNo: '3246901230005',
    platformName: '淘宝',
    productCode: 'SKU-E5005',
    skuCode: '粉-大号',
    productSpec: '颜色: 粉色 / 尺寸: 大号',
    purchaseQty: '3',
    totalAmount: '150.6',
    goodsCost: '144.6',
    shippingFee: '6',
    domesticTrackingNo: 'YD5678901230005',
    supplierName: '广州箱包工厂',
    purchaseAccount: '淘宝账号',
    purchaseTime: '2026-12-19 14:05:00',
    createdAt: '2026-12-19 14:10:00',
    remark: '',
  },
  {
    id: 6,
    purchaseOrderNo: 'VP202612200001',
    platformOrderNo: '3246901230006',
    platformName: '线下采购',
    productCode: 'SKU-F6006',
    skuCode: '蓝-均码',
    productSpec: '颜色: 蓝色 / 尺码: 均码',
    purchaseQty: '15',
    totalAmount: '270',
    goodsCost: '250',
    shippingFee: '20',
    domesticTrackingNo: 'JT6789012340006',
    supplierName: '义乌饰品厂',
    purchaseAccount: '线下账号',
    purchaseTime: '2026-12-20 08:50:00',
    createdAt: '2026-12-20 08:55:00',
    remark: '现金支付',
  },
  {
    id: 7,
    purchaseOrderNo: 'VP202612200002',
    platformOrderNo: '3246901230007',
    platformName: '1688',
    productCode: 'SKU-G7007',
    skuCode: '绿-中号',
    productSpec: '颜色: 绿色 / 尺寸: 中号',
    purchaseQty: '6',
    totalAmount: '132.24',
    goodsCost: '122.24',
    shippingFee: '10',
    domesticTrackingNo: 'SF7890123450007',
    supplierName: '深圳皮具供应商',
    purchaseAccount: '1688-测试账号B',
    purchaseTime: '2026-12-20 13:15:00',
    createdAt: '2026-12-20 13:20:00',
    remark: '',
  },
  {
    id: 8,
    purchaseOrderNo: 'VP202612200003',
    platformOrderNo: '3246901230008',
    platformName: '1688',
    productCode: 'SKU-H8008',
    skuCode: '红-小号',
    productSpec: '颜色: 红色 / 尺寸: 小号',
    purchaseQty: '10',
    totalAmount: '185',
    goodsCost: '',
    shippingFee: '',
    domesticTrackingNo: '',
    supplierName: '杭州服饰供应商',
    purchaseAccount: '1688-测试账号B',
    purchaseTime: '2026-12-20 16:45:00',
    createdAt: '2026-12-20 16:50:00',
    remark: '补单',
  },
  {
    id: 9,
    purchaseOrderNo: 'VP202612210001',
    platformOrderNo: '3246901230009',
    platformName: '拼多多',
    productCode: 'SKU-J9009',
    skuCode: '灰-大号',
    productSpec: '颜色: 灰色 / 尺寸: 大号',
    purchaseQty: '4',
    totalAmount: '96.8',
    goodsCost: '88.8',
    shippingFee: '8',
    domesticTrackingNo: 'ZTO9012345670009',
    supplierName: '义乌饰品厂',
    purchaseAccount: '拼多多账号',
    purchaseTime: '2026-12-21 09:25:00',
    createdAt: '2026-12-21 09:30:00',
    remark: '',
  },
  {
    id: 10,
    purchaseOrderNo: 'VP202612210002',
    platformOrderNo: '3246901230010',
    platformName: '线下采购',
    productCode: 'SKU-K1010',
    skuCode: '杏-均码',
    productSpec: '颜色: 杏色 / 尺码: 均码',
    purchaseQty: '7',
    totalAmount: '210',
    goodsCost: '',
    shippingFee: '',
    domesticTrackingNo: 'SF0123456780010',
    supplierName: '广州箱包工厂',
    purchaseAccount: '线下账号',
    purchaseTime: '2026-12-21 11:55:00',
    createdAt: '2026-12-21 12:00:00',
    remark: '供应商送货上门',
  },
  {
    id: 11,
    purchaseOrderNo: 'VP202612210003',
    platformOrderNo: '3246901230011',
    platformName: '淘宝',
    productCode: 'SKU-L1101',
    skuCode: '藏青-中号',
    productSpec: '颜色: 藏青 / 尺寸: 中号',
    purchaseQty: '9',
    totalAmount: '243.72',
    goodsCost: '228.72',
    shippingFee: '15',
    domesticTrackingNo: 'YD1234567890011',
    supplierName: '深圳皮具供应商',
    purchaseAccount: '淘宝账号',
    purchaseTime: '2026-12-21 15:20:00',
    createdAt: '2026-12-21 15:25:00',
    remark: '',
  },
  {
    id: 12,
    purchaseOrderNo: 'VP202612220001',
    platformOrderNo: '3246901230012',
    platformName: '1688',
    productCode: 'SKU-M1202',
    skuCode: '卡其-大号',
    productSpec: '颜色: 卡其 / 尺寸: 大号',
    purchaseQty: '2',
    totalAmount: '76',
    goodsCost: '71',
    shippingFee: '5',
    domesticTrackingNo: 'JT2345678900012',
    supplierName: '义乌箱包厂',
    purchaseAccount: '1688-测试账号A',
    purchaseTime: '2026-12-22 10:05:00',
    createdAt: '2026-12-22 10:10:00',
    remark: '加急发货',
  },
];
