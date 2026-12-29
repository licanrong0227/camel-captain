import React, { useMemo, useState } from 'react';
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
  mode,
  onClose,
  onSubmit,
  onArchive,
  onNotify,
  onCopy,
  onPreview,
}: {
  record: PurchaseRecord;
  mode: 'complete' | 'maintain';
  onClose: () => void;
  onSubmit: (next: PurchaseRecord) => void;
  onArchive?: () => void;
  onNotify: (type: ToastType, text: string) => void;
  onCopy: (value: string) => void;
  onPreview: (src: string) => void;
}) {
  const [form, setForm] = useState<CostFormState>(() => buildInitialForm(record));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [importOpen, setImportOpen] = useState(false);
  const [adjustEdit, setAdjustEdit] = useState<{ rowIndex: number; rows: AdjustmentDraft[] } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCreatedOpen, setExportCreatedOpen] = useState(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [deleteGoodsKey, setDeleteGoodsKey] = useState<string | null>(null);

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
  const shippingFeeValue = useMemo(() => {
    if (validateShippingFee(form.shippingFee)) return 0;
    const text = form.shippingFee.trim();
    return text ? Number(text) : 0;
  }, [form.shippingFee]);
  const totalAmount = round2(goodsCostTotal + shippingFeeValue + adjustmentTotal);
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
    const shippingError = validateShippingFee(form.shippingFee);
    if (shippingError) nextErrors.shippingFee = shippingError;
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
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setConfirmSaveOpen(true);
  };

  const confirmSave = () => {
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
    const updated: PurchaseRecord = {
      ...record,
      suppliers: form.supplier.trim() ? [form.supplier.trim()] : [],
      channel: record.channel,
      purchaseTime: form.purchaseTime.trim(),
      shippingFee: form.shippingFee.trim() ? Number(form.shippingFee.trim()).toFixed(2) : '',
      trackingNo: form.trackingNo.trim(),
      remark: form.remark,
      lifecycle: record.lifecycle === 'purchasing' ? 'completed' : record.lifecycle,
      planQty: updatedGoods.reduce((sum, item) => sum + (Number(item.planQty) || 0), 0),
      actualQty: updatedGoods.reduce((sum, item) => sum + (Number(item.actualQty) || 0), 0),
      goods: updatedGoods,
    };
    setConfirmSaveOpen(false);
    onSubmit(updated);
  };

  const confirmArchiveFromSave = () => {
    setConfirmSaveOpen(false);
    if (onArchive) onArchive();
    else onClose();
  };

  return (
    <>
      <Modal
        title={mode === 'complete' ? '确认完成采购' : '维护成本'}
        width={1300}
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
          <div className="pm-cost-field">
            <label>采购运费</label>
            <div className="pm-cost-field__control">
              <NumberInput
                mode="amount"
                min={0}
                unit="RMB"
                placeholder="请输入"
                ariaLabel="采购运费"
                value={form.shippingFee}
                error={Boolean(errors.shippingFee)}
                onChange={(value) => updateField('shippingFee', value)}
              />
              {errors.shippingFee ? <div className="pm-field-error">{errors.shippingFee}</div> : null}
            </div>
          </div>
          <div className="pm-cost-field">
            <label>国内运单号</label>
            <div className="pm-cost-field__control">
              <input
                className="pt-input"
                value={form.trackingNo}
                placeholder="请输入"
                aria-label="国内运单号"
                onChange={(event) => updateField('trackingNo', event.target.value)}
              />
            </div>
          </div>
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

        <div className="pm-cost-summary">
          <span className="pm-cost-summary__item">
            商品成本合计 <strong>{moneyText(goodsCostTotal)}</strong>
          </span>
          <span className="pm-cost-summary__eq">+</span>
          <span className="pm-cost-summary__item">
            采购运费 <strong>{moneyText(shippingFeeValue)}</strong>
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

      {confirmSaveOpen ? (
        <Modal
          title="确认完成采购"
          width={460}
          top="22vh"
          className="pm-save-confirm-modal"
          onClose={() => setConfirmSaveOpen(false)}
          footer={
            <div className="pm-save-confirm-footer">
              <Btn type="orange-outline" onClick={confirmArchiveFromSave}>归档采购单</Btn>
              <div className="pm-save-confirm-footer__actions">
                <Btn onClick={() => setConfirmSaveOpen(false)}>取消</Btn>
                <Btn type="primary" onClick={confirmSave}>确认完成</Btn>
              </div>
            </div>
          }
        >
          <div className="pm-save-confirm-tip">
            确认完成采购后仍可对采购成本进行维护；如果不想继续维护此采购单，可以选择归档。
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
