import type { PurchaseGoodsItem, PurchaseRecord } from './purchaseManagement';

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

export type WaybillRule = 'qty' | 'ratio' | 'manual';

export type WaybillShipMethod = 'express' | 'lalamove' | 'self';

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
  shipMethod?: WaybillShipMethod;
  contactName?: string;
  contactPhone?: string;
  plateNo?: string;
  fromSupplier?: boolean;
}

export const WAYBILL_SHIP_METHOD_LABELS: Record<WaybillShipMethod, string> = {
  express: '快递',
  lalamove: '货拉拉',
  self: '自送',
};

export function waybillShipMethod(waybill: Waybill): WaybillShipMethod {
  return waybill.shipMethod === 'lalamove' || waybill.shipMethod === 'self' ? waybill.shipMethod : 'express';
}

export function waybillDisplayLabel(waybill: Waybill): string {
  const method = waybillShipMethod(waybill);
  if (method === 'lalamove') {
    const info = waybill.plateNo?.trim() || waybill.contactName?.trim() || waybill.contactPhone?.trim();
    return info ? `货拉拉 · ${info}` : '货拉拉';
  }
  if (method === 'self') {
    const info = waybill.contactName?.trim() || waybill.contactPhone?.trim();
    return info ? `自送 · ${info}` : '自送';
  }
  return waybill.waybillNo?.trim() || '未填写运单号';
}

export function waybillShareKey(method: WaybillShipMethod, waybillNo: string, contactPhone: string): string {
  if (method === 'express') return `express|${waybillNo.trim().toLowerCase()}`;
  return `${method}|${contactPhone.trim()}`;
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

export function waybillSameMonthRefundTotal(waybill: Waybill): number {
  return round2(
    (waybill.refunds || [])
      .filter((refund) => !isCrossMonthRefund(waybill, refund))
      .reduce((sum, refund) => sum + (Number(refund.amount) || 0), 0),
  );
}

export function waybillPool(waybill: Waybill): number {
  return round2((Number(waybill.purchaseFee) || 0) - waybillSameMonthRefundTotal(waybill));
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

  const shares = (() => {
    const qtyTotal = baseEntries.reduce((sum, entry) => sum + (entry.qty > 0 ? entry.qty : 0), 0);
    const costTotal = baseEntries.reduce((sum, entry) => sum + (entry.goodsCost > 0 ? entry.goodsCost : 0), 0);
    const useCost = waybill.rule === 'ratio' && costTotal > 0;
    if (!useCost && qtyTotal <= 0) {
      return baseEntries.map(() => round2(pool / baseEntries.length));
    }
    const weightOf = (entry: (typeof baseEntries)[number]) =>
      useCost ? (entry.goodsCost > 0 ? entry.goodsCost : 0) : entry.qty > 0 ? entry.qty : 0;
    const weightTotal = useCost ? costTotal : qtyTotal;
    return baseEntries.map((entry) => round2((pool * weightOf(entry)) / weightTotal));
  })();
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
      mergedNos.push(`${waybillDisplayLabel(waybill)} 与 ${others} 个采购单合并发货`);
    }
  });
  const parts: string[] = [];
  if (touched.length) {
    const nos = touched.map((waybill) => waybillDisplayLabel(waybill)).join('、');
    parts.push(`来自发货 ${nos}`);
  }
  if (mergedCount > 0) parts.push(`与 ${mergedCount} 个采购单合并发货`);
  return {
    share,
    waybills: touched,
    mergedCount,
    text: parts.join('，'),
    hasWaybill: touched.some((waybill) => waybillShipMethod(waybill) === 'express'),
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

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function monthKeyOf(value: string): string {
  const text = String(value || '').trim();
  if (!text) return '';
  const match = /^(\d{4})[-/](\d{1,2})/.exec(text);
  if (match) return `${match[1]}-${pad2(Number(match[2]))}`;
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}`;
}

export function monthLabelOf(value: string): string {
  const key = monthKeyOf(value);
  if (!key) return '';
  const [year, month] = key.split('-');
  return `${year} 年 ${Number(month)} 月`;
}

export interface PeriodInfo {
  periodLabel: string;
  hint: string;
  shortHint: string;
}

export function getPeriodInfo(now: Date = new Date()): PeriodInfo {
  const periodLabel = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月`;
  return {
    periodLabel,
    hint: `当前为 ${periodLabel}账期，按自然月对账：当月产生的采购计入当月数据；次月产生的退费记入退费发生月，并回溯关联原采购单。`,
    shortHint: '按自然月对账：当月采购计入当月，次月退费记入发生月并回溯关联原采购单',
  };
}

export function isCrossMonthRefund(waybill: Waybill, refund: WaybillRefund): boolean {
  const waybillMonth = monthKeyOf(waybill.shippedAt);
  const refundMonth = monthKeyOf(refund.happenedAt);
  return !!(waybillMonth && refundMonth && waybillMonth !== refundMonth);
}

export interface RefundPeriodInfo {
  crossMonth: boolean;
  monthKey: string;
  monthLabel: string;
  hint: string;
}

function originalOrderNoOfWaybill(waybill: Waybill, records: PurchaseRecord[]): string {
  const record =
    records.find((item) => item.id === waybill.ownerRecordId) ||
    records.find((item) => (waybill.lines || []).some((line) => line.recordId === item.id));
  return record?.orderNo || '';
}

export function refundPeriodInfo(
  refund: WaybillRefund,
  waybill: Waybill,
  records: PurchaseRecord[],
): RefundPeriodInfo {
  const monthKey = monthKeyOf(refund.happenedAt);
  const label = monthLabelOf(monthKey);
  if (!monthKey) return { crossMonth: false, monthKey: '', monthLabel: '', hint: '' };
  const crossMonth = isCrossMonthRefund(waybill, refund);
  if (crossMonth) {
    const orderNo = originalOrderNoOfWaybill(waybill, records);
    return {
      crossMonth,
      monthKey,
      monthLabel: label,
      hint: `记入 ${label}，回溯关联原采购单 ${orderNo || '-'}`,
    };
  }
  return {
    crossMonth,
    monthKey,
    monthLabel: label,
    hint: `记入当月（${label}），直接冲减原运单分摊`,
  };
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
      refunds: [
        { id: 'rf-sf-1', amount: 2, happenedAt: '2026-12-22 10:30:00' },
        { id: 'rf-sf-2', amount: 2.5, happenedAt: '2027-01-06 09:20:00' },
      ],
      lines: [{ recordId: manualRecord.id, goodsKey: manualGoodsKey, qty: 7 }],
      rule: 'qty',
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
      rule: 'qty',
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
      refunds: [
        { id: 'rf-zto-1', amount: 1.5, happenedAt: '2026-12-27 14:10:00' },
        { id: 'rf-zto-2', amount: 3, happenedAt: '2027-01-05 10:00:00' },
      ],
      lines: [{ recordId: ztoRecord.id, goodsKey: ztoGoodsKey, qty: 8 }],
      rule: 'manual',
      manualShares: { [shareKey]: '10.50' },
      ownerRecordId: ztoRecord.id,
    });
  }

  const onlineOrder = 'PO20261215000005';
  const onlineRecord = byOrder(onlineOrder);
  const onlineGoods = onlineRecord?.goods?.[0];
  if (onlineRecord && onlineGoods) {
    waybills.push({
      id: 'wb-online-1',
      waybillNo: 'YTO2026121500005',
      carrier: '圆通速递',
      supplier: onlineRecord.suppliers[0] || '义乌箱包厂',
      shippedAt: '2026-12-15 18:30:00',
      purchaseFee: 12,
      refunds: [
        { id: 'rf-online-1', amount: 2, happenedAt: '2026-12-18 09:30:00' },
        { id: 'rf-online-2', amount: 3.6, happenedAt: '2027-01-08 14:20:00' },
      ],
      lines: [{ recordId: onlineRecord.id, goodsKey: onlineGoods.key, qty: goodsEffectiveQty(onlineGoods) }],
      rule: 'qty',
      ownerRecordId: onlineRecord.id,
    });
  }

  const inviteOrder = 'PO20261224000001';
  const inviteRecord = byOrder(inviteOrder);
  if (inviteRecord && inviteRecord.goods.length) {
    waybills.push({
      id: 'wb-invite-1',
      waybillNo: 'YT2026122400001',
      carrier: '中通快递',
      supplier: inviteRecord.suppliers[0] || '深圳皮具供应商',
      shippedAt: '2026-12-24 15:00:00',
      purchaseFee: 28,
      refunds: [{ id: 'rf-invite-1', amount: 2.4, happenedAt: '2027-01-07 11:15:00' }],
      lines: inviteRecord.goods.map((item) => ({
        recordId: inviteRecord.id,
        goodsKey: item.key,
        qty: goodsEffectiveQty(item),
      })),
      rule: 'qty',
      ownerRecordId: inviteRecord.id,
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
        { id: 'rf-shared-3', amount: 4.5, happenedAt: '2027-01-04 10:30:00' },
      ],
      lines: [
        { recordId: recordA.id, goodsKey: goodsA, qty: recordA ? goodsEffectiveQty(recordA.goods[0]) : 1 },
        { recordId: recordB.id, goodsKey: goodsB, qty: recordB ? goodsEffectiveQty(recordB.goods[0]) : 1 },
      ],
      rule: 'qty',
      ownerRecordId: recordA.id,
    });
  }

  const coveredQty = new Map<string, number>();
  waybills.forEach((waybill) => {
    (waybill.lines || []).forEach((line) => {
      const key = lineKey(line.recordId, line.goodsKey);
      coveredQty.set(key, (coveredQty.get(key) || 0) + (Number(line.qty) || 0));
    });
  });
  const supplierByShareKey = new Map<string, Waybill>();
  let supplierSeq = 0;
  records.forEach((record) => {
    if (record.lifecycle === 'void') return;
    (record.supplierShipments || []).forEach((shipment) => {
      const method: WaybillShipMethod =
        shipment.shipMethod === 2 ? 'lalamove' : shipment.shipMethod === 3 ? 'self' : 'express';
      const lines: WaybillLine[] = [];
      shipment.goodsKeys.forEach((goodsKey) => {
        const item = record.goods.find((goods) => goods.key === goodsKey);
        if (!item) return;
        const qty = goodsEffectiveQty(item);
        const key = lineKey(record.id, goodsKey);
        const already = coveredQty.get(key) || 0;
        const remain = Math.max(0, qty - already);
        if (remain <= 0) return;
        lines.push({ recordId: record.id, goodsKey, qty: remain });
        coveredQty.set(key, already + remain);
      });
      if (!lines.length) return;
      const identity = method === 'express' ? shipment.trackingNo.trim() : shipment.contactPhone.trim();
      const shareKey = identity
        ? waybillShareKey(method, shipment.trackingNo, shipment.contactPhone)
        : `${method}|empty|${record.id}|${shipment.id}`;
      const existing = supplierByShareKey.get(shareKey);
      if (existing) {
        existing.lines = [...existing.lines, ...lines];
        return;
      }
      supplierSeq += 1;
      const waybill: Waybill = {
        id: `wb-supplier-${supplierSeq}`,
        waybillNo: method === 'express' ? shipment.trackingNo.trim() : '',
        carrier: method === 'express' ? shipment.expressCompany.trim() : '',
        supplier: record.suppliers[0] || '',
        shippedAt: shipment.shippedAt,
        purchaseFee: '',
        refunds: [],
        lines,
        rule: 'qty',
        ownerRecordId: record.id,
        shipMethod: method,
        contactName: shipment.contactName.trim(),
        contactPhone: shipment.contactPhone.trim(),
        plateNo: shipment.plateNo.trim(),
        fromSupplier: true,
      };
      supplierByShareKey.set(shareKey, waybill);
      waybills.push(waybill);
    });
  });

  return waybills;
}

export interface OrderFreightOverride {
  freight: number;
  adjust: number;
}

export function buildReportFreightOverrides(
  records: PurchaseRecord[],
  waybills: Waybill[],
): Record<string, OrderFreightOverride> {
  const result: Record<string, OrderFreightOverride> = {};
  const recordById = new Map(records.map((record) => [record.id, record]));

  waybills.forEach((waybill) => {
    if (waybillShipMethod(waybill) !== 'express') return;
    const fullAlloc = allocateWaybill(waybill, records);
    const crossRefund = round2(
      (waybill.refunds || [])
        .filter((refund) => isCrossMonthRefund(waybill, refund))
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
      let crossShare = 0;
      if (crossRefund !== 0) {
        if (weightTotal > 0) crossShare = round2((crossRefund * entryWeight) / weightTotal);
        else crossShare = round2(crossRefund / Math.max(recordIds.size, 1));
      }
      const current = result[record.orderNo] || { freight: 0, adjust: 0 };
      result[record.orderNo] = {
        freight: round2(current.freight + fullShare),
        adjust: round2(current.adjust - crossShare),
      };
    });
  });

  return result;
}
