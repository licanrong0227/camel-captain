import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { Btn, Modal } from './Dialogs';
import { Select, type SelectOption } from './Select';
import NumberInput from './NumberInput';
import UnifiedExportDialog from '../../common/UnifiedExportDialog';
import ExportCreatedDialog from '../../common/ExportCreatedDialog';
import { VirtualDateTimePicker } from './VirtualPurchaseEditDialog';
import { validateDateTimeText } from './virtualPurchaseTemplate';
import { ManualCostImportDialog, type CostImportPayload } from './ManualCostImportDialog';
import { downloadManualCostTemplate, type ManualCostTemplateData } from './manualCostTemplate';
import type { PurchaseAdjustment, PurchaseGoodsItem, PurchaseRecord } from '../data/purchaseManagement';
import {
  allocateWaybill,
  buildWaybillAllocations,
  getReconcileInfo,
  goodsEffectiveQty,
  isAfterCutoff,
  isSharedWaybill,
  lineKey,
  recordFreightSummary,
  recordUnassignedQty,
  refundCutoffHint,
  waybillPool,
  waybillTouchRecordIds,
  type ReconcileConfig,
  type Waybill,
  type WaybillRule,
} from '../data/freightManagement';

type ToastType = 'success' | 'warning' | 'error' | 'info';

interface AdjustmentDraft {
  name: string;
  mode: 'add' | 'minus';
  value: string;
}

interface GoodsDraft {
  key: string;
  actualQty: string;
  unitPrice: string;
  goodsCost: string;
  adjustments: AdjustmentDraft[];
}

interface CostFormState {
  supplier: string;
  purchaseTime: string;
  shippingFee: string;
  trackingNo: string;
  remark: string;
  goods: GoodsDraft[];
}

const ADJUST_MODE_OPTIONS: SelectOption[] = [
  { label: '加', value: 'add' },
  { label: '减', value: 'minus' },
];

const WAYBILL_RULE_OPTIONS: SelectOption[] = [
  { label: '按商品成本金额比例', value: 'ratio' },
  { label: '手工指定', value: 'manual' },
];

interface NewWaybillDraft {
  waybillNo: string;
  carrier: string;
  shippedAt: string;
  purchaseFee: string;
  rule: WaybillRule;
  qtyByGoods: Record<string, string>;
}

function cloneWaybills(waybills: Waybill[]): Waybill[] {
  return waybills.map((waybill) => ({
    ...waybill,
    refunds: (waybill.refunds || []).map((refund) => ({ ...refund })),
    lines: (waybill.lines || []).map((line) => ({ ...line })),
    manualShares: waybill.manualShares ? { ...waybill.manualShares } : undefined,
  }));
}

function formatNowText(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(
    now.getMinutes(),
  )}:${pad(now.getSeconds())}`;
}

function allocatedQtyOf(waybills: Waybill[], recordId: string, goodsKey: string): number {
  return waybills.reduce(
    (sum, waybill) =>
      sum +
      (waybill.lines || [])
        .filter((line) => line.recordId === recordId && line.goodsKey === goodsKey)
        .reduce((lineSum, line) => lineSum + (Number(line.qty) || 0), 0),
    0,
  );
}

const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;
const TWO_DECIMALS_PATTERN = /^\d+(\.\d{1,2})?$/;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function validateActualQty(value: string): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (!/^\d+$/.test(text) || Number(text) <= 0) return '实际采购数量须为大于 0 的正整数';
  return '';
}

function validateUnitPrice(value: string): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (!NUMBER_PATTERN.test(text)) return '采购单价格式不正确，请输入数字';
  if (Number(text) < 0) return '采购单价不能为负数';
  if (!TWO_DECIMALS_PATTERN.test(text)) return '采购单价最多保留 2 位小数';
  return '';
}

function validateShippingFee(value: string): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (!NUMBER_PATTERN.test(text)) return '采购运费格式不正确，请输入数字';
  if (Number(text) < 0) return '采购运费不能为负数';
  if (!TWO_DECIMALS_PATTERN.test(text)) return '采购运费最多保留 2 位小数';
  return '';
}

function validateGoodsCost(value: string): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (!NUMBER_PATTERN.test(text)) return '商品成本格式不正确，请输入数字';
  if (Number(text) < 0) return '商品成本不能为负数';
  if (!TWO_DECIMALS_PATTERN.test(text)) return '商品成本最多保留 2 位小数';
  return '';
}

function normalizeAmountText(value: string): string {
  const text = String(value ?? '').trim();
  return text.endsWith('.') ? text.slice(0, -1) : text;
}

function parseQtyNumber(value: string): number | null {
  const text = String(value ?? '').trim();
  if (!text || validateActualQty(text)) return null;
  return Number(text);
}

function computeGoodsCostText(qtyText: string, unitPriceText: string): string {
  const qty = parseQtyNumber(qtyText);
  if (qty === null) return '';
  const priceText = normalizeAmountText(unitPriceText);
  if (!priceText || validateUnitPrice(priceText)) return '';
  return round2(qty * Number(priceText)).toFixed(2);
}

function computeUnitPriceText(goodsCostText: string, qtyText: string): string {
  const qty = parseQtyNumber(qtyText);
  if (qty === null) return '';
  const costText = normalizeAmountText(goodsCostText);
  if (!costText || validateGoodsCost(costText)) return '';
  return String(round2(Number(costText) / qty));
}

function goodsCostOf(draft: GoodsDraft): number | null {
  if (parseQtyNumber(draft.actualQty) === null) return null;
  const text = normalizeAmountText(draft.goodsCost);
  if (!text || validateGoodsCost(text)) return null;
  return round2(Number(text));
}

function adjustmentNetOf(rows: AdjustmentDraft[]): number {
  return round2(
    rows.reduce((sum, item) => {
      const amount = Number(item.value) || 0;
      return sum + (item.mode === 'minus' ? -amount : amount);
    }, 0),
  );
}

function adjustmentText(net: number): string {
  if (!net) return '¥ 0.00';
  return `${net > 0 ? '+' : '−'} ¥ ${Math.abs(net).toFixed(2)}`;
}

function moneyText(value: number): string {
  return `¥ ${value.toFixed(2)}`;
}

function toAdjustmentDrafts(items?: PurchaseAdjustment[]): AdjustmentDraft[] {
  if (!items || !items.length) return [];
  return items.map((item) => ({
    name: item.name || '',
    mode: item.mode === 'minus' ? 'minus' : 'add',
    value: item.value === null || item.value === undefined ? '' : String(item.value),
  }));
}

function buildInitialForm(record: PurchaseRecord): CostFormState {
  return {
    supplier: record.suppliers[0] || '',
    purchaseTime: record.purchaseTime || '',
    shippingFee: record.shippingFee || '',
    trackingNo: record.trackingNo || record.goods[0]?.trackingNo || '',
    remark: record.remark || '',
    goods: record.goods.map((item) => {
      const actualQty = item.actualQty || (item.planQty ? String(item.planQty) : '');
      const unitPrice = item.unitPrice || '';
      return {
        key: item.key,
        actualQty,
        unitPrice,
        goodsCost: item.goodsCost || computeGoodsCostText(actualQty, unitPrice),
        adjustments: toAdjustmentDrafts(item.adjustments),
      };
    }),
  };
}

export default function ManualCostDialog({
  record,
  records,
  waybills,
  reconcileConfig,
  onClose,
  onSubmit,
  onSync,
  onNotify,
  onCopy,
  onPreview,
}: {
  record: PurchaseRecord;
  records: PurchaseRecord[];
  waybills: Waybill[];
  reconcileConfig: ReconcileConfig;
  onClose: () => void;
  onSubmit: (next: PurchaseRecord, nextWaybills: Waybill[]) => void;
  onSync?: () => void;
  onNotify: (type: ToastType, text: string) => void;
  onCopy: (value: string) => void;
  onPreview: (src: string) => void;
}) {
  const [form, setForm] = useState<CostFormState>(() => buildInitialForm(record));
  const [waybillDrafts, setWaybillDrafts] = useState<Waybill[]>(() => cloneWaybills(waybills));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [importOpen, setImportOpen] = useState(false);
  const [adjustEdit, setAdjustEdit] = useState<{ rowIndex: number; rows: AdjustmentDraft[] } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCreatedOpen, setExportCreatedOpen] = useState(false);
  const [deleteGoodsKey, setDeleteGoodsKey] = useState<string | null>(null);
  const [newWaybill, setNewWaybill] = useState<NewWaybillDraft | null>(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeWaybillId, setMergeWaybillId] = useState('');
  const [deleteWaybillId, setDeleteWaybillId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const syncTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    },
    [],
  );

  const isSystem = !record.id.startsWith('created-') && (record.method === 'online' || record.method === 'invite');
  const reconcileInfo = useMemo(() => getReconcileInfo(reconcileConfig), [reconcileConfig]);

  const updateField = <K extends keyof CostFormState>(key: K, value: CostFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[String(key)];
        return next;
      });
    }
  };

  const updateGoods = (index: number, field: 'actualQty' | 'unitPrice' | 'goodsCost', value: string) => {
    setForm((prev) => ({
      ...prev,
      goods: prev.goods.map((item, i) => {
        if (i !== index) return item;
        if (field === 'actualQty') {
          const next = { ...item, actualQty: value };
          const qty = parseQtyNumber(value);
          if (qty === null) {
            next.goodsCost = '';
            return next;
          }
          const priceText = normalizeAmountText(item.unitPrice);
          if (priceText && !validateUnitPrice(priceText)) {
            next.goodsCost = computeGoodsCostText(value, item.unitPrice);
          } else {
            const costText = normalizeAmountText(item.goodsCost);
            if (costText && !validateGoodsCost(costText)) {
              next.unitPrice = computeUnitPriceText(costText, value);
            } else {
              next.goodsCost = '';
            }
          }
          return next;
        }
        if (field === 'unitPrice') {
          const next = { ...item, unitPrice: value };
          const priceText = normalizeAmountText(value);
          next.goodsCost = priceText && !validateUnitPrice(priceText)
            ? computeGoodsCostText(item.actualQty, value)
            : '';
          return next;
        }
        const next = { ...item, goodsCost: value };
        const costText = normalizeAmountText(value);
        if (!costText) {
          next.unitPrice = '';
          return next;
        }
        if (parseQtyNumber(item.actualQty) === null) {
          next.unitPrice = '';
          return next;
        }
        next.unitPrice = computeUnitPriceText(costText, item.actualQty);
        return next;
      }),
    }));
    const rowPrefix = `goods:${form.goods[index].key}:`;
    const errorKeys = [`${rowPrefix}qty`, `${rowPrefix}price`, `${rowPrefix}cost`];
    if (errorKeys.some((key) => errors[key])) {
      setErrors((prev) => {
        const next = { ...prev };
        errorKeys.forEach((key) => delete next[key]);
        return next;
      });
    }
  };

  const goodsMetaByKey = useMemo(
    () => new Map(record.goods.map((item) => [item.key, item] as const)),
    [record.goods],
  );
  const remainingGoods = useMemo(
    () =>
      form.goods
        .map((draft) => goodsMetaByKey.get(draft.key))
        .filter((item): item is PurchaseGoodsItem => Boolean(item)),
    [form.goods, goodsMetaByKey],
  );
  const deleteGoodsItem = deleteGoodsKey ? goodsMetaByKey.get(deleteGoodsKey) || null : null;

  const previewRecord = useMemo<PurchaseRecord>(() => {
    const goods: PurchaseGoodsItem[] = form.goods.flatMap((draft) => {
      const meta = goodsMetaByKey.get(draft.key);
      if (!meta) return [];
      const qtyText = draft.actualQty.trim();
      const priceNormalized = normalizeAmountText(draft.unitPrice);
      let costText = normalizeAmountText(draft.goodsCost);
      if (!costText || validateGoodsCost(costText)) {
        costText = computeGoodsCostText(qtyText, draft.unitPrice);
      }
      let priceText = priceNormalized;
      if (costText && !priceText) priceText = computeUnitPriceText(costText, qtyText);
      return [
        {
          ...meta,
          actualQty: qtyText ? String(Number(qtyText)) : '',
          unitPrice:
            priceText && !validateUnitPrice(priceText) ? Number(priceText).toFixed(2) : '',
          goodsCost:
            costText && !validateGoodsCost(costText) ? Number(costText).toFixed(2) : '',
          trackingNo: form.trackingNo.trim(),
        },
      ];
    });
    return {
      ...record,
      suppliers: form.supplier.trim() ? [form.supplier.trim()] : [],
      purchaseTime: form.purchaseTime.trim(),
      remark: form.remark,
      planQty: goods.reduce((sum, item) => sum + (Number(item.planQty) || 0), 0),
      actualQty: goods.reduce((sum, item) => sum + (Number(item.actualQty) || 0), 0),
      goods,
    };
  }, [form, record, goodsMetaByKey]);

  const previewRecords = useMemo<PurchaseRecord[]>(() => {
    if (!records.some((candidate) => candidate.id === record.id)) return [...records, previewRecord];
    return records.map((candidate) => (candidate.id === record.id ? previewRecord : candidate));
  }, [records, previewRecord, record.id]);

  const myWaybills = useMemo(
    () =>
      waybillDrafts.filter(
        (waybill) => waybillTouchRecordIds(waybill).includes(record.id) || waybill.ownerRecordId === record.id,
      ),
    [waybillDrafts, record.id],
  );

  const allocations = useMemo(
    () => buildWaybillAllocations(waybillDrafts, previewRecords, record.id),
    [waybillDrafts, previewRecords, record.id],
  );

  const freightSummary = useMemo(
    () => recordFreightSummary(record.id, waybillDrafts, previewRecords, allocations),
    [record.id, waybillDrafts, previewRecords, allocations],
  );

  const unassignedQty = useMemo(
    () => recordUnassignedQty(previewRecord, waybillDrafts),
    [previewRecord, waybillDrafts],
  );

  const supplierName = form.supplier.trim() || record.suppliers[0] || '';
  const mergeCandidates = useMemo(
    () =>
      waybillDrafts.filter(
        (waybill) =>
          waybill.supplier === supplierName && !waybillTouchRecordIds(waybill).includes(record.id),
      ),
    [waybillDrafts, supplierName, record.id],
  );

  const requestDeleteGoods = (key: string) => {
    if (form.goods.length <= 1) {
      onNotify('warning', '采购单至少保留 1 个商品');
      return;
    }
    setDeleteGoodsKey(key);
  };

  const confirmDeleteGoods = () => {
    if (!deleteGoodsKey) return;
    const targetKey = deleteGoodsKey;
    setForm((prev) => ({ ...prev, goods: prev.goods.filter((item) => item.key !== targetKey) }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        if (key.startsWith(`goods:${targetKey}:`)) delete next[key];
      });
      return next;
    });
    setDeleteGoodsKey(null);
  };

  const goodsCosts = useMemo(() => form.goods.map(goodsCostOf), [form.goods]);
  const goodsAdjustmentNets = useMemo(
    () => form.goods.map((item) => adjustmentNetOf(item.adjustments)),
    [form.goods],
  );
  const goodsCostTotal = useMemo(
    () => round2(goodsCosts.reduce<number>((sum, cost) => sum + (cost ?? 0), 0)),
    [goodsCosts],
  );
  const adjustmentTotal = useMemo(
    () => round2(goodsAdjustmentNets.reduce((sum, net) => sum + net, 0)),
    [goodsAdjustmentNets],
  );
  const freightShareTotal = freightSummary.share;
  const totalAmount = round2(goodsCostTotal + freightShareTotal + adjustmentTotal);
  const adjustmentOperator = adjustmentTotal < 0 ? '−' : '+';

  const adjustEditNet = adjustEdit ? adjustmentNetOf(adjustEdit.rows) : 0;
  const adjustEditTotalText =
    adjustEditNet === 0 ? '¥ 0.00' : `${adjustEditNet > 0 ? '+' : '−'} ¥ ${Math.abs(adjustEditNet).toFixed(2)}`;

  const openRowAdjustEdit = (rowIndex: number) => {
    const current = form.goods[rowIndex]?.adjustments || [];
    setAdjustEdit({
      rowIndex,
      rows: current.length ? current.map((item) => ({ ...item })) : [{ name: '', mode: 'add', value: '' }],
    });
  };

  const updateAdjustRows = (updater: (rows: AdjustmentDraft[]) => AdjustmentDraft[]) => {
    setAdjustEdit((prev) => (prev ? { ...prev, rows: updater(prev.rows) } : prev));
  };

  const commitAdjustEdit = () => {
    if (!adjustEdit) return;
    const cleaned = adjustEdit.rows.map((row) => ({
      ...row,
      value: row.value.endsWith('.') ? row.value.slice(0, -1) : row.value,
    }));
    const targetIndex = adjustEdit.rowIndex;
    setForm((prev) => ({
      ...prev,
      goods: prev.goods.map((item, index) => (index === targetIndex ? { ...item, adjustments: cleaned } : item)),
    }));
    setAdjustEdit(null);
  };

  const updateWaybillField = (waybillId: string, patch: Partial<Waybill>) => {
    setWaybillDrafts((prev) => prev.map((waybill) => (waybill.id === waybillId ? { ...waybill, ...patch } : waybill)));
    const errKey = `wb:${waybillId}`;
    if (errors[errKey]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[errKey];
        return next;
      });
    }
  };

  const handleWaybillRuleChange = (waybillId: string, rule: WaybillRule) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        if (rule === 'manual') {
          const ratioAlloc = allocateWaybill({ ...waybill, rule: 'ratio' }, previewRecords, record.id);
          const manualShares: Record<string, string> = {};
          ratioAlloc.entries.forEach((entry) => {
            manualShares[lineKey(entry.recordId, entry.goodsKey)] = entry.share.toFixed(2);
          });
          return { ...waybill, rule: 'manual', manualShares };
        }
        return { ...waybill, rule };
      }),
    );
  };

  const updateManualShare = (waybillId: string, shareKey: string, value: string) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        return { ...waybill, manualShares: { ...(waybill.manualShares || {}), [shareKey]: value } };
      }),
    );
  };

  const updateWaybillLineQty = (waybillId: string, recordId: string, goodsKey: string, value: string) => {
    const qty = value.trim() === '' ? 0 : Number(value) || 0;
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        return {
          ...waybill,
          lines: waybill.lines.map((line) =>
            line.recordId === recordId && line.goodsKey === goodsKey ? { ...line, qty } : line,
          ),
        };
      }),
    );
    const errKey = `wb:${waybillId}`;
    if (errors[errKey]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[errKey];
        return next;
      });
    }
  };

  const addWaybillRefund = (waybillId: string) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        return {
          ...waybill,
          refunds: [
            ...waybill.refunds,
            { id: `rf-${Date.now()}-${waybill.refunds.length}`, amount: '', happenedAt: formatNowText() },
          ],
        };
      }),
    );
  };

  const updateWaybillRefund = (
    waybillId: string,
    refundId: string,
    patch: { amount?: string; happenedAt?: string },
  ) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        return {
          ...waybill,
          refunds: waybill.refunds.map((refund) =>
            refund.id === refundId ? { ...refund, ...patch } : refund,
          ),
        };
      }),
    );
  };

  const removeWaybillRefund = (waybillId: string, refundId: string) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) =>
        waybill.id === waybillId
          ? { ...waybill, refunds: waybill.refunds.filter((refund) => refund.id !== refundId) }
          : waybill,
      ),
    );
  };

  const buildRemainingQtyMap = (): Record<string, string> => {
    const result: Record<string, string> = {};
    previewRecord.goods.forEach((item) => {
      const remaining = Math.max(
        0,
        goodsEffectiveQty(item) - allocatedQtyOf(waybillDrafts, record.id, item.key),
      );
      if (remaining > 0) result[item.key] = String(remaining);
    });
    return result;
  };

  const openNewWaybill = () => {
    const remainingMap = buildRemainingQtyMap();
    if (!Object.keys(remainingMap).length) {
      onNotify('warning', '当前采购单商品已全部分配运单');
      return;
    }
    setNewWaybill({
      waybillNo: '',
      carrier: '',
      shippedAt: previewRecord.purchaseTime || formatNowText(),
      purchaseFee: '',
      rule: 'ratio',
      qtyByGoods: remainingMap,
    });
  };

  const saveNewWaybill = () => {
    if (!newWaybill) return;
    const waybillNo = newWaybill.waybillNo.trim();
    if (!waybillNo) {
      onNotify('warning', '请输入运单号');
      return;
    }
    const feeError = validateShippingFee(newWaybill.purchaseFee);
    if (feeError) {
      onNotify('warning', feeError);
      return;
    }
    if (!newWaybill.shippedAt.trim()) {
      onNotify('warning', '请选择发货时间');
      return;
    }
    const timeError = validateDateTimeText(newWaybill.shippedAt, false);
    if (timeError) {
      onNotify('warning', '发货时间格式不正确');
      return;
    }
    const remainingMap = buildRemainingQtyMap();
    const lines: Waybill['lines'] = [];
    let overMessage = '';
    previewRecord.goods.forEach((item) => {
      const text = String(newWaybill.qtyByGoods[item.key] ?? '').trim();
      if (!text) return;
      const qty = Number(text);
      if (!Number.isInteger(qty) || qty < 0) {
        overMessage = `${item.title || item.productCode || '商品'}的分配数量须为大于等于 0 的整数`;
        return;
      }
      if (qty === 0) return;
      const remaining = Number(remainingMap[item.key] || 0);
      if (qty > remaining) {
        overMessage = `${item.title || item.productCode || '商品'}分配数量不能超过未分配数量 ${remaining}`;
        return;
      }
      lines.push({ recordId: record.id, goodsKey: item.key, qty });
    });
    if (overMessage) {
      onNotify('warning', overMessage);
      return;
    }
    if (!lines.length) {
      onNotify('warning', '请至少为一个商品行填写分配数量');
      return;
    }
    const nextWaybill: Waybill = {
      id: `wb-${Date.now()}`,
      waybillNo,
      carrier: newWaybill.carrier.trim(),
      supplier: supplierName,
      shippedAt: newWaybill.shippedAt.trim(),
      purchaseFee: Number(newWaybill.purchaseFee.trim()) || 0,
      refunds: [],
      lines,
      rule: newWaybill.rule,
      ownerRecordId: record.id,
    };
    setWaybillDrafts((prev) => [...prev, nextWaybill]);
    setNewWaybill(null);
    onNotify('success', '已新建运单');
  };

  const openMergeDialog = () => {
    if (!mergeCandidates.length) {
      onNotify('info', '暂无同供应商的其他运单可合并');
      return;
    }
    setMergeWaybillId(mergeCandidates[0].id);
    setMergeOpen(true);
  };

  const confirmMerge = () => {
    if (!mergeWaybillId) return;
    const remainingMap = buildRemainingQtyMap();
    const linesToAdd: Waybill['lines'] = previewRecord.goods
      .filter((item) => Number(remainingMap[item.key] || 0) > 0)
      .map((item) => ({
        recordId: record.id,
        goodsKey: item.key,
        qty: Number(remainingMap[item.key]) || 0,
      }));
    if (!linesToAdd.length) {
      onNotify('warning', '当前采购单商品已全部分配运单');
      setMergeOpen(false);
      return;
    }
    const target = waybillDrafts.find((waybill) => waybill.id === mergeWaybillId);
    setWaybillDrafts((prev) =>
      prev.map((waybill) =>
        waybill.id === mergeWaybillId
          ? { ...waybill, lines: [...waybill.lines, ...linesToAdd] }
          : waybill,
      ),
    );
    setMergeOpen(false);
    onNotify('success', `已合并至运单 ${target?.waybillNo || '（未命名）'}`);
  };

  const confirmDeleteWaybill = () => {
    if (!deleteWaybillId) return;
    setWaybillDrafts((prev) => prev.filter((waybill) => waybill.id !== deleteWaybillId));
    setDeleteWaybillId(null);
    onNotify('success', '已删除运单');
  };

  const handleSync = () => {
    if (syncing || !onSync) return;
    setSyncing(true);
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      setSyncing(false);
      onSync();
      onNotify('success', '同步成功');
    }, 600);
  };

  const mergeTargetWaybill = mergeWaybillId
    ? waybillDrafts.find((waybill) => waybill.id === mergeWaybillId) || null
    : null;
  const newWaybillRemaining = newWaybill ? buildRemainingQtyMap() : {};

  const buildCostTemplateData = (): ManualCostTemplateData => ({
    orderNo: record.orderNo,
    supplier: form.supplier || '',
    channel: record.channel || '',
    purchaseTime: form.purchaseTime || '',
    trackingNo: form.trackingNo || '',
    goods: form.goods.flatMap((draft) => {
      const item = goodsMetaByKey.get(draft.key);
      if (!item) return [];
      return [
        {
          title: item.title,
          platformOrderNo: item.platformOrderNo,
          productCode: item.productCode,
          skuCode: item.skuCode,
          productSpec: item.productSpec,
          planQty: item.planQty,
          actualQty: draft.actualQty,
          unitPrice: draft.unitPrice,
          goodsCost: draft.goodsCost,
        },
      ];
    }),
  });

  const downloadCostWorkbook = () => {
    downloadManualCostTemplate(buildCostTemplateData());
  };

  const handleDownload = () => {
    setExportOpen(true);
  };

  const applyImportResult = (result: CostImportPayload) => {
    setForm((prev) => {
      const goods = prev.goods.map((item) => {
        const row = result.rows.find((candidate) => candidate.key === item.key);
        if (!row) return item;
        const imported = {
          actualQty: row.actualQty.trim(),
          unitPrice: row.unitPrice.trim(),
          goodsCost: row.goodsCost.trim(),
        };
        const importedAllEmpty = !imported.actualQty && !imported.unitPrice && !imported.goodsCost;
        const nextItem: GoodsDraft =
          result.existingAction === 'skip' && !importedAllEmpty
            ? {
                ...item,
                actualQty: item.actualQty.trim() ? item.actualQty : imported.actualQty,
                unitPrice: item.unitPrice.trim() ? item.unitPrice : imported.unitPrice,
                goodsCost: item.goodsCost.trim() ? item.goodsCost : imported.goodsCost,
              }
            : { ...item, ...imported };
        const qty = parseQtyNumber(nextItem.actualQty);
        const priceText = normalizeAmountText(nextItem.unitPrice);
        const priceValid = Boolean(priceText) && !validateUnitPrice(priceText);
        const costText = normalizeAmountText(nextItem.goodsCost);
        const costValid = Boolean(costText) && !validateGoodsCost(costText);
        if (qty !== null && priceValid) {
          nextItem.goodsCost = computeGoodsCostText(nextItem.actualQty, nextItem.unitPrice);
        } else if (qty !== null && costValid) {
          nextItem.unitPrice = computeUnitPriceText(nextItem.goodsCost, nextItem.actualQty);
        }
        return nextItem;
      });
      return {
        ...prev,
        purchaseTime: result.order.purchaseTime,
        trackingNo: result.order.trackingNo,
        goods,
      };
    });
    setErrors({});
    onNotify('success', '导入成功');
  };

  const handleSave = () => {
    const nextErrors: Record<string, string> = {};
    const timeError = validateDateTimeText(form.purchaseTime, false);
    if (timeError) nextErrors.purchaseTime = timeError;
    form.goods.forEach((draft) => {
      const qtyError = validateActualQty(draft.actualQty);
      if (qtyError) {
        nextErrors[`goods:${draft.key}:qty`] = qtyError;
      } else if (normalizeAmountText(draft.goodsCost) && parseQtyNumber(draft.actualQty) === null) {
        nextErrors[`goods:${draft.key}:qty`] = '请先填写实际采购数量';
      }
      const priceError = validateUnitPrice(draft.unitPrice);
      if (priceError) nextErrors[`goods:${draft.key}:price`] = priceError;
      const costError = validateGoodsCost(draft.goodsCost);
      if (costError) nextErrors[`goods:${draft.key}:cost`] = costError;
    });

    const qtyByGoods = new Map<string, number>();
    waybillDrafts.forEach((waybill) => {
      (waybill.lines || []).forEach((line) => {
        if (line.recordId !== record.id) return;
        qtyByGoods.set(line.goodsKey, (qtyByGoods.get(line.goodsKey) || 0) + (Number(line.qty) || 0));
      });
    });
    for (const item of previewRecord.goods) {
      const used = qtyByGoods.get(item.key) || 0;
      const effective = goodsEffectiveQty(item);
      if (used > effective) {
        nextErrors['waybill:global'] = `${item.title || item.productCode || '商品'}已分配运单数量 ${used} 超过实际采购数量 ${effective}`;
        break;
      }
    }

    myWaybills.forEach((waybill) => {
      const shared = isSharedWaybill(waybill);
      const messages: string[] = [];
      if (!waybill.waybillNo.trim()) messages.push('请输入运单号');
      const feeError = validateShippingFee(String(waybill.purchaseFee ?? ''));
      if (feeError) messages.push(feeError);
      if (!waybill.shippedAt.trim()) {
        messages.push('请选择发货时间');
      } else if (validateDateTimeText(waybill.shippedAt, false)) {
        messages.push('发货时间格式不正确');
      }
      waybill.refunds.forEach((refund, index) => {
        const amountText = String(refund.amount ?? '').trim();
        const amount = Number(amountText);
        if (!amountText || !Number.isFinite(amount) || amount < 0) {
          messages.push(`第 ${index + 1} 笔退运费金额须为不小于 0 的数字`);
        }
        if (!String(refund.happenedAt || '').trim()) {
          messages.push(`请填写第 ${index + 1} 笔退运费的发生时间`);
        }
      });
      if (!shared && waybill.rule === 'manual') {
        const allocation = allocations.get(waybill.id);
        if (allocation && Math.abs(allocation.diff) > 0.004) {
          messages.push(`手工指定分摊合计与运费池净额相差 ¥ ${Math.abs(allocation.diff).toFixed(2)}`);
        }
      }
      if (messages.length) nextErrors[`wb:${waybill.id}`] = messages[0];
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      onNotify('warning', '保存失败，请检查标红的运单或商品信息');
      return;
    }
    setErrors({});

    const updatedGoods: PurchaseGoodsItem[] = form.goods.flatMap((draft) => {
      const item = goodsMetaByKey.get(draft.key);
      if (!item) return [];
      const adjustments: PurchaseAdjustment[] = (draft.adjustments || [])
        .map((row) => ({
          name: row.name.trim(),
          mode: (row.mode === 'minus' ? 'minus' : 'add') as PurchaseAdjustment['mode'],
          value: Number(row.value) || 0,
        }))
        .filter((row) => row.name || row.value);
      const qtyText = draft.actualQty.trim();
      const costText = normalizeAmountText(draft.goodsCost);
      let priceText = draft.unitPrice.trim();
      if (costText && !priceText) priceText = computeUnitPriceText(costText, qtyText);
      return [
        {
          ...item,
          actualQty: qtyText ? String(Number(qtyText)) : '',
          unitPrice: priceText ? Number(priceText).toFixed(2) : '',
          goodsCost: costText ? Number(costText).toFixed(2) : '',
          trackingNo: form.trackingNo.trim(),
          adjustments,
        },
      ];
    });
    const savedAt = formatNowText();
    const logDetailParts = [
      `商品成本合计 ¥ ${goodsCostTotal.toFixed(2)}`,
      `分摊采购运费 ¥ ${freightShareTotal.toFixed(2)}`,
      `采购总额 ¥ ${totalAmount.toFixed(2)}`,
    ];
    if (unassignedQty > 0) logDetailParts.push(`还有 ${unassignedQty} 件未分配运单`);
    if (isAfterCutoff(savedAt, reconcileConfig)) logDetailParts.push('已过对账日，调整记入下期冲抵');
    const updated: PurchaseRecord = {
      ...record,
      suppliers: form.supplier.trim() ? [form.supplier.trim()] : [],
      channel: record.channel,
      purchaseTime: form.purchaseTime.trim(),
      trackingNo: form.trackingNo.trim(),
      remark: form.remark,
      planQty: updatedGoods.reduce((sum, item) => sum + (Number(item.planQty) || 0), 0),
      actualQty: updatedGoods.reduce((sum, item) => sum + (Number(item.actualQty) || 0), 0),
      goods: updatedGoods,
      costLogs: [
        ...(record.costLogs || []),
        {
          id: `cl-${Date.now()}`,
          time: savedAt,
          action: '维护成本',
          detail: logDetailParts.join('；'),
        },
      ],
    };
    onSubmit(updated, cloneWaybills(waybillDrafts));
  };

  return (
    <>
      <Modal
        title="维护成本"
        width={1320}
        top="5vh"
        className="pm-cost-modal"
        onClose={onClose}
        footer={
          <div className="pm-cost-footer">
            <div className="pm-cost-footer__group">
              <Btn onClick={handleDownload}>下载表格</Btn>
              <Btn onClick={() => setImportOpen(true)}>导入表格</Btn>
              <span className="pm-cost-footer__hint">下载表格可获取采购成本表格，填写后通过导入表格回填当前采购单</span>
            </div>
            <div className="pm-cost-footer__group">
              <Btn onClick={onClose}>取消</Btn>
              <Btn type="primary" onClick={handleSave}>保存</Btn>
            </div>
          </div>
        }
      >
        <div className="pm-cost-order-grid">
          <div className="pm-cost-field">
            <label>采购单号</label>
            <div className="pm-cost-field__control">
              <div className="pm-cost-readonly-pill">
                <span
                  className="pt-copy-pill"
                  role="button"
                  tabIndex={0}
                  title="点击复制"
                  onClick={() => onCopy(record.orderNo)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onCopy(record.orderNo);
                    }
                  }}
                >
                  <span className="pt-copy-pill__text">{record.orderNo}</span>
                  <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>
          <div className="pm-cost-field">
            <label>采购渠道</label>
            <div className="pm-cost-field__control">
              <input
                className="pt-input pm-cost-readonly-input"
                value={record.channel || '-'}
                readOnly
                aria-label="采购渠道"
              />
            </div>
          </div>
          <div className="pm-cost-field">
            <label>供应商</label>
            <div className="pm-cost-field__control">
              <input
                className="pt-input pm-cost-readonly-input"
                value={form.supplier || '-'}
                readOnly
                aria-label="供应商"
              />
            </div>
          </div>
          <div className="pm-cost-field">
            <label>采购时间</label>
            <div className="pm-cost-field__control">
              <VirtualDateTimePicker
                value={form.purchaseTime}
                onChange={(value) => updateField('purchaseTime', value)}
                ariaLabel="采购时间"
                error={Boolean(errors.purchaseTime)}
              />
              {errors.purchaseTime ? <div className="pm-field-error">{errors.purchaseTime}</div> : null}
            </div>
          </div>
          {isSystem ? (
            <div className="pm-cost-field pm-cost-sync-field">
              <label>采购成本</label>
              <div className="pm-cost-field__control pm-cost-sync-control">
                <Btn type="orange-outline" loading={syncing} disabled={syncing} onClick={handleSync}>
                  同步
                </Btn>
                <span className="pm-cost-sync-hint">
                  {record.costSyncedAt ? `最近同步：${record.costSyncedAt}` : '同步最新采购成本'}
                </span>
              </div>
            </div>
          ) : null}
          <div className="pm-cost-field pm-cost-field--wide">
            <label>备注</label>
            <div className="pm-cost-field__control">
              <textarea
                className="pm-cost-textarea"
                value={form.remark}
                placeholder="请输入备注"
                aria-label="备注"
                onChange={(event) => updateField('remark', event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="pm-cost-table-wrap">
          <table className="pm-cost-table">
            <colgroup>
              <col style={{ width: 160 }} />
              <col style={{ width: 130 }} />
              <col style={{ width: 104 }} />
              <col style={{ width: 72 }} />
              <col style={{ width: 104 }} />
              <col style={{ width: 52 }} />
              <col style={{ width: 100 }} />
              <col style={{ width: 118 }} />
              <col style={{ width: 118 }} />
              <col style={{ width: 118 }} />
              <col style={{ width: 56 }} />
            </colgroup>
            <thead>
              <tr>
                <th>商品</th>
                <th>平台订单号</th>
                <th>线上产品编码</th>
                <th>SKU规格型号</th>
                <th>采购产品规格</th>
                <th className="is-right">计划数量</th>
                <th>实际采购数量</th>
                <th>采购单价（RMB）</th>
                <th className="is-right">商品成本（RMB）</th>
                <th className="is-right">修正金额（RMB）</th>
                <th className="pm-cost-op-cell">操作</th>
              </tr>
            </thead>
            <tbody>
              {form.goods.map((draft, index) => {
                const item = goodsMetaByKey.get(draft.key);
                if (!item) return null;
                const rowAdjustNet = goodsAdjustmentNets[index] || 0;
                const qtyError = errors[`goods:${item.key}:qty`];
                const priceError = errors[`goods:${item.key}:price`];
                const costError = errors[`goods:${item.key}:cost`];
                return (
                  <tr key={item.key}>
                    <td>
                      <div className="pm-cost-goods">
                        {item.image ? (
                          <img
                            className="pm-cost-goods__thumb"
                            src={item.image}
                            alt={item.title}
                            onClick={() => onPreview(item.image)}
                          />
                        ) : (
                          <span className="pm-cost-goods__thumb pm-cost-goods__thumb--empty" aria-hidden="true">
                            -
                          </span>
                        )}
                        <span className="pm-cost-goods__title" title={item.title}>
                          {item.title || '-'}
                        </span>
                      </div>
                    </td>
                    <td>
                      {item.platformOrderNo ? (
                        <span
                          className="pt-copy-pill pm-cost-copy-pill"
                          role="button"
                          tabIndex={0}
                          title="点击复制"
                          onClick={() => onCopy(item.platformOrderNo)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onCopy(item.platformOrderNo);
                            }
                          }}
                        >
                          <span className="pt-copy-pill__text">{item.platformOrderNo}</span>
                          <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" />
                        </span>
                      ) : (
                        <div className="pm-cost-static">-</div>
                      )}
                    </td>
                    <td>
                      {item.productCode ? (
                        <span
                          className="pt-copy-pill pm-cost-copy-pill"
                          role="button"
                          tabIndex={0}
                          title="点击复制"
                          onClick={() => onCopy(item.productCode)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              onCopy(item.productCode);
                            }
                          }}
                        >
                          <span className="pt-copy-pill__text">{item.productCode}</span>
                          <Copy size={11} className="pt-copy-pill__icon" aria-hidden="true" />
                        </span>
                      ) : (
                        <div className="pm-cost-static">-</div>
                      )}
                    </td>
                    <td>
                      <div className="pm-cost-static">{item.skuCode || '-'}</div>
                    </td>
                    <td>
                      <div className="pm-cost-static">{item.productSpec || '-'}</div>
                    </td>
                    <td className="is-right">
                      <div className="pm-cost-static">{item.planQty || '-'}</div>
                    </td>
                    <td>
                      <NumberInput
                        compact
                        min={0}
                        value={draft ? draft.actualQty : ''}
                        ariaLabel={`${item.productCode || '商品'}实际采购数量`}
                        error={Boolean(qtyError)}
                        onChange={(value) => updateGoods(index, 'actualQty', value)}
                      />
                      {qtyError ? <div className="pm-field-error">{qtyError}</div> : null}
                    </td>
                    <td>
                      <NumberInput
                        compact
                        mode="amount"
                        min={0}
                        value={draft ? draft.unitPrice : ''}
                        ariaLabel={`${item.productCode || '商品'}采购单价`}
                        error={Boolean(priceError)}
                        onChange={(value) => updateGoods(index, 'unitPrice', value)}
                      />
                      {priceError ? <div className="pm-field-error">{priceError}</div> : null}
                    </td>
                    <td className="is-right">
                      <NumberInput
                        compact
                        mode="amount"
                        min={0}
                        value={draft ? draft.goodsCost : ''}
                        ariaLabel={`${item.productCode || '商品'}商品成本`}
                        error={Boolean(costError)}
                        onChange={(value) => updateGoods(index, 'goodsCost', value)}
                      />
                      {costError ? <div className="pm-field-error">{costError}</div> : null}
                    </td>
                    <td className="is-right">
                      <div className="pm-cost-adjust">
                        <span className={`pm-cost-adjust__value${rowAdjustNet === 0 ? ' is-zero' : ''}`}>
                          {adjustmentText(rowAdjustNet)}
                        </span>
                        <button
                          type="button"
                          className="pr-formula-edit"
                          aria-label="编辑修正金额"
                          title="编辑修正金额"
                          onClick={() => openRowAdjustEdit(index)}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>
                      </div>
                    </td>
                    <td className="pm-cost-op-cell">
                      <button
                        type="button"
                        className="import-error-delete"
                        onClick={() => requestDeleteGoods(item.key)}
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="pm-cost-waybill-section">
          <div className="pm-cost-waybill-head">
            <div className="pm-cost-waybill-head__left">
              <div className="pm-cost-waybill-title">运单与运费分摊</div>
              <div className="pm-cost-waybill-desc">运费池 = 采购运费 − 退运费，仅分摊采购侧运费（不含国际运费）</div>
            </div>
            <div className="pm-cost-waybill-head__actions">
              <Btn onClick={openMergeDialog}>合并同供应商运单</Btn>
              <Btn type="orange-outline" onClick={openNewWaybill}>新建运单</Btn>
            </div>
          </div>
          <div className="pm-cost-reconcile-hint">
            <span className="pm-cost-reconcile-hint__label">对账提示</span>
            <span>{reconcileInfo.hint}</span>
          </div>
          {errors['waybill:global'] ? (
            <div className="pm-field-error pm-cost-waybill-global-error">{errors['waybill:global']}</div>
          ) : null}

          {newWaybill ? (
            <div className="pm-waybill-card pm-waybill-card--new">
              <div className="pm-waybill-head">
                <div className="pm-waybill-head-main">
                  <span className="pm-waybill-no">新建运单</span>
                </div>
              </div>
              <div className="pm-waybill-fields">
                <div className="pm-waybill-field">
                  <label>运单号</label>
                  <input
                    className="pt-input"
                    placeholder="请输入运单号"
                    aria-label="运单号"
                    value={newWaybill.waybillNo}
                    onChange={(event) =>
                      setNewWaybill((prev) => (prev ? { ...prev, waybillNo: event.target.value } : prev))
                    }
                  />
                </div>
                <div className="pm-waybill-field">
                  <label>承运商</label>
                  <input
                    className="pt-input"
                    placeholder="请输入承运商"
                    aria-label="承运商"
                    value={newWaybill.carrier}
                    onChange={(event) =>
                      setNewWaybill((prev) => (prev ? { ...prev, carrier: event.target.value } : prev))
                    }
                  />
                </div>
                <div className="pm-waybill-field">
                  <label>发货时间</label>
                  <VirtualDateTimePicker
                    value={newWaybill.shippedAt}
                    onChange={(value) => setNewWaybill((prev) => (prev ? { ...prev, shippedAt: value } : prev))}
                    ariaLabel="发货时间"
                  />
                </div>
                <div className="pm-waybill-field">
                  <label>采购运费</label>
                  <NumberInput
                    mode="amount"
                    min={0}
                    unit="RMB"
                    placeholder="请输入"
                    ariaLabel="新运单采购运费"
                    value={newWaybill.purchaseFee}
                    onChange={(value) => setNewWaybill((prev) => (prev ? { ...prev, purchaseFee: value } : prev))}
                  />
                </div>
                <div className="pm-waybill-field">
                  <label>分摊规则</label>
                  <Select
                    value={newWaybill.rule}
                    options={WAYBILL_RULE_OPTIONS}
                    width="100%"
                    onChange={(value) =>
                      setNewWaybill((prev) =>
                        prev ? { ...prev, rule: value === 'manual' ? 'manual' : 'ratio' } : prev,
                      )
                    }
                  />
                </div>
              </div>
              <div className="pm-waybill-lines-title">分配商品行数量</div>
              <div className="pm-waybill-table-wrap">
                <table className="pm-waybill-table">
                  <thead>
                    <tr>
                      <th>商品</th>
                      <th className="is-right">未分配数量</th>
                      <th className="is-right">本次分配数量</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRecord.goods.map((item) => (
                      <tr key={item.key}>
                        <td>
                          <div className="pm-waybill-goods" title={item.title}>
                            {item.title || item.productCode || '-'}
                          </div>
                        </td>
                        <td className="is-right">{newWaybillRemaining[item.key] || '0'}</td>
                        <td className="is-right pm-waybill-qty-cell">
                          <NumberInput
                            compact
                            min={0}
                            value={newWaybill.qtyByGoods[item.key] ?? ''}
                            ariaLabel={`${item.productCode || '商品'}本次分配数量`}
                            onChange={(value) =>
                              setNewWaybill((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      qtyByGoods: { ...prev.qtyByGoods, [item.key]: value },
                                    }
                                  : prev,
                              )
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="pm-waybill-new-actions">
                <Btn onClick={() => setNewWaybill(null)}>取消</Btn>
                <Btn type="primary" onClick={saveNewWaybill}>保存运单</Btn>
              </div>
            </div>
          ) : null}

          {myWaybills.length === 0 && !newWaybill ? (
            <div className="pm-waybill-empty-block">暂未关联运单，可新建运单或合并同供应商已有运单。</div>
          ) : null}

          {myWaybills.map((waybill) => {
            const shared = isSharedWaybill(waybill);
            const allocation = allocations.get(waybill.id) || allocateWaybill(waybill, previewRecords, record.id);
            const recordCount = waybillTouchRecordIds(waybill).length;
            const waybillError = errors[`wb:${waybill.id}`];
            const pool = waybillPool(waybill);
            return (
              <div
                key={waybill.id}
                className={`pm-waybill-card${shared ? ' is-shared' : ''}`}
              >
                <div className="pm-waybill-head">
                  <div className="pm-waybill-head-main">
                    <span className="pm-waybill-no">运单 {waybill.waybillNo || '未填写运单号'}</span>
                    {shared ? (
                      <span className="pm-waybill-shared-tag">
                        共享运单 · {recordCount} 个采购单合并发货
                      </span>
                    ) : null}
                  </div>
                  {!shared ? (
                    <button
                      type="button"
                      className="vp-link-btn vp-link-btn--danger"
                      onClick={() => setDeleteWaybillId(waybill.id)}
                    >
                      删除运单
                    </button>
                  ) : null}
                </div>
                {shared ? (
                  <div className="pm-waybill-shared-hint">
                    该运单由多个采购单合并发货，运费、退运费与分摊规则只读；如需调整请在所属采购单中维护。
                  </div>
                ) : null}
                <div className="pm-waybill-fields">
                  <div className="pm-waybill-field">
                    <label>运单号</label>
                    {shared ? (
                      <input className="pt-input pm-cost-readonly-input" value={waybill.waybillNo || '-'} readOnly aria-label="运单号" />
                    ) : (
                      <input
                        className="pt-input"
                        placeholder="请输入运单号"
                        aria-label="运单号"
                        value={waybill.waybillNo}
                        onChange={(event) => updateWaybillField(waybill.id, { waybillNo: event.target.value })}
                      />
                    )}
                  </div>
                  <div className="pm-waybill-field">
                    <label>承运商</label>
                    {shared ? (
                      <input className="pt-input pm-cost-readonly-input" value={waybill.carrier || '-'} readOnly aria-label="承运商" />
                    ) : (
                      <input
                        className="pt-input"
                        placeholder="请输入承运商"
                        aria-label="承运商"
                        value={waybill.carrier}
                        onChange={(event) => updateWaybillField(waybill.id, { carrier: event.target.value })}
                      />
                    )}
                  </div>
                  <div className="pm-waybill-field">
                    <label>发货时间</label>
                    {shared ? (
                      <input className="pt-input pm-cost-readonly-input" value={waybill.shippedAt || '-'} readOnly aria-label="发货时间" />
                    ) : (
                      <VirtualDateTimePicker
                        value={waybill.shippedAt}
                        onChange={(value) => updateWaybillField(waybill.id, { shippedAt: value })}
                        ariaLabel="发货时间"
                      />
                    )}
                  </div>
                  <div className="pm-waybill-field">
                    <label>采购运费</label>
                    {shared ? (
                      <div className="pm-waybill-readonly-value">{moneyText(Number(waybill.purchaseFee) || 0)}</div>
                    ) : (
                      <NumberInput
                        mode="amount"
                        min={0}
                        unit="RMB"
                        placeholder="请输入"
                        ariaLabel={`运单 ${waybill.waybillNo || ''} 采购运费`}
                        value={String(waybill.purchaseFee ?? '')}
                        onChange={(value) => updateWaybillField(waybill.id, { purchaseFee: value })}
                      />
                    )}
                  </div>
                  <div className="pm-waybill-field">
                    <label>分摊规则</label>
                    {shared ? (
                      <div className="pm-waybill-readonly-value">
                        {waybill.rule === 'manual' ? '手工指定' : '按商品成本金额比例'}
                      </div>
                    ) : (
                      <Select
                        value={waybill.rule}
                        options={WAYBILL_RULE_OPTIONS}
                        width="100%"
                        onChange={(value) =>
                          handleWaybillRuleChange(waybill.id, value === 'manual' ? 'manual' : 'ratio')
                        }
                      />
                    )}
                  </div>
                </div>

                <div className="pm-waybill-refunds">
                  <div className="pm-waybill-refunds-head">
                    <span className="pm-waybill-refunds-title">退运费</span>
                    <span className="pm-waybill-pool">
                      运费池净额 <strong>{moneyText(pool)}</strong>
                    </span>
                    {!shared ? (
                      <button
                        type="button"
                        className="pm-waybill-add-refund"
                        onClick={() => addWaybillRefund(waybill.id)}
                      >
                        + 添加退运费
                      </button>
                    ) : null}
                  </div>
                  {waybill.refunds.length ? (
                    waybill.refunds.map((refund) => {
                      const after = isAfterCutoff(refund.happenedAt, reconcileConfig);
                      return (
                        <div className="pm-waybill-refund-row" key={refund.id}>
                          <div className="pm-waybill-refund-amount">
                            {shared ? (
                              <span>{moneyText(Number(refund.amount) || 0)}</span>
                            ) : (
                              <NumberInput
                                compact
                                mode="amount"
                                min={0}
                                value={String(refund.amount ?? '')}
                                ariaLabel="退运费金额"
                                onChange={(value) =>
                                  updateWaybillRefund(waybill.id, refund.id, { amount: value })
                                }
                              />
                            )}
                          </div>
                          <div className="pm-waybill-refund-date">
                            {shared ? (
                              <span>{refund.happenedAt || '-'}</span>
                            ) : (
                              <input
                                className="pt-input"
                                placeholder="发生时间，如 2026-12-27 14:10:00"
                                aria-label="退运费发生时间"
                                value={refund.happenedAt}
                                onChange={(event) =>
                                  updateWaybillRefund(waybill.id, refund.id, { happenedAt: event.target.value })
                                }
                              />
                            )}
                          </div>
                          <span className={`pm-waybill-refund-tag${after ? ' is-after' : ''}`}>
                            {refund.happenedAt
                              ? refundCutoffHint(refund.happenedAt, reconcileConfig)
                              : '请填写发生时间'}
                          </span>
                          {!shared ? (
                            <button
                              type="button"
                              className="import-error-delete"
                              onClick={() => removeWaybillRefund(waybill.id, refund.id)}
                            >
                              删除
                            </button>
                          ) : null}
                        </div>
                      );
                    })
                  ) : (
                    <div className="pm-waybill-refunds-empty">暂无退运费记录</div>
                  )}
                </div>

                <div className="pm-waybill-table-wrap">
                  <table className="pm-waybill-table">
                    <thead>
                      <tr>
                        <th>采购单</th>
                        <th>商品</th>
                        <th className="is-right">数量</th>
                        <th className="is-right">商品成本（RMB）</th>
                        <th className="is-right">分摊采购运费（RMB）</th>
                        <th className="is-right">总成本（RMB）</th>
                      </tr>
                    </thead>
                    <tbody>
                      {waybill.lines.map((line) => {
                        const lineRecord = previewRecords.find((candidate) => candidate.id === line.recordId);
                        const lineGoods = lineRecord?.goods.find((goods) => goods.key === line.goodsKey);
                        const entry = allocation.entries.find(
                          (candidate) =>
                            candidate.recordId === line.recordId && candidate.goodsKey === line.goodsKey,
                        );
                        const shareKey = lineKey(line.recordId, line.goodsKey);
                        const manualRaw = waybill.manualShares ? waybill.manualShares[shareKey] : '';
                        const goodsCost = entry ? entry.goodsCost : 0;
                        const shareValue =
                          waybill.rule === 'manual'
                            ? Number(manualRaw) || 0
                            : entry
                              ? entry.share
                              : 0;
                        const rowEditable = !shared && line.recordId === record.id;
                        const isOther = line.recordId !== record.id;
                        return (
                          <tr key={`${waybill.id}-${line.recordId}-${line.goodsKey}`} className={isOther ? 'is-other' : ''}>
                            <td>
                              {lineRecord?.orderNo || '-'}
                              {isOther ? <span className="pm-waybill-other-tag">其他采购单</span> : null}
                            </td>
                            <td>
                              <div className="pm-waybill-goods" title={lineGoods?.title || ''}>
                                {lineGoods?.title || lineGoods?.productCode || '-'}
                              </div>
                            </td>
                            <td className="is-right pm-waybill-qty-cell">
                              {rowEditable ? (
                                <NumberInput
                                  compact
                                  min={0}
                                  value={String(Number(line.qty) || 0)}
                                  ariaLabel={`${lineGoods?.productCode || '商品'}数量`}
                                  onChange={(value) =>
                                    updateWaybillLineQty(waybill.id, line.recordId, line.goodsKey, value)
                                  }
                                />
                              ) : (
                                <span>{Number(line.qty) || 0}</span>
                              )}
                            </td>
                            <td className="is-right">{moneyText(goodsCost)}</td>
                            <td className="is-right pm-waybill-qty-cell">
                              {rowEditable && waybill.rule === 'manual' ? (
                                <NumberInput
                                  compact
                                  mode="amount"
                                  min={0}
                                  value={String(manualRaw ?? '')}
                                  ariaLabel={`${lineGoods?.productCode || '商品'}分摊采购运费`}
                                  onChange={(value) => updateManualShare(waybill.id, shareKey, value)}
                                />
                              ) : (
                                <span>{moneyText(shareValue)}</span>
                              )}
                            </td>
                            <td className="is-right">{moneyText(round2(goodsCost + shareValue))}</td>
                          </tr>
                        );
                      })}
                      {waybill.lines.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="pm-waybill-empty-cell">暂无分配商品行</td>
                        </tr>
                      ) : null}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colSpan={4} className="is-right">合计</td>
                        <td className="is-right">{moneyText(allocation.allocatedShare)}</td>
                        <td className="is-right">
                          {moneyText(
                            round2(
                              allocation.entries.reduce((sum, entry) => sum + entry.total, 0),
                            ),
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {!shared && waybill.rule === 'manual' && Math.abs(allocation.diff) > 0.004 ? (
                  <div className="pm-field-error pm-waybill-error">
                    手工指定分摊合计 {moneyText(allocation.allocatedShare)} 与运费池净额 {moneyText(allocation.pool)} 相差 ¥ {Math.abs(allocation.diff).toFixed(2)}，保存前请调整一致
                  </div>
                ) : null}
                {waybillError ? <div className="pm-field-error pm-waybill-error">{waybillError}</div> : null}
              </div>
            );
          })}

          <div className={`pm-waybill-unassigned-tip${unassignedQty === 0 ? ' is-ok' : ''}`}>
            {unassignedQty > 0
              ? `还有 ${unassignedQty} 件未分配运单，可稍后补充运单；保存后分摊仅按已分配数量计算。`
              : myWaybills.length
                ? '全部商品行数量已分配运单。'
                : '暂未分配运单，保存后采购运费按 ¥ 0.00 计。'}
          </div>
        </div>

        <div className="pm-cost-summary">
          <span className="pm-cost-summary__item">
            商品成本合计 <strong>{moneyText(goodsCostTotal)}</strong>
          </span>
          <span className="pm-cost-summary__eq">+</span>
          <span className="pm-cost-summary__item">
            分摊采购运费 <strong>{moneyText(freightShareTotal)}</strong>
          </span>
          <span className="pm-cost-summary__eq">{adjustmentOperator}</span>
          <span className="pm-cost-summary__item">
            修正金额 <strong>{moneyText(Math.abs(adjustmentTotal))}</strong>
          </span>
          <span className="pm-cost-summary__eq">=</span>
          <span className="pm-cost-summary__item pm-cost-summary__total">
            采购总额 <strong>{moneyText(totalAmount)}</strong>
          </span>
        </div>
      </Modal>

      {mergeOpen ? (
        <Modal
          title="合并已有运单"
          width={560}
          top="20vh"
          className="pm-waybill-merge-modal"
          onClose={() => setMergeOpen(false)}
          footer={
            <div>
              <Btn onClick={() => setMergeOpen(false)}>取消</Btn>
              <Btn type="primary" onClick={confirmMerge}>确定合并</Btn>
            </div>
          }
        >
          <div className="pm-waybill-merge-tip">
            仅展示同供应商（{supplierName || '-'}）的其他运单；合并后将把本采购单未分配的商品行数量加入所选运单，该运单变为共享运单，运费、退运费与分摊规则只读。
          </div>
          {mergeTargetWaybill ? (
            <div className="pm-waybill-merge-selected">
              已选择：运单 {mergeTargetWaybill.waybillNo || '-'}
            </div>
          ) : null}
          <div className="pm-waybill-merge-list">
            {mergeCandidates.map((waybill) => {
              const ownerRecord = previewRecords.find((candidate) => candidate.id === waybill.ownerRecordId);
              const active = mergeWaybillId === waybill.id;
              return (
                <div
                  key={waybill.id}
                  className={`pm-waybill-merge-item${active ? ' is-active' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setMergeWaybillId(waybill.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setMergeWaybillId(waybill.id);
                    }
                  }}
                >
                  <span className={`pm-config-radio${active ? ' is-active' : ''}`} aria-hidden="true" />
                  <div className="pm-waybill-merge-content">
                    <div className="pm-waybill-merge-title">运单 {waybill.waybillNo || '-'}</div>
                    <div className="pm-waybill-merge-desc">
                      承运商：{waybill.carrier || '-'} · 所属采购单：{ownerRecord?.orderNo || '-'} · 采购运费 {moneyText(Number(waybill.purchaseFee) || 0)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Modal>
      ) : null}

      {deleteWaybillId ? (
        <Modal
          title="删除运单"
          width={440}
          top="24vh"
          className="pt-row-delete-modal"
          onClose={() => setDeleteWaybillId(null)}
          footer={
            <div>
              <Btn onClick={() => setDeleteWaybillId(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmDeleteWaybill}>确定删除</Btn>
            </div>
          }
        >
          <div className="pt-row-delete-tip">
            {`确定删除运单「${waybillDrafts.find((waybill) => waybill.id === deleteWaybillId)?.waybillNo || '-'}」吗？删除后其运费、退运费与分摊结果将一并移除。`}
          </div>
        </Modal>
      ) : null}

      {deleteGoodsKey && deleteGoodsItem ? (
        <Modal
          title="删除商品"
          width={440}
          top="24vh"
          className="pt-row-delete-modal"
          onClose={() => setDeleteGoodsKey(null)}
          footer={
            <div>
              <Btn onClick={() => setDeleteGoodsKey(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmDeleteGoods}>确定删除</Btn>
            </div>
          }
        >
          <div className="pt-row-delete-tip">
            {`确定删除商品${deleteGoodsItem.title || deleteGoodsItem.productCode ? `（${deleteGoodsItem.title || deleteGoodsItem.productCode}）` : ''}吗？删除后该商品将不再参与本次采购单维护。`}
          </div>
        </Modal>
      ) : null}

      {importOpen ? (
        <ManualCostImportDialog
          orderNo={record.orderNo}
          goods={remainingGoods}
          onDownloadTemplate={downloadCostWorkbook}
          onClose={() => setImportOpen(false)}
          onImported={applyImportResult}
          notify={onNotify}
        />
      ) : null}

      {adjustEdit ? (
        <div
          className="pt-sub-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAdjustEdit(null);
          }}
        >
          <div
            className="pt-sub-modal pt-sub-modal--adjust"
            role="dialog"
            aria-modal="true"
            aria-label="编辑修正金额"
          >
            <div className="pt-sub-header">
              <span className="pt-sub-title">编辑修正金额</span>
              <button
                type="button"
                className="pt-sub-close"
                aria-label="Close"
                onClick={() => setAdjustEdit(null)}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="pt-sub-body">
              <div className="amount-adjust-list">
                {adjustEdit.rows.map((item, index) => (
                  <div className="amount-adjust-row" key={index}>
                    <input
                      className="pt-input amount-adjust-name"
                      placeholder="请输入修正项名称"
                      value={item.name}
                      onChange={(event) =>
                        updateAdjustRows((rows) =>
                          rows.map((row, i) => (i === index ? { ...row, name: event.target.value } : row)),
                        )
                      }
                    />
                    <div className="amount-adjust-mode">
                      <Select
                        value={item.mode}
                        options={ADJUST_MODE_OPTIONS}
                        width="100%"
                        onChange={(v) =>
                          updateAdjustRows((rows) =>
                            rows.map((row, i) =>
                              i === index ? { ...row, mode: v === 'minus' ? 'minus' : 'add' } : row,
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="amount-adjust-value">
                      <NumberInput
                        mode="amount"
                        min={0}
                        unit="RMB"
                        placeholder="金额"
                        ariaLabel="金额"
                        value={item.value}
                        onChange={(value) =>
                          updateAdjustRows((rows) =>
                            rows.map((row, i) => (i === index ? { ...row, value } : row)),
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="amount-adjust-remove"
                      aria-label="删除修正项"
                      onClick={() => updateAdjustRows((rows) => rows.filter((_, i) => i !== index))}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                        <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="amount-adjust-add"
                onClick={() => updateAdjustRows((rows) => [...rows, { name: '', mode: 'add', value: '' }])}
              >
                + 添加一项
              </button>
              <div className="amount-adjust-total">
                <span>修正金额合计</span>
                <span className="amount-adjust-total__value">{adjustEditTotalText}</span>
              </div>
            </div>
            <div className="pt-sub-footer">
              <Btn type="orange-outline" onClick={() => setAdjustEdit(null)}>取消</Btn>
              <Btn type="primary" onClick={commitAdjustEdit}>确定</Btn>
            </div>
          </div>
        </div>
      ) : null}

      <UnifiedExportDialog
        open={exportOpen}
        sourcePage="procurement-logistics"
        initialTemplate="手工采购单导入模板"
        annotationId="export-dialog-mapped"
        onClose={() => setExportOpen(false)}
        onNotify={(type, text) => onNotify(type, text)}
        onExported={() => {
          setExportOpen(false);
          downloadCostWorkbook();
          setExportCreatedOpen(true);
        }}
      />

      {exportCreatedOpen ? (
        <ExportCreatedDialog onClose={() => setExportCreatedOpen(false)} />
      ) : null}
    </>
  );
}
