import ordersJson from './orders.json';
import { VIRTUAL_ORDERS, type VirtualPurchaseRow } from './virtualOrders';
import type { GoodsRefundRecord } from './goodsRefundManagement';

export type PurchaseMethod = 'online' | 'invite' | 'manual';
export type PurchaseLifecycle = 'purchasing' | 'completed' | 'archived' | 'void' | 'failed';
export type PurchaseLifecycleTab = '' | 'purchasing' | 'completed' | 'archived' | 'failed' | 'void';
export type PurchaseGoodsAbnormalStatus = 'rejected' | 'timeout' | 'cancelled' | 'void';
export const TERMINAL_LIFECYCLES: PurchaseLifecycle[] = ['failed', 'void'];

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
  failed: '采购失败',
};

export const PURCHASE_GOODS_ABNORMAL_LABELS: Record<PurchaseGoodsAbnormalStatus, string> = {
  rejected: '已拒绝',
  timeout: '超时未响应',
  cancelled: '已取消',
  void: '已作废',
};

const GOODS_ABNORMAL_STATUS_MAP: Record<string, PurchaseGoodsAbnormalStatus> = {
  已拒绝: 'rejected',
  超时未响应: 'timeout',
  已取消: 'cancelled',
  已作废: 'void',
};

export const SYS_SUPPLIERS = ['测试供应商', '李灿荣供应商', '广州箱包工厂', '深圳皮具供应商', '义乌箱包厂', '杭州服饰供应商', '义乌饰品厂', '东莞市长安迈泽服装厂', '义乌市晨光服饰有限公司', '广州白云区皮具厂', '温州市瓯海区鞋业有限公司', '杭州市临平区服饰厂'];

export const PURCHASE_METHOD_OPTIONS: { label: string; value: '' | PurchaseMethod }[] = [
  { label: '全部', value: '' },
  { label: '线上采购', value: 'online' },
  { label: '邀约采购', value: 'invite' },
  { label: '手工采购', value: 'manual' },
];

export const PURCHASE_LIFECYCLE_TABS: { lifecycle: PurchaseLifecycleTab; label: string }[] = [
  { lifecycle: '', label: '全部' },
  { lifecycle: 'purchasing', label: '采购中' },
  { lifecycle: 'completed', label: '采购完成' },
  { lifecycle: 'archived', label: '已归档' },
  { lifecycle: 'void', label: '已作废' },
  { lifecycle: 'failed', label: '采购失败' },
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
  refundAmount?: string;
  trackingNo: string;
  adjustments?: PurchaseAdjustment[];
  closedQty?: number;
  closedReason?: string;
  abnormalStatus?: PurchaseGoodsAbnormalStatus;
}

export interface PurchaseCostLog {
  id: string;
  time: string;
  action: string;
  detail: string;
}

export interface SupplierShipment {
  id: string;
  shipMethod: 1 | 2 | 3;
  expressCompany: string;
  trackingNo: string;
  contactName: string;
  contactPhone: string;
  plateNo: string;
  shippedAt: string;
  remark: string;
  goodsKeys: string[];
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
  refunds?: GoodsRefundRecord[];
  supplierShipments?: SupplierShipment[];
  goods: PurchaseGoodsItem[];
}

export function summarizeList(list: string[], unit: string): string {
  if (!list.length) return '-';
  return list.length === 1 ? list[0] : `${list[0]} 等${list.length}${unit}`;
}

export function getAbnormalGoods(record: PurchaseRecord): PurchaseGoodsItem[] {
  if (record.lifecycle === 'void') return [];
  return record.goods.filter((item) => Boolean(item.abnormalStatus));
}

export function hasAbnormalGoods(record: PurchaseRecord): boolean {
  return getAbnormalGoods(record).length > 0;
}

export function abnormalGoodsBreakdown(record: PurchaseRecord): string {
  const counts: Record<PurchaseGoodsAbnormalStatus, number> = {
    rejected: 0,
    timeout: 0,
    cancelled: 0,
    void: 0,
  };
  getAbnormalGoods(record).forEach((item) => {
    if (item.abnormalStatus) counts[item.abnormalStatus] += 1;
  });
  return (Object.keys(PURCHASE_GOODS_ABNORMAL_LABELS) as PurchaseGoodsAbnormalStatus[])
    .filter((status) => counts[status] > 0)
    .map((status) => PURCHASE_GOODS_ABNORMAL_LABELS[status] + ' ' + counts[status])
    .join('、');
}

export function matchLifecycleTab(record: PurchaseRecord, tab: PurchaseLifecycleTab): boolean {
  if (!tab) return true;
  return record.lifecycle === tab;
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
    const effectiveRows = list.filter((row) => !GOODS_ABNORMAL_STATUS_MAP[String(row.statusText || '').trim()]);
    const abnormalRows = list.filter((row) => GOODS_ABNORMAL_STATUS_MAP[String(row.statusText || '').trim()]);
    const allVoid = statuses.length > 0 && statuses.every((status) => status === '已作废');
    const allAbnormal = !allVoid && statuses.length > 0 && effectiveRows.length === 0 && abnormalRows.length > 0;
    const allDone =
      !allVoid &&
      !allAbnormal &&
      effectiveRows.length > 0 &&
      effectiveRows.every((row) => ['已入库', '已出库', '已关闭'].includes(String(row.statusText || '').trim()));
    const lifecycle: PurchaseLifecycle = allVoid ? 'void' : allAbnormal ? 'failed' : allDone ? 'completed' : 'purchasing';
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

    const goodsKeyByRowId = new Map<string, string>();
    const goods: PurchaseGoodsItem[] = list.map((row, index) => {
      const po = row.purchaseOrder || {};
      const effective = effectiveRows.includes(row);
      const rawPrice = Number(row.price);
      const unitPrice = Number.isFinite(rawPrice) && rawPrice > 0
        ? rawPrice
        : 12 + ((Number(row.id) || index) % 5) * 7;
      const rowActual = effective ? supplyActual(row) : 0;
      const rawRefund = Number(po.refundAmount);
      const abnormalStatus = GOODS_ABNORMAL_STATUS_MAP[String(row.statusText || '').trim()];
      const goodsKey = `${orderNo}-${row.id ?? index}`;
      goodsKeyByRowId.set(String(row.id), goodsKey);
      return {
        key: goodsKey,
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
        refundAmount: Number.isFinite(rawRefund) && rawRefund > 0 ? rawRefund.toFixed(2) : '',
        trackingNo: String(po.shippingNo || ''),
        ...(abnormalStatus ? { abnormalStatus } : {}),
      };
    });

    const supplierShipments: SupplierShipment[] = [];
    if (lifecycle !== 'void') {
      const shipmentByKey = new Map<string, SupplierShipment>();
      list.forEach((row) => {
        const raw = row.supplierShipRecord;
        if (!raw) return;
        const shipMethod = Number(raw.shipMethod);
        if (shipMethod !== 1 && shipMethod !== 2 && shipMethod !== 3) return;
        const goodsKey = goodsKeyByRowId.get(String(row.id));
        if (!goodsKey) return;
        const goodsItem = goods.find((item) => item.key === goodsKey);
        if (!goodsItem || !goodsItem.actualQty || goodsItem.abnormalStatus) return;
        const qty = Number(goodsItem.actualQty);
        if (!Number.isFinite(qty) || qty <= 0) return;
        const trackingNo = String(raw.trackingNo || '').trim();
        const contactPhone = String(raw.contactPhone || '').trim();
        const identity = shipMethod === 1 ? trackingNo.toLowerCase() : contactPhone;
        const shipKey = identity ? `${shipMethod}|${identity}` : `${shipMethod}|row|${row.id ?? supplierShipments.length}`;
        const existing = shipmentByKey.get(shipKey);
        if (existing) {
          if (!existing.goodsKeys.includes(goodsKey)) existing.goodsKeys.push(goodsKey);
          return;
        }
        const shipment: SupplierShipment = {
          id: `ship-${orderNo}-${raw.id ?? supplierShipments.length}`,
          shipMethod: shipMethod as 1 | 2 | 3,
          expressCompany: String(raw.expressCompany || '').trim(),
          trackingNo,
          contactName: String(raw.contactName || '').trim(),
          contactPhone,
          plateNo: String(raw.plateNo || '').trim(),
          shippedAt: normalizeDateTime(raw.shipAt),
          remark: String(raw.remark || '').trim(),
          goodsKeys: [goodsKey],
        };
        shipmentByKey.set(shipKey, shipment);
        supplierShipments.push(shipment);
      });
    }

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
      ...(supplierShipments.length ? { supplierShipments } : {}),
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

function buildInviteRecords(): PurchaseRecord[] {
  return [
    {
      id: 'sys-PO20261229000001',
      orderNo: 'PO20261229000001',
      method: 'invite',
      lifecycle: 'purchasing',
      channel: '邀约采购',
      suppliers: ['广州箱包工厂', '李灿荣供应商', '深圳皮具供应商'],
      purchasers: ['周运营', '林采购'],
      planQty: 16,
      actualQty: 7,
      createdAt: '2026-12-29 15:40:00',
      purchaseTime: '2026-12-29 15:35:00',
      shippingFee: '40',
      trackingNo: '',
      remark: '',
      refunds: [
        {
          id: 'grf-PO20261229000001-1',
          scope: 'goods',
          goodsKey: 'PO20261229000001-1',
          amount: '30.00',
          happenedAt: '2026-12-30 10:00:00',
          returnGoods: true,
          returnQtyByGoods: { 'PO20261229000001-1': 1 },
          returnShippingFee: '10.00',
          source: 'manual',
        },
        {
          id: 'grf-PO20261229000001-2',
          scope: 'goods',
          goodsKey: 'PO20261229000001-3',
          amount: '10.00',
          happenedAt: '2027-01-05 09:30:00',
          returnGoods: false,
          source: 'manual',
        },
      ],
      goods: [
        {
          key: 'PO20261229000001-1',
          title: 'Hot Selling Designer Cow Leather Diamond Quilted Drawstring Bag',
          image: 'https://image.dhgate.com/f3/albu/bw/y/02/72e01dd2-3bf7-4eef-a81e-4421515084b4.jpg',
          platformOrderNo: '324683001001',
          productCode: '1108649788',
          skuCode: 'SC-MINI-20',
          productSpec: '颜色: 黑色 / 尺寸: 大号',
          planQty: 10,
          actualQty: '5',
          unitPrice: '30.00',
          goodsCost: '180.00',
          refundAmount: '30.00',
          trackingNo: 'SF334455667788',
        },
        {
          key: 'PO20261229000001-2',
          title: 'Classic Designer Bag Fullnever Monogram Canvas Luxury',
          image: 'https://image.dhgate.com/f3/albu/bw/g/01/4339ab29-f15e-4dcb-b55f-1d840a52963e.jpg',
          platformOrderNo: '324445752751',
          productCode: '1123519396',
          skuCode: '9qc1gdy736',
          productSpec: '颜色: 棕色 / 尺寸: 中号',
          planQty: 4,
          actualQty: '0',
          unitPrice: '58.00',
          goodsCost: '',
          trackingNo: '',
          abnormalStatus: 'timeout',
        },
        {
          key: 'PO20261229000001-3',
          title: 'Designer Women Tassel Handbags Large Shoulder Crossbody Bag',
          image: 'https://image.dhgate.com/f3/albu/bw/n/16/c4721f75-75d8-4638-bebf-6d82ec6bd5db.jpg',
          platformOrderNo: '324406130368',
          productCode: '1140794932',
          skuCode: 'f19f5b-14-893179184847',
          productSpec: '颜色: 焦糖色 / 尺寸: 均码',
          planQty: 2,
          actualQty: '2',
          unitPrice: '32.00',
          goodsCost: '64.00',
          trackingNo: 'ZTO345678900002',
        },
      ],
    },
    {
      id: 'sys-PO20261229000002',
      orderNo: 'PO20261229000002',
      method: 'invite',
      lifecycle: 'purchasing',
      channel: '邀约采购',
      suppliers: ['深圳皮具供应商'],
      purchasers: ['林采购'],
      planQty: 8,
      actualQty: 5,
      createdAt: '2026-12-29 10:15:00',
      purchaseTime: '2026-12-29 10:10:00',
      shippingFee: '15',
      trackingNo: 'SF9876543210002',
      remark: '',
      goods: [
        {
          key: 'PO20261229000002-1',
          title: 'Luxury Bag Shoulder Crossbody Bag Purse Designer 2026',
          image: 'https://image.dhgate.com/f3/albu/bw/l/14/e03fda58-de8c-4c65-bcab-f5087b2bc53c.jpg',
          platformOrderNo: '3246901239001',
          productCode: '1098327144',
          skuCode: 'tnfqe2fxye',
          productSpec: '颜色: 棕色 / 尺寸: 中号',
          planQty: 8,
          actualQty: '5',
          unitPrice: '46.00',
          goodsCost: '230.00',
          trackingNo: 'SF9876543210002',
        },
      ],
    },
    {
      id: 'sys-PO20261224000001',
      orderNo: 'PO20261224000001',
      method: 'invite',
      lifecycle: 'completed',
      channel: '邀约采购',
      suppliers: ['深圳皮具供应商', '广州箱包工厂'],
      purchasers: ['周运营'],
      planQty: 9,
      actualQty: 9,
      createdAt: '2026-12-24 11:20:00',
      purchaseTime: '2026-12-24 11:10:00',
      shippingFee: '28',
      trackingNo: '',
      remark: '供应商已全部发货并入库',
      refunds: [
        {
          id: 'grf-PO20261224000001-1',
          scope: 'order',
          amount: '12.00',
          happenedAt: '2026-12-30 11:00:00',
          returnGoods: false,
          source: 'manual',
        },
      ],
      goods: [
        {
          key: 'PO20261224000001-1',
          title: 'Designer Shoes DR Parisian Home Luxury Track Dad Shoes',
          image: 'https://image.dhgate.com/f3/albu/bw/n/15/baf4f832-9339-4d3e-9b7a-724a365354de.jpg',
          platformOrderNo: '324648168515',
          productCode: '1140678887',
          skuCode: 'DR-37-GB',
          productSpec: '颜色: 灰色 / 尺码: 37',
          planQty: 6,
          actualQty: '6',
          unitPrice: '47.00',
          goodsCost: '282.00',
          refundAmount: '8.55',
          trackingNo: 'YT5566778899',
        },
        {
          key: 'PO20261224000001-2',
          title: "Fashion Women's Patent Leather Crossbody Bag",
          image: 'https://image.dhgate.com/f3/albu/bw/l/22/448e4174-1166-4072-bed1-6bd87d3b41a4.png',
          platformOrderNo: '324445752799',
          productCode: '1101970196',
          skuCode: 'o044khjfnn',
          productSpec: '颜色: 黑色 / 尺寸: 均码',
          planQty: 3,
          actualQty: '3',
          unitPrice: '38.00',
          goodsCost: '114.00',
          refundAmount: '3.45',
          trackingNo: 'ZTO9988776655003',
        },
      ],
    },
    {
      id: 'sys-PO20261222000001',
      orderNo: 'PO20261222000001',
      method: 'invite',
      lifecycle: 'completed',
      channel: '邀约采购',
      suppliers: ['广州箱包工厂'],
      purchasers: ['周运营'],
      planQty: 4,
      actualQty: 4,
      createdAt: '2026-12-22 10:00:00',
      purchaseTime: '2026-12-22 09:55:00',
      shippingFee: '12',
      trackingNo: 'SF998877665544',
      remark: '',
      goods: [
        {
          key: 'PO20261222000001-1',
          title: 'Classic Designer Bag Fullnever Monogram Canvas Luxury',
          image: 'https://image.dhgate.com/f3/albu/bw/g/01/4339ab29-f15e-4dcb-b55f-1d840a52963e.jpg',
          platformOrderNo: '324445752751',
          productCode: '1123519396',
          skuCode: '9qc1gdy736',
          productSpec: '颜色: 棕色 / 尺寸: 中号',
          planQty: 4,
          actualQty: '4',
          unitPrice: '56.00',
          goodsCost: '224.00',
          trackingNo: 'SF998877665544',
        },
      ],
    },
    {
      id: 'sys-PO20261223000001',
      orderNo: 'PO20261223000001',
      method: 'invite',
      lifecycle: 'void',
      channel: '邀约采购',
      suppliers: ['义乌箱包厂'],
      purchasers: ['林采购'],
      planQty: 6,
      actualQty: 0,
      createdAt: '2026-12-23 09:20:00',
      purchaseTime: '2026-12-23 09:15:00',
      shippingFee: '',
      trackingNo: '',
      remark: '',
      goods: [
        {
          key: 'PO20261223000001-1',
          title: "Designer Quality Brand Women's Rubber Rain Boots",
          image: 'https://image.dhgate.com/f3/albu/bw/m/16/736651e6-9db0-4fc6-b139-82ef48bdbf75.jpeg',
          platformOrderNo: '324648168599',
          productCode: '1106527389',
          skuCode: 'a0wy193udk',
          productSpec: '颜色: 黑色 / 尺码: 38',
          planQty: 6,
          actualQty: '0',
          unitPrice: '42.00',
          goodsCost: '',
          trackingNo: '',
        },
      ],
    },
    {
      id: 'sys-PO20261220000001',
      orderNo: 'PO20261220000001',
      method: 'invite',
      lifecycle: 'failed',
      channel: '邀约采购',
      suppliers: ['义乌饰品厂'],
      purchasers: ['林采购'],
      planQty: 10,
      actualQty: 0,
      createdAt: '2026-12-20 14:35:00',
      purchaseTime: '2026-12-20 14:30:00',
      shippingFee: '',
      trackingNo: '',
      remark: '部分商品供应商超时未响应，其余商品被拒绝或买家取消',
      goods: [
        {
          key: 'PO20261220000001-1',
          title: 'Minimalist Leather Crossbody Bag Women Shoulder Purse',
          image: 'https://image.dhgate.com/f3/albu/bw/n/16/6f7d0eaf-4cdf-4c3c-866e-17955a4521af.jpg',
          platformOrderNo: '324612200100',
          productCode: '1139200101',
          skuCode: 'MC-001-BLK',
          productSpec: '颜色: 黑色 / 尺寸: 均码',
          planQty: 5,
          actualQty: '0',
          unitPrice: '36.00',
          goodsCost: '',
          trackingNo: '',
          abnormalStatus: 'timeout',
        },
        {
          key: 'PO20261220000001-2',
          title: "Fashion Women's Patent Leather Crossbody Bag",
          image: 'https://image.dhgate.com/f3/albu/bw/l/22/448e4174-1166-4072-bed1-6bd87d3b41a4.png',
          platformOrderNo: '324620200101',
          productCode: '1139200201',
          skuCode: 'PL-2108-BLK',
          productSpec: '颜色: 黑色 / 尺寸: 均码',
          planQty: 3,
          actualQty: '0',
          unitPrice: '38.00',
          goodsCost: '',
          trackingNo: '',
          abnormalStatus: 'rejected',
        },
        {
          key: 'PO20261220000001-3',
          title: 'Designer Women Tassel Handbags Large Shoulder Crossbody Bag',
          image: 'https://image.dhgate.com/f3/albu/bw/n/16/c4721f75-75d8-4638-bebf-6d82ec6bd5db.jpg',
          platformOrderNo: '324620200102',
          productCode: '1139200202',
          skuCode: 'TS-3306-CMT',
          productSpec: '颜色: 焦糖色 / 尺寸: 均码',
          planQty: 2,
          actualQty: '0',
          unitPrice: '32.00',
          goodsCost: '',
          trackingNo: '',
          abnormalStatus: 'cancelled',
        },
      ],
    },
    {
      id: 'sys-PO20261218000001',
      orderNo: 'PO20261218000001',
      method: 'invite',
      lifecycle: 'failed',
      channel: '邀约采购',
      suppliers: ['广州白云区皮具厂'],
      purchasers: ['周运营'],
      planQty: 9,
      actualQty: 0,
      createdAt: '2026-12-18 09:10:00',
      purchaseTime: '2026-12-18 09:05:00',
      shippingFee: '',
      trackingNo: '',
      remark: '部分订单被买家取消，部分商品被拒绝或作废',
      goods: [
        {
          key: 'PO20261218000001-1',
          title: 'Parachute Nylon Messenger Bag Crossbody Shoulder Bag',
          image: 'https://image.dhgate.com/f3/albu/bw/s/06/986d18d1-9c25-4fbd-ba90-1b9fb3986a35.jpeg',
          platformOrderNo: '324601180200',
          productCode: '1139200102',
          skuCode: 'PN-2201-OLV',
          productSpec: '颜色: 军绿色 / 尺寸: 中号',
          planQty: 3,
          actualQty: '0',
          unitPrice: '29.00',
          goodsCost: '',
          trackingNo: '',
          abnormalStatus: 'cancelled',
        },
        {
          key: 'PO20261218000001-2',
          title: 'Designer Shoes DR Parisian Home Luxury Track Dad Shoes',
          image: 'https://image.dhgate.com/f3/albu/bw/n/15/baf4f832-9339-4d3e-9b7a-724a365354de.jpg',
          platformOrderNo: '324601180201',
          productCode: '1139200203',
          skuCode: 'DR-37-GB',
          productSpec: '颜色: 灰色 / 尺码: 37',
          planQty: 4,
          actualQty: '0',
          unitPrice: '47.00',
          goodsCost: '',
          trackingNo: '',
          abnormalStatus: 'rejected',
        },
        {
          key: 'PO20261218000001-3',
          title: 'Quilted Leather Flap Shoulder Bag Vintage Sheepskin Crossbody Purse',
          image: 'https://image.dhgate.com/f3/albu/bw/s/17/011424b2-7a5c-4856-9532-567402f67afd.jpeg',
          platformOrderNo: '324601180202',
          productCode: '1139200204',
          skuCode: 'QL-1502-BRN',
          productSpec: '颜色: 棕色 / 尺寸: 小号',
          planQty: 2,
          actualQty: '0',
          unitPrice: '54.00',
          goodsCost: '',
          trackingNo: '',
          abnormalStatus: 'void',
        },
      ],
    },
  ];
}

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
  return [...buildSystemRecords(), ...buildInviteRecords(), ...buildVirtualPurchaseRecords()];
}
