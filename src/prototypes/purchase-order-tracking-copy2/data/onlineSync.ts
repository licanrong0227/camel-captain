import { goodsRefundReturnQtyByGoods, type GoodsRefundRecord } from './goodsRefundManagement';
import {
  goodsCostNumber,
  goodsEffectiveQty,
  round2,
  type Waybill,
  type WaybillLine,
} from './freightManagement';
import type { PurchaseGoodsItem, PurchaseRecord } from './purchaseManagement';

export interface OnlineSyncSnapshot {
  trackingNo: string;
  refunds: GoodsRefundRecord[];
  waybills: Waybill[];
}

const SYNC_CARRIERS = [
  { name: '中通快递', prefix: 'ZT' },
  { name: '圆通速递', prefix: 'YT' },
  { name: '韵达快递', prefix: 'YD' },
  { name: '申通快递', prefix: 'ST' },
  { name: '极兔速递', prefix: 'JT' },
  { name: '顺丰', prefix: 'SF' },
];

const PREFIX_CARRIER: Record<string, string> = {
  SF: '顺丰',
  ZT: '中通快递',
  YT: '圆通速递',
  YD: '韵达快递',
  ST: '申通快递',
  JT: '极兔速递',
};

const WAYBILL_REFUND_AMOUNTS = [2, 3, 1.5, 4];

function hashText(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function parseDateTime(value: string): Date | null {
  const text = String(value || '').trim();
  const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/.exec(text);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] || 9),
    Number(match[5] || 0),
    Number(match[6] || 0),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateTime(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(
    date.getHours(),
  )}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

function addDays(base: string, days: number, time: string): string {
  const parsed = parseDateTime(base);
  if (!parsed) return '';
  const [hour, minute, second] = time.split(':').map(Number);
  return formatDateTime(
    new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + days, hour || 0, minute || 0, second || 0),
  );
}

function addDaysClampedToMonth(base: string, days: number, time: string): string {
  const parsed = parseDateTime(base);
  if (!parsed) return '';
  const year = parsed.getFullYear();
  const month = parsed.getMonth();
  const lastDay = new Date(year, month + 1, 0).getDate();
  const [hour, minute, second] = time.split(':').map(Number);
  const day = Math.min(lastDay, parsed.getDate() + days);
  let next = new Date(year, month, day, hour || 0, minute || 0, second || 0);
  if (next.getTime() <= parsed.getTime()) {
    next = new Date(year, month, Math.min(lastDay, parsed.getDate()), 23, 30, second || 0);
  }
  return formatDateTime(next);
}

function supplierFallback(record: PurchaseRecord, supplier?: string): string {
  const text = String(supplier || record.suppliers[0] || '').trim();
  return text || '平台供应商';
}

function resolveCarrier(waybillNo: string, fallback: { name: string; prefix: string }): string {
  const match = /^([A-Za-z]{2})/.exec(waybillNo.trim());
  if (match) {
    const carrier = PREFIX_CARRIER[match[1].toUpperCase()];
    if (carrier) return carrier;
  }
  return fallback.name;
}

function buildSyncedRefunds(
  record: PurchaseRecord,
  goods: PurchaseGoodsItem[],
  purchaseTime: string,
  hash: number,
): GoodsRefundRecord[] {
  const costed = goods
    .map((item) => ({ key: item.key, cost: goodsCostNumber(item), qty: goodsEffectiveQty(item) }))
    .filter((item) => item.cost > 0 && item.qty > 0);
  if (!costed.length) return [];

  const sorted = [...costed].sort((a, b) => b.cost - a.cost);
  const primary = sorted[0];
  const primaryRatio = [0.15, 0.2, 0.1, 0.25][hash % 4];
  const primaryAmount = Math.min(primary.cost, Math.max(1, round2(primary.cost * primaryRatio)));
  // 示例数据固定包含退货退款（接口有退款是否要求退货、子订单退货数量），便于查看退货数量与退货运费配置项
  const canReturn = primary.qty >= 1;
  const refunds: GoodsRefundRecord[] = [
    {
      id: `grf-sync-${record.orderNo}-1`,
      scope: 'goods',
      goodsKey: primary.key,
      amount: primaryAmount,
      happenedAt: addDaysClampedToMonth(purchaseTime, 3, '10:30:00'),
      returnGoods: canReturn,
      returnQtyByGoods: canReturn ? { [primary.key]: 1 } : undefined,
      returnShippingFee: [6, 8, 10, 12][hash % 4],
      source: 'platform',
    },
  ];

  const totalCost = round2(costed.reduce((sum, item) => sum + item.cost, 0));
  if (costed.length >= 2 && totalCost > 20) {
    const orderRatio = [0.05, 0.08, 0.1][hash % 3];
    const orderAmount = Math.min(
      round2(totalCost * 0.25),
      Math.max(1, round2(totalCost * orderRatio)),
    );
    if (orderAmount > 0) {
      refunds.push({
        id: `grf-sync-${record.orderNo}-2`,
        scope: 'order',
        amount: orderAmount,
        happenedAt: addDaysClampedToMonth(purchaseTime, 5, '15:20:00'),
        returnGoods: false,
        source: 'platform',
      });
    }
  }
  return refunds;
}

function buildSyncedWaybills(
  record: PurchaseRecord,
  goods: PurchaseGoodsItem[],
  supplier: string | undefined,
  purchaseTime: string,
  hash: number,
): Waybill[] {
  const groups: { trackingNo: string; items: PurchaseGoodsItem[] }[] = [];
  const groupByTracking = new Map<string, number>();
  goods.forEach((item) => {
    const meta = record.goods.find((candidate) => candidate.key === item.key);
    const trackingNo = String(meta?.trackingNo || record.trackingNo || '').trim();
    const existingIndex = groupByTracking.get(trackingNo);
    if (existingIndex === undefined) {
      groupByTracking.set(trackingNo, groups.length);
      groups.push({ trackingNo, items: [item] });
    } else {
      groups[existingIndex].items.push(item);
    }
  });

  const digits = record.orderNo.replace(/\D/g, '') || '000000';
  const recordFee = Number(record.shippingFee);
  const waybillSupplier = supplierFallback(record, supplier);

  // 运费按运单取：每张运单有自己的运费；订单存在运费时按运单拆分，尾差计入最后一张运单
  const splitFee = Number.isFinite(recordFee) && recordFee > 0 && groups.length > 0;
  const baseFee = splitFee ? round2(recordFee / groups.length) : 0;

  return groups.map((group, index) => {
    const carrier = SYNC_CARRIERS[(hash + index) % SYNC_CARRIERS.length];
    const waybillNo = group.trackingNo || `${carrier.prefix}${digits}`;
    const shippedAt = addDays(purchaseTime, 1, index % 2 === 0 ? '10:30:00' : '16:00:00');
    const purchaseFee = splitFee
      ? index === groups.length - 1
        ? round2(recordFee - baseFee * (groups.length - 1))
        : baseFee
      : 10 + ((hash + index) % 4) * 2;
    const refundAmount = WAYBILL_REFUND_AMOUNTS[(hash + index) % WAYBILL_REFUND_AMOUNTS.length];
    const refundTimeBase = shippedAt || purchaseTime;
    const lines: WaybillLine[] = group.items
      .map((item) => ({
        recordId: record.id,
        goodsKey: item.key,
        qty: goodsEffectiveQty(item),
      }))
      .filter((line) => line.qty > 0);
    return {
      id: `wb-sync-${record.orderNo}-${index + 1}`,
      waybillNo,
      carrier: resolveCarrier(waybillNo, carrier),
      supplier: waybillSupplier,
      shippedAt,
      purchaseFee,
      refunds: [
        {
          id: `rf-sync-${record.orderNo}-${index + 1}`,
          amount: refundAmount,
          happenedAt: addDaysClampedToMonth(refundTimeBase, 2, '14:10:00'),
        },
      ],
      lines,
      rule: 'qty',
      ownerRecordId: record.id,
    };
  });
}

export function buildOnlineSyncSnapshot(input: {
  record: PurchaseRecord;
  goods: PurchaseGoodsItem[];
  supplier?: string;
  purchaseTime?: string;
  existingRefunds?: GoodsRefundRecord[];
}): OnlineSyncSnapshot {
  const { record, goods } = input;
  const purchaseTime =
    String(input.purchaseTime || record.purchaseTime || '').trim() || formatDateTime(new Date());
  const hash = hashText(record.orderNo);
  const refunds = buildSyncedRefunds(record, goods, purchaseTime, hash);
  const oldReturns = goodsRefundReturnQtyByGoods(input.existingRefunds || []);
  const newReturns = goodsRefundReturnQtyByGoods(refunds);
  const syncedGoods = goods.map((item) => {
    const oldQty = oldReturns[item.key] || 0;
    const newQty = newReturns[item.key] || 0;
    if (oldQty === newQty) return item;
    return { ...item, actualQty: String(Math.max(0, goodsEffectiveQty(item) + oldQty - newQty)) };
  });
  const waybills = buildSyncedWaybills(record, syncedGoods, input.supplier, purchaseTime, hash);
  const trackingNo = waybills[0]?.waybillNo || record.trackingNo || '';
  return { trackingNo, refunds, waybills };
}
