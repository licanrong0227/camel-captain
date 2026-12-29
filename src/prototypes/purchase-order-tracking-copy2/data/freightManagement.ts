import type { PurchaseGoodsItem, PurchaseRecord } from './purchaseManagement';

export type ReconcileMode = 'current' | 'next';

export interface ReconcileConfig {
  cutoffDay: number;
  mode: ReconcileMode;
}

export const DEFAULT_RECONCILE_CONFIG: ReconcileConfig = { cutoffDay: 25, mode: 'current' };

export const RECONCILE_MODE_OPTIONS: { value: ReconcileMode; label: string; desc: string }[] = [
  {
    value: 'current',
    label: '当月 N 日截账',
    desc: '当前自然月账期在当月 N 日（含）截止；N 日（含）前直接重算原单原分摊，N 日后追加调整流水记入下个月冲抵。',
  },
  {
    value: 'next',
    label: '次月 N 日关账上月',
    desc: '上月账期在次月 N 日（含）关账；次月 N 日（含）前仍直接重算原单，N 日后上月账期锁定，调整流水记入下一个未关账账期冲抵。',
  },
];

export interface WaybillRefund {
  id: string;
  amount: number | string;
  happenedAt: string;
}

export interface WaybillLine {
  recordId: string;
  goodsKey: string;
  qty: number;
}

export type WaybillRule = 'ratio' | 'manual';

export interface Waybill {
  id: string;
  waybillNo: string;
  carrier: string;
  supplier: string;
  shippedAt: string;
  purchaseFee: number | string;
  refunds: WaybillRefund[];
  lines: WaybillLine[];
  rule: WaybillRule;
  manualShares?: Record<string, string>;
  ownerRecordId: string;
}

export interface WaybillAllocationEntry {
  recordId: string;
  goodsKey: string;
  qty: number;
  goodsCost: number;
  share: number;
  total: number;
  editable: boolean;
}

export interface WaybillAllocation {
  waybillId: string;
  pool: number;
  entries: WaybillAllocationEntry[];
  allocatedShare: number;
  diff: number;
}

export interface RecordFreightSummary {
  share: number;
  waybills: Waybill[];
  mergedCount: number;
  text: string;
  hasWaybill: boolean;
}

export function round2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function lineKey(recordId: string, goodsKey: string): string {
  return `${recordId}::${goodsKey}`;
}

export function waybillRefundTotal(waybill: Waybill): number {
  return round2(
    (waybill.refunds || []).reduce((sum, refund) => sum + (Number(refund.amount) || 0), 0),
  );
}

export function waybillPool(waybill: Waybill): number {
  return round2((Number(waybill.purchaseFee) || 0) - waybillRefundTotal(waybill));
}

export function goodsEffectiveQty(item: PurchaseGoodsItem): number {
  if (item.actualQty !== undefined && item.actualQty !== null && String(item.actualQty).trim() !== '') {
    const qty = Number(item.actualQty);
    if (Number.isFinite(qty) && qty >= 0) return qty;
  }
  return Number(item.planQty) || 0;
}

export function goodsCostNumber(item: PurchaseGoodsItem): number {
  const rawCost = String(item.goodsCost ?? '').trim();
  if (rawCost !== '' && Number.isFinite(Number(rawCost))) return round2(Number(rawCost));
  const price = Number(item.unitPrice);
  const qty = goodsEffectiveQty(item);
  if (Number.isFinite(price) && qty > 0) return round2(price * qty);
  return 0;
}

export function lineGoodsCost(
  record: PurchaseRecord | undefined,
  goodsKey: string,
  qty: number,
): number {
  if (!record) return 0;
  const item = record.goods.find((goods) => goods.key === goodsKey);
  if (!item) return 0;
  const effectiveQty = goodsEffectiveQty(item);
  const totalCost = goodsCostNumber(item);
  if (qty <= 0) return 0;
  if (effectiveQty <= 0) return 0;
  if (qty >= effectiveQty) return totalCost;
  return round2((totalCost * qty) / effectiveQty);
}

function recordMapWithOverride(
  records: PurchaseRecord[],
  overrideRecord?: PurchaseRecord | null,
): Map<string, PurchaseRecord> {
  const map = new Map<string, PurchaseRecord>();
  records.forEach((record) => map.set(record.id, record));
  if (overrideRecord) map.set(overrideRecord.id, overrideRecord);
  return map;
}

export function allocateWaybill(
  waybill: Waybill,
  records: PurchaseRecord[],
  currentRecordId?: string,
  overrideRecord?: PurchaseRecord | null,
): WaybillAllocation {
  const recordMap = recordMapWithOverride(records, overrideRecord);
  const pool = waybillPool(waybill);
  const activeLines = (waybill.lines || []).filter((line) => {
    if (!line || Number(line.qty) <= 0) return false;
    const record = recordMap.get(line.recordId);
    if (!record || record.lifecycle === 'void') return false;
    return record.goods.some((goods) => goods.key === line.goodsKey);
  });

  const baseEntries = activeLines.map((line) => {
    const record = recordMap.get(line.recordId);
    const qty = Number(line.qty) || 0;
    const cost = lineGoodsCost(record, line.goodsKey, qty);
    return {
      recordId: line.recordId,
      goodsKey: line.goodsKey,
      qty,
      goodsCost: cost,
      editable: currentRecordId ? line.recordId === currentRecordId : false,
    };
  });

  if (waybill.rule === 'manual') {
    const entries: WaybillAllocationEntry[] = baseEntries.map((entry) => {
      const raw = waybill.manualShares ? waybill.manualShares[lineKey(entry.recordId, entry.goodsKey)] : undefined;
      const parsed = raw === undefined || raw === null || String(raw).trim() === '' ? NaN : Number(raw);
      const share = Number.isFinite(parsed) ? round2(parsed) : 0;
      return { ...entry, share, total: round2(entry.goodsCost + share) };
    });
    const allocatedShare = round2(entries.reduce((sum, entry) => sum + entry.share, 0));
    return {
      waybillId: waybill.id,
      pool,
      entries,
      allocatedShare,
      diff: round2(pool - allocatedShare),
    };
  }

  if (!baseEntries.length) {
    return { waybillId: waybill.id, pool, entries: [], allocatedShare: 0, diff: pool };
  }

  const weightTotal = baseEntries.reduce((sum, entry) => sum + entry.goodsCost, 0);
  const shares = baseEntries.map((entry) => {
    if (weightTotal > 0) return round2((pool * entry.goodsCost) / weightTotal);
    return round2(pool / baseEntries.length);
  });
  const allocatedBeforeDiff = round2(shares.reduce((sum, share) => sum + share, 0));
  const diff = round2(pool - allocatedBeforeDiff);
  if (diff !== 0 && shares.length > 0) {
    let maxIndex = 0;
    for (let i = 1; i < shares.length; i += 1) {
      if (shares[i] > shares[maxIndex]) maxIndex = i;
    }
    shares[maxIndex] = round2(shares[maxIndex] + diff);
  }
  const entries: WaybillAllocationEntry[] = baseEntries.map((entry, index) => ({
    ...entry,
    share: shares[index],
    total: round2(entry.goodsCost + shares[index]),
  }));
  const allocatedShare = round2(entries.reduce((sum, entry) => sum + entry.share, 0));
  return {
    waybillId: waybill.id,
    pool,
    entries,
    allocatedShare,
    diff: round2(pool - allocatedShare),
  };
}

export function buildWaybillAllocations(
  waybills: Waybill[],
  records: PurchaseRecord[],
  currentRecordId?: string,
  overrideRecord?: PurchaseRecord | null,
): Map<string, WaybillAllocation> {
  const map = new Map<string, WaybillAllocation>();
  waybills.forEach((waybill) => {
    map.set(waybill.id, allocateWaybill(waybill, records, currentRecordId, overrideRecord));
  });
  return map;
}

export function waybillTouchRecordIds(waybill: Waybill): string[] {
  const ids: string[] = [];
  (waybill.lines || []).forEach((line) => {
    if (!line || Number(line.qty) <= 0) return;
    if (!ids.includes(line.recordId)) ids.push(line.recordId);
  });
  return ids;
}

export function isSharedWaybill(waybill: Waybill): boolean {
  return waybillTouchRecordIds(waybill).length > 1;
}

export function recordFreightSummary(
  recordId: string,
  waybills: Waybill[],
  records: PurchaseRecord[],
  allocationMap: Map<string, WaybillAllocation>,
): RecordFreightSummary {
  const touched = waybills.filter((waybill) => waybillTouchRecordIds(waybill).includes(recordId));
  let share = 0;
  let mergedCount = 0;
  const mergedNos: string[] = [];
  touched.forEach((waybill) => {
    const allocation = allocationMap.get(waybill.id) || allocateWaybill(waybill, records);
    allocation.entries.forEach((entry) => {
      if (entry.recordId === recordId) share = round2(share + entry.share);
    });
    const others = waybillTouchRecordIds(waybill).filter((id) => id !== recordId).length;
    if (others > 0) {
      mergedCount += others;
      mergedNos.push(`${waybill.waybillNo || '未填写运单号'} 与 ${others} 个采购单合并发货`);
    }
  });
  const parts: string[] = [];
  if (touched.length) {
    const nos = touched.map((waybill) => waybill.waybillNo || '未填写运单号').join('、');
    parts.push(`来自运单 ${nos}`);
  }
  if (mergedCount > 0) parts.push(`与 ${mergedCount} 个采购单合并发货`);
  return {
    share,
    waybills: touched,
    mergedCount,
    text: parts.join('，'),
    hasWaybill: touched.length > 0,
  };
}

export function recordUnassignedQty(
  record: PurchaseRecord,
  waybills: Waybill[],
  effectiveQtyByKey?: Map<string, number>,
): number {
  const unassigned = record.goods.reduce((sum, item) => {
    const effective =
      effectiveQtyByKey && effectiveQtyByKey.has(item.key)
        ? Number(effectiveQtyByKey.get(item.key)) || 0
        : goodsEffectiveQty(item);
    const allocated = waybills.reduce((acc, waybill) => {
      return (
        acc +
        (waybill.lines || [])
          .filter((line) => line.recordId === record.id && line.goodsKey === item.key)
          .reduce((lineSum, line) => lineSum + (Number(line.qty) || 0), 0)
      );
    }, 0);
    return sum + Math.max(0, effective - allocated);
  }, 0);
  return unassigned;
}

function parseDateTimeMs(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(value || '').trim());
  if (!match) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
  }
  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] || 0),
    Number(match[5] || 0),
    Number(match[6] || 0),
  ).getTime();
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function cutoffMsForPeriod(periodYear: number, periodMonth: number, config: ReconcileConfig): number {
  const day = Math.min(Math.max(1, Math.round(Number(config.cutoffDay) || 25)), 28);
  if (config.mode === 'next') {
    const nextYear = periodMonth === 12 ? periodYear + 1 : periodYear;
    const nextMonth = periodMonth === 12 ? 1 : periodMonth + 1;
    return new Date(nextYear, nextMonth - 1, day, 23, 59, 59).getTime();
  }
  return new Date(periodYear, periodMonth - 1, day, 23, 59, 59).getTime();
}

export function isAfterCutoff(occurredAt: string, config: ReconcileConfig): boolean {
  if (!occurredAt) return false;
  const ms = parseDateTimeMs(occurredAt);
  if (!ms) return false;
  const date = new Date(ms);
  const cutoff = cutoffMsForPeriod(date.getFullYear(), date.getMonth() + 1, config);
  return ms > cutoff;
}

export interface ReconcileInfo {
  afterCutoff: boolean;
  periodLabel: string;
  nextPeriodLabel: string;
  cutoffLabel: string;
  hint: string;
  shortHint: string;
}

export function getReconcileInfo(config: ReconcileConfig, now: Date = new Date()): ReconcileInfo {
  const day = Math.min(Math.max(1, Math.round(Number(config.cutoffDay) || 25)), 28);
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const afterCutoff = now.getDate() > day;
  const periodLabel = `${year} 年 ${month} 月`;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextPeriodLabel = `${nextYear} 年 ${nextMonth} 月`;
  const cutoffLabel = `${year}-${pad2(month)}-${pad2(day)}`;

  if (config.mode === 'next') {
    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const lastClosedLabel = `${prevYear} 年 ${prevMonth} 月`;
    const currentCloseLabel = `${nextYear}-${pad2(nextMonth)}-${pad2(day)}`;
    const hint = afterCutoff
      ? `上一月（${lastClosedLabel}）账期已于 ${year}-${pad2(month)}-${pad2(day)} 关账；当前 ${periodLabel}账期将在 ${currentCloseLabel} 关账，关账前修改直接重算原单原分摊，关账后的调整记入下一个未关账账期冲抵。`
      : `上一月（${lastClosedLabel}）账期将在 ${year}-${pad2(month)}-${pad2(day)} 关账，关账前修改仍直接重算原单原分摊。`;
    return {
      afterCutoff,
      periodLabel,
      nextPeriodLabel,
      cutoffLabel: currentCloseLabel,
      hint,
      shortHint: afterCutoff
        ? `当前 ${periodLabel}账期将于 ${currentCloseLabel} 关账，关账后调整记入下期冲抵`
        : `上一月账期将于 ${year}-${pad2(month)}-${pad2(day)} 关账，关账前直接重算原单`,
    };
  }

  const hint = afterCutoff
    ? `当前为 ${periodLabel}账期，每月 ${day} 日对账日已过（${cutoffLabel}）；对账日后的退款 / 退运费 / 商品成本调整不改已对账账期，记入 ${nextPeriodLabel}冲抵。`
    : `当前为 ${periodLabel}账期，每月 ${day} 日对账（${cutoffLabel}）；对账日（含）前的退款 / 退运费 / 商品成本修改直接重算并修改原单原分摊，当期报表即时更新。`;
  return {
    afterCutoff,
    periodLabel,
    nextPeriodLabel,
    cutoffLabel,
    hint,
    shortHint: afterCutoff
      ? `已过 ${month} 月对账日（${day} 日），调整记入 ${nextPeriodLabel}冲抵`
      : `${month} 月 ${day} 日（含）前调整直接重算原单原分摊`,
  };
}

export function refundCutoffHint(
  happenedAt: string,
  config: ReconcileConfig,
  now: Date = new Date(),
): string {
  const info = getReconcileInfo(config, now);
  if (isAfterCutoff(happenedAt, config)) return `对账日后发生，记入 ${info.nextPeriodLabel}冲抵`;
  return '对账日前发生，直接冲减原运单分摊';
}

export function createSeedWaybills(records: PurchaseRecord[]): Waybill[] {
  const byOrder = (orderNo: string) => records.find((record) => record.orderNo === orderNo);
  const firstGoodsKey = (orderNo: string) => {
    const record = byOrder(orderNo);
    return record?.goods[0]?.key || '';
  };
  const waybills: Waybill[] = [];

  const manualOrder = 'VP202612180001';
  const manualRecord = byOrder(manualOrder);
  const manualGoodsKey = firstGoodsKey(manualOrder);
  if (manualRecord && manualGoodsKey) {
    waybills.push({
      id: 'wb-sf-1',
      waybillNo: 'SF1234567890001',
      carrier: '顺丰速运',
      supplier: manualRecord.suppliers[0] || '广州箱包工厂',
      shippedAt: '2026-12-18 18:00:00',
      purchaseFee: 12,
      refunds: [{ id: 'rf-sf-1', amount: 2, happenedAt: '2026-12-22 10:30:00' }],
      lines: [{ recordId: manualRecord.id, goodsKey: manualGoodsKey, qty: 7 }],
      rule: 'ratio',
      ownerRecordId: manualRecord.id,
    });
    waybills.push({
      id: 'wb-sf-2',
      waybillNo: 'SF1234567890002',
      carrier: '顺丰速运',
      supplier: manualRecord.suppliers[0] || '广州箱包工厂',
      shippedAt: '2026-12-19 09:00:00',
      purchaseFee: 6,
      refunds: [],
      lines: [{ recordId: manualRecord.id, goodsKey: manualGoodsKey, qty: 5 }],
      rule: 'ratio',
      ownerRecordId: manualRecord.id,
    });
  }

  const ztoOrder = 'VP202612190001';
  const ztoRecord = byOrder(ztoOrder);
  const ztoGoodsKey = firstGoodsKey(ztoOrder);
  if (ztoRecord && ztoGoodsKey) {
    const shareKey = lineKey(ztoRecord.id, ztoGoodsKey);
    waybills.push({
      id: 'wb-zto-1',
      waybillNo: 'ZTO345678900001',
      carrier: '中通快递',
      supplier: ztoRecord.suppliers[0] || '义乌箱包厂',
      shippedAt: '2026-12-19 15:00:00',
      purchaseFee: 12,
      refunds: [{ id: 'rf-zto-1', amount: 1.5, happenedAt: '2026-12-27 14:10:00' }],
      lines: [{ recordId: ztoRecord.id, goodsKey: ztoGoodsKey, qty: 8 }],
      rule: 'manual',
      manualShares: { [shareKey]: '10.50' },
      ownerRecordId: ztoRecord.id,
    });
  }

  const sharedOrderA = 'PO20261221000001';
  const sharedOrderB = 'PO20261221000002';
  const recordA = byOrder(sharedOrderA);
  const recordB = byOrder(sharedOrderB);
  const goodsA = firstGoodsKey(sharedOrderA);
  const goodsB = firstGoodsKey(sharedOrderB);
  if (recordA && recordB && goodsA && goodsB) {
    waybills.push({
      id: 'wb-shared-1',
      waybillNo: 'ZT2026122100001',
      carrier: '中通快递',
      supplier: '测试供应商',
      shippedAt: '2026-12-21 16:00:00',
      purchaseFee: 15,
      refunds: [
        { id: 'rf-shared-1', amount: 1, happenedAt: '2026-12-23 11:00:00' },
        { id: 'rf-shared-2', amount: 2, happenedAt: '2026-12-27 15:00:00' },
      ],
      lines: [
        { recordId: recordA.id, goodsKey: goodsA, qty: recordA ? goodsEffectiveQty(recordA.goods[0]) : 1 },
        { recordId: recordB.id, goodsKey: goodsB, qty: recordB ? goodsEffectiveQty(recordB.goods[0]) : 1 },
      ],
      rule: 'ratio',
      ownerRecordId: recordA.id,
    });
  }

  return waybills;
}

export interface OrderFreightOverride {
  freight: number;
  adjust: number;
}

export function buildReportFreightOverrides(
  records: PurchaseRecord[],
  waybills: Waybill[],
  config: ReconcileConfig,
): Record<string, OrderFreightOverride> {
  const result: Record<string, OrderFreightOverride> = {};
  const recordById = new Map(records.map((record) => [record.id, record]));

  waybills.forEach((waybill) => {
    const fullAlloc = allocateWaybill(waybill, records);
    const postRefund = round2(
      (waybill.refunds || [])
        .filter((refund) => isAfterCutoff(refund.happenedAt, config))
        .reduce((sum, refund) => sum + (Number(refund.amount) || 0), 0),
    );
    const weightTotal = fullAlloc.entries.reduce((sum, entry) => sum + entry.goodsCost, 0);
    const recordIds = new Set<string>();
    fullAlloc.entries.forEach((entry) => recordIds.add(entry.recordId));

    recordIds.forEach((recordId) => {
      const record = recordById.get(recordId);
      if (!record) return;
      const fullShare = round2(
        fullAlloc.entries
          .filter((entry) => entry.recordId === recordId)
          .reduce((sum, entry) => sum + entry.share, 0),
      );
      const entryWeight = fullAlloc.entries
        .filter((entry) => entry.recordId === recordId)
        .reduce((sum, entry) => sum + entry.goodsCost, 0);
      let postShare = 0;
      if (postRefund !== 0) {
        if (weightTotal > 0) postShare = round2((postRefund * entryWeight) / weightTotal);
        else postShare = round2(postRefund / Math.max(recordIds.size, 1));
      }
      const current = result[record.orderNo] || { freight: 0, adjust: 0 };
      result[record.orderNo] = {
        freight: round2(current.freight + fullShare + postShare),
        adjust: round2(current.adjust - postShare),
      };
    });
  });

  return result;
}
