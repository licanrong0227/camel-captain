import ordersJson from './orders.json';
import { VIRTUAL_ORDERS, type VirtualPurchaseRow } from './virtualOrders';

export type PurchaseMethod = 'online' | 'invite' | 'manual';
export type PurchaseLifecycle = 'purchasing' | 'completed' | 'archived' | 'void';

export const PURCHASE_METHOD_LABELS: Record<PurchaseMethod, string> = {
  online: '线上采购',
  invite: '邀约采购',
  manual: '手工采购',
};

export const PURCHASE_LIFECYCLE_LABELS: Record<PurchaseLifecycle, string> = {
  purchasing: '采购中',
  completed: '采购完成',
  archived: '已归档',
  void: '已作废',
};

export const SYS_SUPPLIERS = ['测试供应商', '李灿荣供应商', '广州箱包工厂', '深圳皮具供应商', '义乌箱包厂', '杭州服饰供应商', '义乌饰品厂', '东莞市长安迈泽服装厂', '义乌市晨光服饰有限公司', '广州白云区皮具厂', '温州市瓯海区鞋业有限公司', '杭州市临平区服饰厂'];

export const PURCHASE_METHOD_OPTIONS: { label: string; value: '' | PurchaseMethod }[] = [
  { label: '全部', value: '' },
  { label: '线上采购', value: 'online' },
  { label: '邀约采购', value: 'invite' },
  { label: '手工采购', value: 'manual' },
];

export const PURCHASE_LIFECYCLE_TABS: { lifecycle: '' | PurchaseLifecycle; label: string }[] = [
  { lifecycle: '', label: '全部' },
  { lifecycle: 'purchasing', label: '采购中' },
  { lifecycle: 'completed', label: '采购完成' },
  { lifecycle: 'archived', label: '已归档' },
  { lifecycle: 'void', label: '已作废' },
];

export interface PurchaseAdjustment {
  name: string;
  mode: 'add' | 'minus';
  value: number;
}

export interface PurchaseGoodsItem {
  key: string;
  title: string;
  image: string;
  platformOrderNo: string;
  productCode: string;
  skuCode: string;
  productSpec: string;
  planQty: number;
  actualQty: string;
  unitPrice: string;
  goodsCost?: string;
  trackingNo: string;
  adjustments?: PurchaseAdjustment[];
  closedQty?: number;
  closedReason?: string;
}

export interface PurchaseCostLog {
  id: string;
  time: string;
  action: string;
  detail: string;
}

export interface PurchaseRecord {
  id: string;
  orderNo: string;
  method: PurchaseMethod;
  lifecycle: PurchaseLifecycle;
  channel: string;
  suppliers: string[];
  purchasers: string[];
  planQty: number;
  actualQty: number;
  createdAt: string;
  purchaseTime: string;
  shippingFee: string;
  trackingNo: string;
  remark: string;
  voidReason?: string;
  costSyncedAt?: string;
  costLogs?: PurchaseCostLog[];
  goods: PurchaseGoodsItem[];
}

export function summarizeList(list: string[], unit: string): string {
  if (!list.length) return '-';
  return list.length === 1 ? list[0] : `${list[0]} 等${list.length}${unit}`;
}

function decodeHtmlEntities(value: string): string {
  return String(value || '')
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function normalizeDateTime(value: any): string {
  const text = String(value || '').trim();
  if (!text) return '';
  const matched = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(text);
  if (matched) {
    return `${matched[1]}-${matched[2]}-${matched[3]} ${matched[4]}:${matched[5]}:${matched[6] || '00'}`;
  }
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}:${pad(date.getSeconds())}`;
}

function uniqueValues(values: any[]): string[] {
  const result: string[] = [];
  values.forEach((raw) => {
    const value = String(raw ?? '').trim();
    if (value && value !== '-' && !result.includes(value)) result.push(value);
  });
  return result;
}

function specTextOfRow(row: Record<string, any>): string {
  const varietals = Array.isArray(row.saleSkuVarietals) ? row.saleSkuVarietals.filter(Boolean) : [];
  if (!varietals.length) return '';
  return varietals
    .map((item: any) => {
      const label = String(item.label || '').trim();
      const value = String(item.value || '').trim();
      return label && value ? `${label}: ${value}` : value || label;
    })
    .filter(Boolean)
    .join(' / ');
}

function buildSystemRecords(): PurchaseRecord[] {
  const rows: Record<string, any>[] = Array.isArray((ordersJson as any).rows) ? (ordersJson as any).rows : [];
  const grouped = new Map<string, Record<string, any>[]>();
  rows.forEach((row) => {
    const po = row.purchaseOrder || {};
    const orderNo = String(po.orderNo || '').trim();
    if (!orderNo) return;
    if (!grouped.has(orderNo)) grouped.set(orderNo, []);
    grouped.get(orderNo)!.push(row);
  });

  const records: PurchaseRecord[] = [];
  grouped.forEach((list, orderNo) => {
    const firstPo = list[0].purchaseOrder || {};
    const channelName = String(firstPo.platformName || '');
    const channelCode = String(firstPo.platformCode || '');
    const method: PurchaseMethod =
      channelName === '邀约采购' ? 'invite' : channelCode === 'offline' || channelName === '线下采购' ? 'manual' : 'online';
    const statuses = list.map((row) => String(row.statusText || '').trim());
    const effectiveRows = list.filter((row) => !['已作废', '已拒绝'].includes(String(row.statusText || '').trim()));
    const allVoid = statuses.length > 0 && statuses.every((status) => status === '已作废');
    const allRejected = !allVoid && statuses.length > 0 && effectiveRows.length === 0;
    const allDone =
      !allVoid &&
      !allRejected &&
      effectiveRows.length > 0 &&
      effectiveRows.every((row) => ['已入库', '已出库', '已关闭'].includes(String(row.statusText || '').trim()));
    const lifecycle: PurchaseLifecycle = allVoid ? 'void' : allDone || allRejected ? 'completed' : 'purchasing';
    const supplyActual = (row: Record<string, any>): number => {
      const purchaseQty = Number(row.purchaseQty) || 0;
      const supplyStatus = Number(row.supplyStatus);
      const supplyQty = Number(row.supplyQty) || 0;
      if (supplyStatus === 0) return 0;
      if ((supplyStatus === 1 || supplyStatus === 2) && supplyQty > 0) return supplyQty;
      return purchaseQty;
    };
    const actualQty = effectiveRows.reduce((sum, row) => sum + supplyActual(row), 0);
    const planQty = list.reduce((sum, row) => sum + (Number(row.purchaseQty) || 0), 0);

    const goods: PurchaseGoodsItem[] = list.map((row, index) => {
      const po = row.purchaseOrder || {};
      const effective = effectiveRows.includes(row);
      const rawPrice = Number(row.price);
      const unitPrice = Number.isFinite(rawPrice) && rawPrice > 0
        ? rawPrice
        : 12 + ((Number(row.id) || index) % 5) * 7;
      const rowActual = effective ? supplyActual(row) : 0;
      return {
        key: `${orderNo}-${row.id ?? index}`,
        title: decodeHtmlEntities(String(row.saleItemName || '')),
        image: String(row.image || ''),
        platformOrderNo: String(row.saleOrderNo || ''),
        productCode: String(row.saleItemCode || ''),
        skuCode: String(row.saleItemSku || ''),
        productSpec: specTextOfRow(row),
        planQty: Number(row.purchaseQty) || 0,
        actualQty: effective ? String(rowActual) : '',
        unitPrice: unitPrice.toFixed(2),
        goodsCost: effective && rowActual > 0 ? (Math.round(unitPrice * rowActual * 100) / 100).toFixed(2) : '',
        trackingNo: String(po.shippingNo || ''),
      };
    });

    records.push({
      id: `sys-${orderNo}`,
      orderNo,
      method,
      lifecycle,
      channel: String(firstPo.platformName || firstPo.platformCode || ''),
      suppliers: uniqueValues(list.map((row) => (row.purchaseOrder || {}).supplierName)),
      purchasers: uniqueValues(list.map((row) => row.userNickname)),
      planQty,
      actualQty,
      createdAt: normalizeDateTime(firstPo.createdAt || firstPo.orderDate),
      purchaseTime: normalizeDateTime(firstPo.orderDate || firstPo.createdAt),
      shippingFee: firstPo.shippingFee === undefined || firstPo.shippingFee === null ? '' : String(firstPo.shippingFee),
      trackingNo: String(firstPo.shippingNo || ''),
      remark: '',
      goods,
    });
  });
  return records;
}

const MANUAL_PRODUCT_POOL: { title: string; image: string }[] = [
  {
    title: 'Designer Cow Leather Quilted Drawstring Bucket Bag',
    image: 'https://image.dhgate.com/f3/albu/bw/y/02/72e01dd2-3bf7-4eef-a81e-4421515084b4.jpg',
  },
  {
    title: 'Fashion Patent Leather Crossbody Bag Heart Pearl Hardware Gold Chain',
    image: 'https://image.dhgate.com/f3/albu/bw/l/22/448e4174-1166-4072-bed1-6bd87d3b41a4.png',
  },
  {
    title: 'Women Tassel Handbags Large Shoulder Crossbody Tote Bag',
    image: 'https://image.dhgate.com/f3/albu/bw/n/16/c4721f75-75d8-4638-bebf-6d82ec6bd5db.jpg',
  },
  {
    title: 'Cross Border Couple Sandals Soft Sole Casual Shoes',
    image: 'https://image.dhgate.com/f3/albu/bw/n/15/6d70f277-ea53-4b1b-bee0-58801d87c3f6.jpg',
  },
  {
    title: 'Hot Girl Motorcycle Bag Large Capacity Commuter Shoulder Bag',
    image: 'https://image.dhgate.com/f3/albu/bw/n/16/0d9035a1-17f4-4a96-b3e7-df495a00e6e9.jpg',
  },
  {
    title: 'Soft Suede Biker Bag Mini Crossbody Handbag',
    image: 'https://image.dhgate.com/f3/albu/bw/n/16/6f7d0eaf-4cdf-4c3c-866e-17955a4521af.jpg',
  },
  {
    title: 'Quilted Leather Flap Shoulder Bag Vintage Sheepskin Crossbody Purse',
    image: 'https://image.dhgate.com/f3/albu/bw/s/17/011424b2-7a5c-4856-9532-567402f67afd.jpeg',
  },
  {
    title: 'Monogram Canvas Luxury Tote Bag Large Capacity Top Handle',
    image: 'https://image.dhgate.com/f3/albu/bw/g/01/4339ab29-f15e-4dcb-b55f-1d840a52963e.jpg',
  },
  {
    title: 'Parachute Nylon Messenger Bag Crossbody Shoulder Bag',
    image: 'https://image.dhgate.com/f3/albu/bw/s/06/986d18d1-9c25-4fbd-ba90-1b9fb3986a35.jpeg',
  },
  {
    title: 'Diamond-encrusted Fashion Women Shoulder Bag',
    image: 'https://image.dhgate.com/f3/albu/bw/m/26/549f0e74-9251-457f-b631-540ed33fde68.jpeg',
  },
];

function virtualUnitPrice(row: VirtualPurchaseRow): string {
  const qty = Number(row.purchaseQty);
  const total = Number(row.totalAmount);
  if (!qty || !Number.isFinite(qty) || !Number.isFinite(total)) return '';
  return (Math.round((total / qty) * 100) / 100).toFixed(2);
}

export function buildVirtualPurchaseRecords(rows: VirtualPurchaseRow[] = VIRTUAL_ORDERS): PurchaseRecord[] {
  const grouped = new Map<string, VirtualPurchaseRow[]>();
  rows.forEach((row) => {
    const key = String(row.purchaseOrderNo || '').trim();
    if (!key) return;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(row);
  });
  const records: PurchaseRecord[] = [];
  let productCursor = 0;
  grouped.forEach((list, orderNo) => {
    const first = list[0];
    const lifecycle: PurchaseLifecycle = first.manualLifecycle || 'completed';
    const goods: PurchaseGoodsItem[] = list.map((row, index) => {
      const product = MANUAL_PRODUCT_POOL[productCursor++ % MANUAL_PRODUCT_POOL.length];
      const qty = Number(row.purchaseQty) || 0;
      return {
        key: `manual-${row.id}-${index}`,
        title: product.title,
        image: product.image,
        platformOrderNo: row.platformOrderNo,
        productCode: row.productCode,
        skuCode: row.skuCode,
        productSpec: row.productSpec,
        planQty: qty,
        actualQty: lifecycle === 'completed' && qty ? String(qty) : '',
        unitPrice: virtualUnitPrice(row),
        trackingNo: row.domesticTrackingNo,
      };
    });
    const planQty = list.reduce((sum, row) => sum + (Number(row.purchaseQty) || 0), 0);
    const actualQty = lifecycle === 'completed' ? planQty : 0;
    records.push({
      id: `manual-${orderNo}`,
      orderNo,
      method: 'manual',
      lifecycle,
      channel: first.platformName,
      suppliers: uniqueValues(list.map((row) => row.supplierName)),
      purchasers: [],
      planQty,
      actualQty,
      createdAt: normalizeDateTime(first.createdAt),
      purchaseTime: normalizeDateTime(first.purchaseTime),
      shippingFee: first.shippingFee,
      trackingNo: first.domesticTrackingNo,
      remark: first.remark,
      goods,
    });
  });
  return records;
}

export function createPurchaseRecords(): PurchaseRecord[] {
  return [...buildSystemRecords(), ...buildVirtualPurchaseRecords()];
}
