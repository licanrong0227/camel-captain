import ordersJson from './orders.json';
import { VIRTUAL_ORDERS } from './virtualOrders';
import { PURCHASE_PLATFORMS } from '../components/purchasePlatforms';
import { createPurchaseRecords } from './purchaseManagement';
import {
  buildReportFreightOverrides,
  createSeedWaybills,
  DEFAULT_RECONCILE_CONFIG,
} from './freightManagement';

export type ReportSource = 'system' | 'virtual';

export interface ReportRow {
  key: string;
  source: ReportSource;
  purchaseNo: string;
  platformOrderNo: string;
  productCode: string;
  skuSpec: string;
  purchaseQty: number;
  purchaseAmount: number;
  shippingFee: number;
  freightAdjust: number;
  channel: string;
  channelOrderNo: string;
  supplierName: string;
  purchaseTime: string;
  domesticTrackingNo: string;
}

export const SOURCE_LABEL: Record<ReportSource, string> = {
  system: '系统采购单',
  virtual: '手工采购',
};

export const CHANNEL_OPTIONS = PURCHASE_PLATFORMS.map((platform) => platform.name).filter(Boolean);

const MOCK_SHIPPING_FEE: Record<string, number> = {
  PO20261221000007: 12,
  PO20261221000008: 8,
  PO20261221000005: 18,
  PO20261215000010: 15,
  PO20261219000002: 10,
  PO20261208000001: 6,
  PO20261207000002: 20,
  PO20261212000001: 9,
};

const round2 = (value: number) => Math.round(value * 100) / 100;

function formatDateTime(value: unknown): string {
  const text = String(value ?? '').trim();
  const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?/.exec(text);
  if (!match) return '';
  return `${match[1]} ${match[2]}:${match[3] || '00'}`;
}

function systemSkuSpec(row: any): string {
  const info = Array.isArray(row.purchaseSkuInfo) ? row.purchaseSkuInfo : [];
  const hit = info.find((item: any) => item && item.label === 'SKU规格型号');
  if (hit && String(hit.value ?? '').trim()) return String(hit.value).trim();
  const saleSku = String(row.saleItemSku ?? '').trim();
  if (saleSku) return saleSku;
  const varietals = Array.isArray(row.saleSkuVarietals) ? row.saleSkuVarietals : [];
  const joined = varietals
    .map((item: any) => String(item?.value ?? '').trim())
    .filter(Boolean)
    .join(' / ');
  return joined || '-';
}

function splitByQuantity(total: number, quantities: number[]): number[] {
  const sum = quantities.reduce((acc, qty) => acc + qty, 0);
  if (!quantities.length || !sum) return quantities.map(() => 0);
  let allocated = 0;
  return quantities.map((qty, index) => {
    if (index === quantities.length - 1) return round2(total - allocated);
    const part = round2((total * qty) / sum);
    allocated = round2(allocated + part);
    return part;
  });
}

function buildSystemRows(): ReportRow[] {
  const rawRows = ((ordersJson as any).rows as any[]).filter(
    (row) => !['已作废', '已拒绝'].includes(String(row?.statusText ?? '').trim()),
  );
  const groups = new Map<string, any[]>();
  rawRows.forEach((row) => {
    const poNo = String(row?.purchaseOrder?.orderNo ?? '').trim();
    const list = groups.get(poNo) || [];
    list.push(row);
    groups.set(poNo, list);
  });

  const result: ReportRow[] = [];
  let poIndex = 0;
  groups.forEach((rows, poNo) => {
    const po = rows[0]?.purchaseOrder || {};
    const quantities = rows.map((row) => Number(row.purchaseQty) || 0);
    const orderAmount = Number(po.orderAmount) || 0;
    let amounts: number[];
    if (rows.length === 1) {
      const row = rows[0];
      const totalPrice = Number(row.totalPrice) || 0;
      const price = Number(row.price) || 0;
      const fallback = price > 0 ? price * quantities[0] : 0;
      amounts = [orderAmount > 0 ? orderAmount : totalPrice > 0 ? totalPrice : fallback];
    } else {
      const rowAmounts = rows.map((row) => {
        const totalPrice = Number(row.totalPrice) || 0;
        if (totalPrice > 0) return totalPrice;
        const price = Number(row.price) || 0;
        const qty = Number(row.purchaseQty) || 0;
        return price > 0 ? price * qty : 0;
      });
      if (rowAmounts.some((v) => v > 0)) {
        amounts = rowAmounts;
      } else if (orderAmount > 0) {
        amounts = splitByQuantity(orderAmount, quantities);
      } else {
        const mockUnit = 15 + (poIndex % 4) * 5;
        amounts = quantities.map((qty) => round2(qty * mockUnit));
      }
    }

    const feeBase = Number(po.shippingFee) > 0 ? Number(po.shippingFee) : MOCK_SHIPPING_FEE[poNo] || 0;
    const fees = rows.length === 1 ? [feeBase] : splitByQuantity(feeBase, quantities);

    const channel = String(po.platformName ?? '').trim();
    const platformOrderNoRaw = String(po.platformOrderNo ?? '').trim();
    const channelOrderNo =
      channel === '1688' && /^\d{10,}$/.test(platformOrderNoRaw) && platformOrderNoRaw !== poNo
        ? platformOrderNoRaw
        : '';

    rows.forEach((row, index) => {
      result.push({
        key: `system-${row.id ?? `${poNo}-${index}`}`,
        source: 'system',
        purchaseNo: poNo,
        platformOrderNo: String(row.saleOrderNo ?? '').trim(),
        productCode: String(row.saleItemCode ?? '').trim(),
        skuSpec: systemSkuSpec(row),
        purchaseQty: quantities[index],
        purchaseAmount: round2(amounts[index] || 0),
        shippingFee: round2(fees[index] || 0),
        freightAdjust: 0,
        channel,
        channelOrderNo,
        supplierName: String(po.supplierName ?? '').trim(),
        purchaseTime: formatDateTime(po.orderDate),
        domesticTrackingNo: String(po.shippingNo ?? '').trim(),
      });
    });
    poIndex += 1;
  });

  return result;
}

// 演示数据补齐：部分手工采购单与系统 SKU 对齐、补未关联平台订单的手工采购单
const VIRTUAL_OVERRIDES: Record<number, Partial<Pick<ReportRow, 'productCode' | 'skuSpec' | 'platformOrderNo'>>> = {
  1: { productCode: '1123231016', skuSpec: 'PKG-BOX-01' },
  2: { productCode: '1108649788', skuSpec: 'SC-MINI-20', platformOrderNo: '324406130366' },
  5: { productCode: '1140678887', skuSpec: 'DR-37-GB', platformOrderNo: '' },
  6: { platformOrderNo: '' },
};

function buildVirtualRows(): ReportRow[] {
  return VIRTUAL_ORDERS.filter((row) => !row.manualLifecycle || row.manualLifecycle === 'completed').map((row) => {
    const override = VIRTUAL_OVERRIDES[row.id] || {};
    return {
      key: `virtual-${row.id}`,
      source: 'virtual',
      purchaseNo: String(row.purchaseOrderNo ?? '').trim(),
      platformOrderNo:
        (override.platformOrderNo !== undefined ? override.platformOrderNo : row.platformOrderNo) || '',
      productCode: String(override.productCode ?? row.productCode ?? '').trim(),
      skuSpec: String(override.skuSpec ?? row.skuCode ?? '').trim() || '-',
      purchaseQty: Number(row.purchaseQty) || 0,
      purchaseAmount: round2(Number(row.totalAmount) || 0),
      shippingFee: round2(Number(row.shippingFee) || 0),
      freightAdjust: 0,
      channel: String(row.platformName ?? '').trim(),
      channelOrderNo: '',
      supplierName: String(row.supplierName ?? '').trim(),
      purchaseTime: formatDateTime(row.purchaseTime),
      domesticTrackingNo: String(row.domesticTrackingNo ?? '').trim(),
    };
  });
}

// 演示数据补齐：让聚合视图展开时尽量多行（采购单 / 订单聚合组不少于 3 行，SKU 组不少于 2 行）
const EXTRA_FEE_CYCLE = [0, 8, 6, 0, 10, 0, 12, 0];

interface SkuPoolItem {
  productCode: string;
  skuSpec: string;
  unitPrice: number;
}

function buildSkuPools(rows: ReportRow[]): Record<ReportSource, SkuPoolItem[]> {
  const result: Record<ReportSource, SkuPoolItem[]> = { system: [], virtual: [] };
  (Object.keys(result) as ReportSource[]).forEach((source) => {
    const map = new Map<string, { productCode: string; skuSpec: string; amount: number; qty: number }>();
    rows
      .filter((row) => row.source === source)
      .forEach((row) => {
        const productCode = (row.productCode || '').trim();
        const skuSpec = (row.skuSpec || '').trim();
        if (!productCode || !skuSpec || productCode === '-' || skuSpec === '-') return;
        const key = `${productCode}||${skuSpec}`;
        const hit = map.get(key) || { productCode, skuSpec, amount: 0, qty: 0 };
        hit.amount += row.purchaseAmount;
        hit.qty += row.purchaseQty;
        map.set(key, hit);
      });
    result[source] = Array.from(map.values()).map((item, index) => ({
      productCode: item.productCode,
      skuSpec: item.skuSpec,
      unitPrice: item.qty > 0 && item.amount > 0 ? round2(item.amount / item.qty) : 12 + (index % 5) * 7,
    }));
  });
  return result;
}

function withAggregationDemoRows(base: ReportRow[]): ReportRow[] {
  const pools = buildSkuPools(base);
  const cursors: Record<ReportSource, number> = { system: 0, virtual: 0 };
  let seq = 0;

  const pickCombo = (source: ReportSource, used: Set<string>): SkuPoolItem | null => {
    const pool = pools[source];
    for (let guard = 0; guard < pool.length; guard += 1) {
      const item = pool[cursors[source] % pool.length];
      cursors[source] += 1;
      if (!used.has(`${item.productCode}||${item.skuSpec}`)) return item;
    }
    return null;
  };

  const appendExtra = (target: ReportRow[], template: ReportRow, used: Set<string>) => {
    const combo = pickCombo(template.source, used);
    if (!combo) return;
    used.add(`${combo.productCode}||${combo.skuSpec}`);
    seq += 1;
    const qty = 1 + (seq % 4);
    target.push({
      key: `extra-${template.purchaseNo || 'po'}-${seq}`,
      source: template.source,
      purchaseNo: template.purchaseNo,
      platformOrderNo: template.platformOrderNo,
      productCode: combo.productCode,
      skuSpec: combo.skuSpec,
      purchaseQty: qty,
      purchaseAmount: round2(qty * combo.unitPrice),
      shippingFee: EXTRA_FEE_CYCLE[seq % EXTRA_FEE_CYCLE.length],
      freightAdjust: 0,
      channel: template.channel,
      channelOrderNo: template.channelOrderNo,
      supplierName: template.supplierName,
      purchaseTime: template.purchaseTime,
      domesticTrackingNo: template.domesticTrackingNo,
    });
  };

  const poGroups = new Map<string, ReportRow[]>();
  base.forEach((row) => {
    const key = row.purchaseNo || '-';
    const list = poGroups.get(key) || [];
    list.push(row);
    poGroups.set(key, list);
  });

  const result: ReportRow[] = [];
  const poUsed = new Map<string, Set<string>>();
  poGroups.forEach((list, poNo) => {
    const rows = [...list];
    const used = new Set(list.map((row) => `${row.productCode}||${row.skuSpec}`));
    poUsed.set(poNo, used);
    for (let line = list.length; line < 3; line += 1) {
      appendExtra(rows, list[0], used);
    }
    result.push(...rows);
  });

  // 个别平台订单只落在一行明细上，补一行同订单明细
  const orderCount = new Map<string, number>();
  result.forEach((row) => {
    if (!row.platformOrderNo) return;
    orderCount.set(row.platformOrderNo, (orderCount.get(row.platformOrderNo) || 0) + 1);
  });
  [...result].forEach((row) => {
    if (!row.platformOrderNo || (orderCount.get(row.platformOrderNo) || 0) >= 2) return;
    const used = poUsed.get(row.purchaseNo || '-') || new Set<string>();
    const extra: ReportRow[] = [];
    appendExtra(extra, row, used);
    orderCount.set(row.platformOrderNo, (orderCount.get(row.platformOrderNo) || 0) + extra.length);
    result.push(...extra);
  });

  return result;
}

function dedupeShippingFeeByTrackingNo(rows: ReportRow[]): ReportRow[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    const trackingNo = (row.domesticTrackingNo || '').trim();
    if (!trackingNo) return row;
    if (!seen.has(trackingNo)) {
      seen.add(trackingNo);
      return row;
    }
    return row.shippingFee ? { ...row, shippingFee: 0 } : row;
  });
}

function applyFreightOverrides(rows: ReportRow[]): ReportRow[] {
  const records = createPurchaseRecords();
  const waybills = createSeedWaybills(records);
  const overrides = buildReportFreightOverrides(records, waybills, DEFAULT_RECONCILE_CONFIG);
  const groups = new Map<string, number[]>();
  rows.forEach((row, index) => {
    if (!overrides[row.purchaseNo]) return;
    const list = groups.get(row.purchaseNo) || [];
    list.push(index);
    groups.set(row.purchaseNo, list);
  });
  if (!groups.size) return rows;
  const next = [...rows];
  groups.forEach((indices, poNo) => {
    const override = overrides[poNo];
    const weights = indices.map((index) => next[index].purchaseAmount || next[index].purchaseQty);
    const fees = splitByQuantity(override.freight, weights);
    const adjusts = splitByQuantity(override.adjust, weights);
    indices.forEach((rowIndex, k) => {
      next[rowIndex] = { ...next[rowIndex], shippingFee: fees[k], freightAdjust: adjusts[k] };
    });
  });
  return next;
}

export const REPORT_ROWS: ReportRow[] = applyFreightOverrides(
  dedupeShippingFeeByTrackingNo(
    withAggregationDemoRows([...buildSystemRows(), ...buildVirtualRows()]),
  ),
);

export const REPORT_SUPPLIERS: string[] = Array.from(
  new Set(REPORT_ROWS.map((row) => row.supplierName).filter(Boolean)),
).sort((a, b) => a.localeCompare(b, 'zh-CN'));
