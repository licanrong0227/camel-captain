import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { Btn, Modal } from './Dialogs';
import { Select, type SelectOption } from './Select';
import NumberInput from './NumberInput';
import UnifiedExportDialog from '../../common/UnifiedExportDialog';
import ExportCreatedDialog from '../../common/ExportCreatedDialog';
import { VirtualDateTimePicker } from './VirtualPurchaseEditDialog';
import { QuestionTip } from './ExclaimTip';
import { validateDateTimeText } from './virtualPurchaseTemplate';
import { ManualCostImportDialog, type CostImportPayload } from './ManualCostImportDialog';
import { downloadManualCostTemplate, type ManualCostTemplateData } from './manualCostTemplate';
import type { PurchaseAdjustment, PurchaseGoodsItem, PurchaseRecord } from '../data/purchaseManagement';
import {
  allocateGoodsRefunds,
  goodsRefundPeriodInfo,
  goodsRefundReturnQtyByGoods,
  parseGoodsRefundAmount,
  type GoodsRefundRecord,
} from '../data/goodsRefundManagement';
import {
  allocateWaybill,
  buildWaybillAllocations,
  goodsEffectiveQty,
  isSharedWaybill,
  lineKey,
  monthKeyOf,
  monthLabelOf,
  recordFreightSummary,
  recordUnassignedQty,
  refundPeriodInfo,
  waybillPool,
  waybillTouchRecordIds,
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

const REFUND_SCOPE_OPTIONS: SelectOption[] = [
  { label: '指定商品', value: 'goods' },
  { label: '整单退款', value: 'order' },
];

const EXPRESS_COMPANIES = ['顺丰', '中通快递', '圆通速递', '韵达快递', '申通快递', '极兔速递', '京东快递', '邮政EMS', '德邦快递'];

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

function lineQtyOfWaybill(waybill: Waybill, recordId: string, goodsKey: string): number {
  return (waybill.lines || [])
    .filter((line) => line.recordId === recordId && line.goodsKey === goodsKey)
    .reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
}

function upsertWaybillLine(waybill: Waybill, recordId: string, goodsKey: string, qty: number): Waybill {
  let replaced = false;
  const lines = (waybill.lines || []).map((line) => {
    if (line.recordId === recordId && line.goodsKey === goodsKey) {
      replaced = true;
      return { ...line, qty };
    }
    return { ...line };
  });
  if (!replaced) lines.push({ recordId, goodsKey, qty });
  return { ...waybill, lines };
}

function removeWaybillLine(waybill: Waybill, recordId: string, goodsKey: string): Waybill {
  const key = lineKey(recordId, goodsKey);
  const manualShares = waybill.manualShares ? { ...waybill.manualShares } : undefined;
  if (manualShares) delete manualShares[key];
  return {
    ...waybill,
    lines: (waybill.lines || []).filter((line) => !(line.recordId === recordId && line.goodsKey === goodsKey)),
    manualShares,
  };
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

function validateRefundAmount(value: string): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (!NUMBER_PATTERN.test(text)) return '退款金额格式不正确，请输入数字';
  if (Number(text) < 0) return '退款金额不能为负数';
  if (!TWO_DECIMALS_PATTERN.test(text)) return '退款金额最多保留 2 位小数';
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

function buildInitialRefunds(record: PurchaseRecord): GoodsRefundRecord[] {
  if (record.refunds && record.refunds.length) {
    return record.refunds.map((item) => ({ ...item }));
  }
  const happenedAt = record.purchaseTime || formatNowText();
  return record.goods.flatMap((item) => {
    const text = String(item.refundAmount ?? '').trim();
    if (!text || !(Number(text) > 0)) return [];
    return [
      {
        id: `grf-legacy-${item.key}`,
        scope: 'goods' as const,
        goodsKey: item.key,
        amount: text,
        happenedAt,
        returnGoods: false,
        source: 'manual',
      },
    ];
  });
}

interface WaybillSegment {
  waybillId: string;
  waybillNo: string;
  qty: number;
  shared: boolean;
}

const WAYBILL_ALLOC_TIP =
  `同一运单号的采购运费减去退运费，得到这张运单的净运费；系统按运单内各商品成本金额占比自动分摊到商品行，除不尽的尾差计入金额最大的一行。同一运单号跨采购单只计一次运费，各采购单分别展示自己商品的分摊结果。退运费按发生月份归期：同月退费直接冲减该运单的净运费，次月退费记入发生月份并回溯关联原采购单。`;

const GOODS_REFUND_TIP =
  `商品退款按退款单的商品明细归集：有具体商品的退款直接冲减该商品成本；整单退款没有商品明细时，按商品成本金额占比分摊到本采购单各商品，除不尽的尾差计入成本金额最大的一行。同月退款直接冲减原商品成本；跨月退款记入退款发生月份并回溯关联原采购单，原月商品成本不变。退货退款会同时扣减对应商品的实际采购数量。`;

function WaybillCell({
  segments,
  remaining,
  effectiveQty,
}: {
  segments: WaybillSegment[];
  remaining: number;
  effectiveQty: number;
}) {
  return (
    <div className="pm-cost-wb">
      {segments.length ? (
        <div className="pm-cost-wb__segments">
          {segments.map((segment) => (
            <span
              key={segment.waybillId}
              className="pm-cost-wb__chip"
              title={`运单 ${segment.waybillNo}${segment.shared ? '（共享运单）' : ''}，数量 ${segment.qty}`}
            >
              <span className="pm-cost-wb__chip-text">
                {segments.length > 1 ? `${segment.waybillNo} × ${segment.qty}` : segment.waybillNo}
              </span>
            </span>
          ))}
        </div>
      ) : null}
      {remaining > 0 ? (
        <span className="pm-cost-wb__pending">
          {segments.length ? `未填运单号 · ${remaining} 件` : '未填运单号'}
        </span>
      ) : null}
      {!segments.length && remaining <= 0 ? (
        <span className="pm-cost-wb__pending">{effectiveQty > 0 ? '未填运单号' : '-'}</span>
      ) : null}
    </div>
  );
}

interface WaybillCompositionItem {
  key: string;
  title: string;
  image?: string;
  effective: number;
  otherQty: number;
  currentQty: number;
}

function WaybillCompositionDialog({
  waybillNo,
  shared,
  items,
  onConfirm,
  onClose,
}: {
  waybillNo: string;
  shared: boolean;
  items: WaybillCompositionItem[];
  onConfirm: (qtyByGoods: Record<string, number>) => void;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<Record<string, { checked: boolean; qty: string }>>(() => {
    const init: Record<string, { checked: boolean; qty: string }> = {};
    items.forEach((item) => {
      const max = Math.max(0, item.effective - item.otherQty);
      init[item.key] = {
        checked: item.currentQty > 0,
        qty: item.currentQty > 0 ? String(item.currentQty) : String(max),
      };
    });
    return init;
  });
  const [error, setError] = useState('');

  const updateRow = (key: string, patch: Partial<{ checked: boolean; qty: string }>) => {
    setError('');
    setRows((prev) => ({ ...prev, [key]: { ...(prev[key] || { checked: false, qty: '' }), ...patch } }));
  };

  const submit = () => {
    const result: Record<string, number> = {};
    for (const item of items) {
      const row = rows[item.key];
      if (!row || !row.checked) continue;
      const text = row.qty.trim();
      const max = Math.max(0, item.effective - item.otherQty);
      const name = item.title.length > 16 ? `${item.title.slice(0, 16)}…` : item.title || '商品';
      if (!/^\d+$/.test(text) || Number(text) <= 0) {
        setError(`${name} 本运单数量须为大于 0 的整数`);
        return;
      }
      if (Number(text) > max) {
        setError(`${name} 本运单数量不能超过 ${max}`);
        return;
      }
      result[item.key] = Number(text);
    }
    if (!Object.keys(result).length) {
      setError('请至少选择 1 个商品并填写本运单数量');
      return;
    }
    onConfirm(result);
  };

  return (
    <Modal
      title="这张运单包含的商品"
      width={660}
      top="14vh"
      className="pm-wb-compose-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>
            确定
          </Btn>
        </div>
      }
    >
      <div className="pm-wb-compose">
        <div className="pm-wb-compose__head">
          <span className="pm-cost-wb__chip">
            <span className="pm-cost-wb__chip-text">{waybillNo}</span>
          </span>
          {shared ? (
            <span className="pm-wb-compose__note">
              共享运单：运费与分摊在所属采购单维护，此处仅调整本采购单包含的商品。
            </span>
          ) : null}
        </div>
        <div className="pm-wb-compose__list">
          {items.map((item) => {
            const row = rows[item.key] || { checked: false, qty: '' };
            const max = Math.max(0, item.effective - item.otherQty);
            const qtyNum = row.checked ? Number(row.qty) || 0 : 0;
            const remain = Math.max(0, item.effective - item.otherQty - qtyNum);
            const disabled = max <= 0 && item.currentQty <= 0;
            return (
              <div key={item.key} className={`pm-wb-compose__row${row.checked ? '' : ' is-off'}`}>
                <label className="pm-wb-compose__check">
                  <input
                    type="checkbox"
                    checked={row.checked}
                    disabled={disabled}
                    aria-label={`包含 ${item.title || '商品'}`}
                    onChange={(event) => updateRow(item.key, { checked: event.target.checked })}
                  />
                  {item.image ? (
                    <img className="pm-wb-compose__thumb" src={item.image} alt="" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="pm-wb-compose__thumb pm-wb-compose__thumb--empty" aria-hidden="true">
                      -
                    </span>
                  )}
                  <span className="pm-wb-compose__main">
                    <span className="pm-wb-compose__title" title={item.title}>
                      {item.title || '-'}
                    </span>
                    <span className="pm-wb-compose__meta">
                      {`实际采购 ${item.effective} 件 · 其他运单已填 ${item.otherQty} 件`}
                    </span>
                  </span>
                </label>
                <div className="pm-wb-compose__qty">
                  <span>本运单数量</span>
                  <NumberInput
                    compact
                    min={1}
                    max={max}
                    value={row.qty}
                    disabled={!row.checked}
                    ariaLabel={`${item.title || '商品'} 本运单数量`}
                    onChange={(value) => updateRow(item.key, { qty: value })}
                  />
                  <span className="pm-wb-compose__remain">{`剩余 ${remain} 件`}</span>
                </div>
              </div>
            );
          })}
        </div>
        {error ? <div className="pm-field-error">{error}</div> : null}
        <div className="pm-wb-compose__hint">
          未勾选或数量不足的部分会保留为「未填运单号」，可再录入其他运单。
        </div>
      </div>
    </Modal>
  );
}

function WaybillAllocationDialog({
  waybill,
  records,
  recordId,
  onConfirm,
  onClose,
}: {
  waybill: Waybill;
  records: PurchaseRecord[];
  recordId: string;
  onConfirm: (patch: { rule: WaybillRule; manualShares?: Record<string, string> }) => void;
  onClose: () => void;
}) {
  const pool = waybillPool(waybill);
  const ratioAlloc = useMemo(
    () => allocateWaybill({ ...waybill, rule: 'ratio' }, records, recordId),
    [waybill, records, recordId],
  );
  const [rule, setRule] = useState<WaybillRule>(waybill.rule === 'manual' ? 'manual' : 'ratio');
  const [shares, setShares] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    ratioAlloc.entries.forEach((entry) => {
      const key = lineKey(entry.recordId, entry.goodsKey);
      const raw = waybill.rule === 'manual' && waybill.manualShares ? waybill.manualShares[key] : undefined;
      init[key] = raw !== undefined && String(raw).trim() !== '' ? String(raw) : entry.share.toFixed(2);
    });
    return init;
  });
  const [error, setError] = useState('');

  const switchRule = (next: WaybillRule) => {
    if (next === rule) return;
    setError('');
    if (next === 'manual') {
      const prefill: Record<string, string> = {};
      ratioAlloc.entries.forEach((entry) => {
        prefill[lineKey(entry.recordId, entry.goodsKey)] = entry.share.toFixed(2);
      });
      setShares(prefill);
    }
    setRule(next);
  };

  const manualTotal = round2(
    ratioAlloc.entries.reduce((sum, entry) => {
      const text = String(shares[lineKey(entry.recordId, entry.goodsKey)] ?? '').trim();
      const value = text ? Number(text) : 0;
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0),
  );

  const submit = () => {
    if (rule === 'ratio') {
      onConfirm({ rule: 'ratio', manualShares: undefined });
      return;
    }
    const manualShares: Record<string, string> = {};
    for (const entry of ratioAlloc.entries) {
      const key = lineKey(entry.recordId, entry.goodsKey);
      const text = String(shares[key] ?? '').trim();
      if (text && !TWO_DECIMALS_PATTERN.test(text)) {
        setError('分摊金额须为不小于 0 的数字，最多保留 2 位小数');
        return;
      }
      manualShares[key] = text ? Number(text).toFixed(2) : '0.00';
    }
    const nextTotal = round2(Object.values(manualShares).reduce((sum, value) => sum + Number(value), 0));
    const diff = round2(pool - nextTotal);
    if (Math.abs(diff) > 0.004) {
      setError(
        `手动分摊合计 ${moneyText(nextTotal)} 与净运费 ${moneyText(pool)} 相差 ¥ ${Math.abs(diff).toFixed(2)}，请调整一致`,
      );
      return;
    }
    onConfirm({ rule: 'manual', manualShares });
  };

  return (
    <Modal
      title={`调整分摊 · ${waybill.waybillNo || '未填写运单号'}`}
      width={640}
      top="16vh"
      className="pm-wb-alloc-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>
            确定
          </Btn>
        </div>
      }
    >
      <div className="pm-wb-alloc">
        <div className="pm-wb-alloc__rules">
          <button
            type="button"
            className={`pm-wb-alloc__rule${rule === 'ratio' ? ' is-active' : ''}`}
            onClick={() => switchRule('ratio')}
          >
            按商品成本金额比例
          </button>
          <button
            type="button"
            className={`pm-wb-alloc__rule${rule === 'manual' ? ' is-active' : ''}`}
            onClick={() => switchRule('manual')}
          >
            手动调整
          </button>
          <span className="pm-wb-alloc__pool">
            净运费 <strong>{moneyText(pool)}</strong>
          </span>
        </div>
        <table className="pm-wb-alloc__table">
          <thead>
            <tr>
              <th>商品</th>
              <th className="is-right">数量</th>
              <th className="is-right">商品成本（RMB）</th>
              <th className="is-right">分摊采购运费（RMB）</th>
            </tr>
          </thead>
          <tbody>
            {ratioAlloc.entries.map((entry) => {
              const key = lineKey(entry.recordId, entry.goodsKey);
              const lineRecord = records.find((candidate) => candidate.id === entry.recordId);
              const lineGoods = lineRecord?.goods.find((goods) => goods.key === entry.goodsKey);
              return (
                <tr key={key}>
                  <td>
                    <div className="pm-wb-alloc__goods">
                      <span className="pm-wb-alloc__goods-title" title={lineGoods?.title || ''}>
                        {lineGoods?.title || lineGoods?.productCode || '-'}
                      </span>
                      <span className="pm-wb-alloc__goods-spec">
                        规格型号：{lineGoods?.skuCode || lineGoods?.productSpec || '-'}
                      </span>
                    </div>
                  </td>
                  <td className="is-right">{entry.qty}</td>
                  <td className="is-right">{moneyText(entry.goodsCost)}</td>
                  <td className="is-right">
                    {rule === 'manual' ? (
                      <input
                        className="pt-input pm-wb-alloc__input"
                        value={shares[key] ?? ''}
                        inputMode="decimal"
                        aria-label={`${lineGoods?.productCode || '商品'}分摊采购运费`}
                        onChange={(event) => {
                          setError('');
                          setShares((prev) => ({
                            ...prev,
                            [key]: event.target.value.replace(/[^\d.]/g, ''),
                          }));
                        }}
                      />
                    ) : (
                      <span>{moneyText(entry.share)}</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {ratioAlloc.entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="pm-wb-alloc__empty">
                  该运单暂无本采购单商品
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        {rule === 'ratio' ? (
          <div className="pm-wb-alloc__note">
            按运单内各商品成本金额占比自动分摊，除不尽的尾差计入金额最大的一行。
          </div>
        ) : (
          <div className="pm-wb-alloc__manual-foot">
            <span>
              手动分摊合计 <strong>{moneyText(manualTotal)}</strong> / 净运费 <strong>{moneyText(pool)}</strong>
            </span>
            <button type="button" className="vp-link-btn" onClick={() => switchRule('ratio')}>
              恢复按比例
            </button>
          </div>
        )}
        {error ? <div className="pm-field-error">{error}</div> : null}
      </div>
    </Modal>
  );
}


export default function ManualCostDialog({


  record,
  records,
  waybills,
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
  onClose: () => void;
  onSubmit: (next: PurchaseRecord, nextWaybills: Waybill[]) => void;
  onSync?: () => void;
  onNotify: (type: ToastType, text: string) => void;
  onCopy: (value: string) => void;
  onPreview: (src: string) => void;
}) {
  const [form, setForm] = useState<CostFormState>(() => buildInitialForm(record));
  const [refundDrafts, setRefundDrafts] = useState<GoodsRefundRecord[]>(() => buildInitialRefunds(record));
  const [waybillDrafts, setWaybillDrafts] = useState<Waybill[]>(() => cloneWaybills(waybills));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [importOpen, setImportOpen] = useState(false);
  const [adjustEdit, setAdjustEdit] = useState<{ rowIndex: number; rows: AdjustmentDraft[] } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCreatedOpen, setExportCreatedOpen] = useState(false);
  const [deleteGoodsKey, setDeleteGoodsKey] = useState<string | null>(null);
  const [compositionWaybillId, setCompositionWaybillId] = useState<string | null>(null);
  const [allocationWaybillId, setAllocationWaybillId] = useState<string | null>(null);
  const [newWaybillOpen, setNewWaybillOpen] = useState(false);
  const [newWaybillNo, setNewWaybillNo] = useState('');
  const [newWaybillError, setNewWaybillError] = useState('');
  const [deleteWaybillId, setDeleteWaybillId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const syncTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    },
    [],
  );

  const isOnline = !record.id.startsWith('created-') && record.method === 'online';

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
          if (priceText && !validateUnitPrice(priceText)) {
            const nextCost = computeGoodsCostText(item.actualQty, value);
            if (nextCost) next.goodsCost = nextCost;
          }
          return next;
        }
        const next = { ...item, goodsCost: value };
        const costText = normalizeAmountText(value);
        if (costText && !validateGoodsCost(costText)) {
          const nextPrice = computeUnitPriceText(costText, item.actualQty);
          if (nextPrice) next.unitPrice = nextPrice;
        }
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

  const commitRefundDrafts = (nextRefunds: GoodsRefundRecord[]) => {
    const oldReturns = goodsRefundReturnQtyByGoods(refundDrafts);
    const newReturns = goodsRefundReturnQtyByGoods(nextRefunds);
    setRefundDrafts(nextRefunds);
    const affectedKeys = new Set([...Object.keys(oldReturns), ...Object.keys(newReturns)]);
    if ([...affectedKeys].some((key) => (oldReturns[key] || 0) !== (newReturns[key] || 0))) {
      setForm((prev) => ({
        ...prev,
        goods: prev.goods.map((item) => {
          const oldQty = oldReturns[item.key] || 0;
          const newQty = newReturns[item.key] || 0;
          if (oldQty === newQty) return item;
          const qty = parseQtyNumber(item.actualQty);
          if (qty === null) return item;
          return { ...item, actualQty: String(Math.max(0, qty + oldQty - newQty)) };
        }),
      }));
    }
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        if (key.startsWith('refund:')) delete next[key];
      });
      return next;
    });
  };

  const addGoodsRefund = () => {
    const next: GoodsRefundRecord = {
      id: `grf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      scope: 'goods',
      goodsKey: form.goods[0]?.key || '',
      amount: '',
      happenedAt: formatNowText(),
      returnGoods: false,
      returnQty: '',
      source: 'manual',
    };
    commitRefundDrafts([...refundDrafts, next]);
  };

  const updateGoodsRefund = (id: string, patch: Partial<GoodsRefundRecord>) => {
    const current = refundDrafts.find((refund) => refund.id === id);
    if (!current) return;
    const normalizedPatch: Partial<GoodsRefundRecord> = { ...patch };
    if (normalizedPatch.scope === 'order') {
      normalizedPatch.goodsKey = undefined;
      normalizedPatch.returnGoods = false;
      normalizedPatch.returnQty = '';
    } else if (normalizedPatch.scope === 'goods' && !current.goodsKey && !normalizedPatch.goodsKey) {
      normalizedPatch.goodsKey = form.goods[0]?.key || '';
    }
    const nextRefunds = refundDrafts.map((refund) =>
      refund.id === id ? { ...refund, ...normalizedPatch } : refund,
    );
    const oldReturns = goodsRefundReturnQtyByGoods(refundDrafts);
    const newReturns = goodsRefundReturnQtyByGoods(nextRefunds);
    for (const key of Object.keys(newReturns)) {
      const oldQty = oldReturns[key] || 0;
      const newQty = newReturns[key] || 0;
      if (newQty <= oldQty) continue;
      const goodsDraft = form.goods.find((item) => item.key === key);
      const available = goodsDraft ? parseQtyNumber(goodsDraft.actualQty) ?? 0 : 0;
      if (newQty - oldQty > available) {
        setErrors((prev) => ({
          ...prev,
          [`refund:${id}:qty`]: `退货数量不能超过当前实际采购数量 ${available}`,
        }));
        return;
      }
    }
    commitRefundDrafts(nextRefunds);
  };

  const removeGoodsRefund = (id: string) => {
    commitRefundDrafts(refundDrafts.filter((refund) => refund.id !== id));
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
    const goodsBase: PurchaseGoodsItem[] = form.goods.flatMap((draft) => {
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
          refundAmount: '',
          trackingNo: form.trackingNo.trim(),
        },
      ];
    });
    const goodsAllocation = allocateGoodsRefunds(
      refundDrafts,
      goodsBase.map((item) => ({ key: item.key, goodsCost: Number(item.goodsCost) || 0 })),
      form.purchaseTime,
    );
    const goods = goodsBase.map((item) => {
      const sameMonth = goodsAllocation.byGoods[item.key]?.sameMonth || 0;
      return { ...item, refundAmount: sameMonth > 0 ? sameMonth.toFixed(2) : '' };
    });
    return {
      ...record,
      suppliers: form.supplier.trim() ? [form.supplier.trim()] : [],
      purchaseTime: form.purchaseTime.trim(),
      remark: form.remark,
      refunds: refundDrafts.map((refund) => ({ ...refund })),
      planQty: goods.reduce((sum, item) => sum + (Number(item.planQty) || 0), 0),
      actualQty: goods.reduce((sum, item) => sum + (Number(item.actualQty) || 0), 0),
      goods,
    };
  }, [form, record, goodsMetaByKey, refundDrafts]);

  const previewGoodsByKey = useMemo(
    () => new Map(previewRecord.goods.map((item) => [item.key, item] as const)),
    [previewRecord],
  );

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
  const goodsSegments = useMemo(() => {
    const result = new Map<string, WaybillSegment[]>();
    waybillDrafts.forEach((waybill) => {
      const shared = isSharedWaybill(waybill);
      const qtyByGoods = new Map<string, number>();
      (waybill.lines || [])
        .filter((line) => line.recordId === record.id && (Number(line.qty) || 0) > 0)
        .forEach((line) => {
          qtyByGoods.set(line.goodsKey, (qtyByGoods.get(line.goodsKey) || 0) + (Number(line.qty) || 0));
        });
      qtyByGoods.forEach((qty, goodsKey) => {
        const list = result.get(goodsKey) || [];
        list.push({
          waybillId: waybill.id,
          waybillNo: waybill.waybillNo.trim() || '未填写运单号',
          qty,
          shared,
        });
        result.set(goodsKey, list);
      });
    });
    return result;
  }, [waybillDrafts, record.id]);

  const remainingQtyOf = (goodsKey: string): number => {
    const item = previewRecord.goods.find((candidate) => candidate.key === goodsKey);
    if (!item) return 0;
    return Math.max(0, goodsEffectiveQty(item) - allocatedQtyOf(waybillDrafts, record.id, goodsKey));
  };

  const compositionWaybill = compositionWaybillId
    ? waybillDrafts.find((waybill) => waybill.id === compositionWaybillId) || null
    : null;

  const allocationWaybill = allocationWaybillId
    ? waybillDrafts.find((waybill) => waybill.id === allocationWaybillId) || null
    : null;

  const goodsFreightShares = useMemo(() => {
    const result = new Map<string, number>();
    myWaybills.forEach((waybill) => {
      const allocation = allocations.get(waybill.id);
      if (!allocation) return;
      allocation.entries.forEach((entry) => {
        if (entry.recordId !== record.id) return;
        result.set(entry.goodsKey, round2((result.get(entry.goodsKey) || 0) + entry.share));
      });
    });
    return result;
  }, [myWaybills, allocations, record.id]);

  const handleSubmitNewWaybill = () => {
    const waybillNo = newWaybillNo.trim();
    if (!waybillNo) {
      setNewWaybillError('请输入运单号');
      return;
    }
    const hasAnyEffective = previewRecord.goods.some((item) => goodsEffectiveQty(item) > 0);
    if (!hasAnyEffective) {
      setNewWaybillError('请先填写商品的实际采购数量');
      return;
    }
    const pendingLines = previewRecord.goods.flatMap((item) => {
      const rem = remainingQtyOf(item.key);
      return rem > 0 ? [{ recordId: record.id, goodsKey: item.key, qty: rem }] : [];
    });
    const existing = waybillDrafts.find(
      (waybill) => waybill.waybillNo.trim().toLowerCase() === waybillNo.toLowerCase(),
    );
    if (existing) {
      if (existing.supplier !== supplierName) {
        setNewWaybillError(`该运单号属于供应商「${existing.supplier || '-'}」，不能合并`);
        return;
      }
      if (waybillTouchRecordIds(existing).includes(record.id)) {
        setNewWaybillError('该运单号已在本采购单中');
        return;
      }
      if (!pendingLines.length) {
        setNewWaybillError('当前采购单商品已全部填写运单号');
        return;
      }
      setWaybillDrafts((prev) =>
        prev.map((waybill) =>
          waybill.id === existing.id
            ? { ...waybill, lines: [...(waybill.lines || []), ...pendingLines] }
            : waybill,
        ),
      );
      onNotify('success', `已合并至运单 ${existing.waybillNo.trim()}`);
    } else {
      if (!pendingLines.length) {
        setNewWaybillError('当前采购单商品已全部填写运单号');
        return;
      }
      setWaybillDrafts((prev) => [
        ...prev,
        {
          id: `wb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          waybillNo,
          carrier: '',
          supplier: supplierName,
          shippedAt: '',
          purchaseFee: '',
          refunds: [],
          lines: pendingLines,
          rule: 'ratio',
          ownerRecordId: record.id,
        },
      ]);
    }
    if (errors['waybill:global']) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next['waybill:global'];
        return next;
      });
    }
    setNewWaybillOpen(false);
    setNewWaybillNo('');
    setNewWaybillError('');
  };

  const applyWaybillComposition = (waybillId: string, qtyByGoods: Record<string, number>) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        let next = waybill;
        previewRecord.goods.forEach((item) => {
          const qty = Number(qtyByGoods[item.key]) || 0;
          const current = lineQtyOfWaybill(next, record.id, item.key);
          if (qty > 0) {
            next = upsertWaybillLine(next, record.id, item.key, qty);
          } else if (current > 0) {
            next = removeWaybillLine(next, record.id, item.key);
          }
        });
        return next;
      }),
    );
  };

  const applyWaybillAllocation = (
    waybillId: string,
    patch: { rule: WaybillRule; manualShares?: Record<string, string> },
  ) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) =>
        waybill.id === waybillId
          ? { ...waybill, rule: patch.rule, manualShares: patch.manualShares }
          : waybill,
      ),
    );
  };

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
    setRefundDrafts((prev) =>
      prev.filter((refund) => !(refund.scope === 'goods' && refund.goodsKey === targetKey)),
    );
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
  const refundSummary = useMemo(
    () =>
      allocateGoodsRefunds(
        refundDrafts,
        form.goods.map((draft) => ({ key: draft.key, goodsCost: goodsCostOf(draft) ?? 0 })),
        form.purchaseTime,
      ),
    [refundDrafts, form.goods, form.purchaseTime],
  );
  const returnedQtyByGoods = useMemo(() => goodsRefundReturnQtyByGoods(refundDrafts), [refundDrafts]);
  const refundAmountTotal = refundSummary.sameMonthTotal;
  const crossMonthRefundTotal = refundSummary.crossMonthTotal;
  const adjustmentTotal = useMemo(
    () => round2(goodsAdjustmentNets.reduce((sum, net) => sum + net, 0)),
    [goodsAdjustmentNets],
  );
  const freightShareTotal = freightSummary.share;
  const totalAmount = round2(goodsCostTotal - refundAmountTotal + freightShareTotal + adjustmentTotal);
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
      if (isOnline) {
        setWaybillDrafts((prev) => {
          let next = prev.map((waybill) => ({ ...waybill }));
          previewRecord.goods.forEach((item) => {
            const remaining = Math.max(0, goodsEffectiveQty(item) - allocatedQtyOf(next, record.id, item.key));
            if (remaining <= 0) return;
            const metaNo = (
              record.goods.find((candidate) => candidate.key === item.key)?.trackingNo ||
              record.trackingNo ||
              ''
            ).trim();
            if (!metaNo) return;
            const lower = metaNo.toLowerCase();
            const existing = next.find((waybill) => waybill.waybillNo.trim().toLowerCase() === lower);
            if (existing) {
              if (existing.supplier !== supplierName) return;
              next = next.map((waybill) => {
                if (waybill.id !== existing.id) return waybill;
                const current = lineQtyOfWaybill(waybill, record.id, item.key);
                return upsertWaybillLine(waybill, record.id, item.key, current + remaining);
              });
              return;
            }
            next = [
              ...next,
              {
                id: `wb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                waybillNo: metaNo,
                carrier: '',
                supplier: supplierName,
                shippedAt: '',
                purchaseFee: '',
                refunds: [],
                lines: [{ recordId: record.id, goodsKey: item.key, qty: remaining }],
                rule: 'ratio',
                ownerRecordId: record.id,
              },
            ];
          });
          return next;
        });
      }
      onSync();
      onNotify('success', '同步成功');
    }, 600);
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

    refundDrafts.forEach((refund) => {
      const prefix = `refund:${refund.id}:`;
      const amountText = String(refund.amount ?? '').trim();
      if (!amountText) {
        nextErrors[`${prefix}amount`] = '请填写退款金额';
      } else {
        const amountError = validateRefundAmount(amountText);
        if (amountError) nextErrors[`${prefix}amount`] = amountError;
      }
      const happenedAt = String(refund.happenedAt || '').trim();
      if (!happenedAt) {
        nextErrors[`${prefix}time`] = '请选择退款发生时间';
      } else if (validateDateTimeText(happenedAt, false)) {
        nextErrors[`${prefix}time`] = '退款发生时间格式不正确';
      }
      if (refund.scope === 'goods') {
        if (!refund.goodsKey || !form.goods.some((draft) => draft.key === refund.goodsKey)) {
          nextErrors[`${prefix}goods`] = '请选择退款商品';
        }
        if (refund.returnGoods) {
          const qtyText = String(refund.returnQty ?? '').trim();
          if (!/^\d+$/.test(qtyText) || Number(qtyText) <= 0) {
            nextErrors[`${prefix}qty`] = '退货数量须为大于 0 的整数';
          }
        }
      }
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
        nextErrors['waybill:global'] = `${item.title || item.productCode || '商品'}已填写运单号的数量 ${used} 超过实际采购数量 ${effective}`;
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
          messages.push(`手动分摊合计与净运费相差 ¥ ${Math.abs(allocation.diff).toFixed(2)}，请在「调整分摊」中调整一致`);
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

    const baseGoods: PurchaseGoodsItem[] = form.goods.flatMap((draft) => {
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
          refundAmount: '',
          trackingNo: form.trackingNo.trim(),
          adjustments,
        },
      ];
    });
    const normalizedRefunds: GoodsRefundRecord[] = refundDrafts.map((refund) => {
      const scope = refund.scope === 'order' ? 'order' : 'goods';
      const amount = parseGoodsRefundAmount(refund.amount);
      const happenedAt = String(refund.happenedAt || '').trim();
      const returnGoods = scope === 'goods' && Boolean(refund.returnGoods);
      return {
        id: refund.id,
        scope,
        goodsKey: scope === 'goods' ? refund.goodsKey : undefined,
        amount: amount.toFixed(2),
        happenedAt,
        returnGoods,
        returnQty: returnGoods ? Math.floor(Number(refund.returnQty) || 0) : undefined,
        source: refund.source || 'manual',
      };
    });
    const savedAllocation = allocateGoodsRefunds(
      normalizedRefunds,
      baseGoods.map((item) => ({ key: item.key, goodsCost: Number(item.goodsCost) || 0 })),
      form.purchaseTime.trim(),
    );
    const updatedGoods: PurchaseGoodsItem[] = baseGoods.map((item) => {
      const sameMonth = savedAllocation.byGoods[item.key]?.sameMonth || 0;
      return { ...item, refundAmount: sameMonth > 0 ? sameMonth.toFixed(2) : '' };
    });
    const savedAt = formatNowText();
    const logDetailParts = [
      `商品成本合计 ¥ ${goodsCostTotal.toFixed(2)}`,
      `退款金额 ¥ ${refundAmountTotal.toFixed(2)}`,
      `分摊采购运费 ¥ ${freightShareTotal.toFixed(2)}`,
      `采购总额 ¥ ${totalAmount.toFixed(2)}`,
    ];
    if (crossMonthRefundTotal > 0) {
      logDetailParts.push(`跨月商品退款 ¥ ${crossMonthRefundTotal.toFixed(2)} 记入发生月并回溯关联原采购单 ${record.orderNo}`);
    }
    if (unassignedQty > 0) logDetailParts.push(`还有 ${unassignedQty} 件未填写运单号`);
    const savedMonth = monthKeyOf(savedAt);
    const recordMonth = monthKeyOf(record.purchaseTime);
    if (savedMonth && recordMonth && savedMonth !== recordMonth) {
      logDetailParts.push(`跨月调整，记入 ${monthLabelOf(savedMonth)} 并回溯关联原采购单 ${record.orderNo}`);
    }
    const updated: PurchaseRecord = {
      ...record,
      suppliers: form.supplier.trim() ? [form.supplier.trim()] : [],
      channel: record.channel,
      purchaseTime: form.purchaseTime.trim(),
      trackingNo: form.trackingNo.trim(),
      remark: form.remark,
      refunds: normalizedRefunds,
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
        width={1520}
        top="5vh"
        className="pm-cost-modal"
        onClose={onClose}
        footer={
          <div className="pm-cost-footer">
            <div className="pm-cost-footer__group">
              <Btn onClick={handleDownload}>下载表格</Btn>
              <Btn onClick={() => setImportOpen(true)}>导入表格</Btn>
              {isOnline ? (
                <Btn loading={syncing} disabled={syncing} onClick={handleSync}>
                  同步
                </Btn>
              ) : null}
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
              <col style={{ width: 106 }} />
              <col style={{ width: 110 }} />
              <col style={{ width: 96 }} />
              <col style={{ width: 86 }} />
              <col style={{ width: 86 }} />
              <col style={{ width: 64 }} />
              <col style={{ width: 114 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 76 }} />
              <col style={{ width: 40 }} />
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
                <th>运单号</th>
                <th>采购单价<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">商品成本<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">退款金额<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">净商品成本<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">修正金额<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">分摊运费<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="pm-cost-op-cell">操作</th>
              </tr>
            </thead>
            <tbody>
              {form.goods.map((draft, index) => {
                const item = goodsMetaByKey.get(draft.key);
                if (!item) return null;
                const rowAdjustNet = goodsAdjustmentNets[index] || 0;
                const previewGoods = previewGoodsByKey.get(item.key);
                const freightShare = goodsFreightShares.get(item.key);
                const qtyError = errors[`goods:${item.key}:qty`];
                const priceError = errors[`goods:${item.key}:price`];
                const costError = errors[`goods:${item.key}:cost`];
                const refundInfo = refundSummary.byGoods[item.key] || { sameMonth: 0, crossMonth: 0, total: 0 };
                const returnedQty = returnedQtyByGoods[item.key] || 0;
                const netCost = round2((goodsCosts[index] ?? 0) - refundInfo.sameMonth);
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
                      <div className="pm-cost-static pm-cost-spec" title={item.skuCode || ''}>
                        {item.skuCode || '-'}
                      </div>
                    </td>
                    <td>
                      <div
                        className="pm-cost-static pm-cost-spec"
                        title={item.productSpec || ''}
                      >
                        {item.productSpec || '-'}
                      </div>
                    </td>
                    <td className="is-right">
                      <div className="pm-cost-static">{item.planQty || '-'}</div>
                    </td>
                    <td>
                      <NumberInput
                        compact
                        min={0}
                        readOnly={isOnline}
                        value={draft ? draft.actualQty : ''}
                        ariaLabel={`${item.productCode || '商品'}实际采购数量`}
                        error={Boolean(qtyError)}
                        onChange={(value) => updateGoods(index, 'actualQty', value)}
                      />
                      {qtyError ? <div className="pm-field-error">{qtyError}</div> : null}
                      {returnedQty > 0 ? <div className="pm-cost-return-hint">已退 {returnedQty} 件</div> : null}
                    </td>
                    <td>
                      <WaybillCell
                        segments={goodsSegments.get(item.key) || []}
                        remaining={remainingQtyOf(item.key)}
                        effectiveQty={previewGoods ? goodsEffectiveQty(previewGoods) : 0}
                      />
                    </td>
                    <td>
                      <NumberInput
                        compact
                        mode="amount"
                        min={0}
                        readOnly={isOnline}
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
                        readOnly={isOnline}
                        value={draft ? draft.goodsCost : ''}
                        ariaLabel={`${item.productCode || '商品'}商品成本`}
                        error={Boolean(costError)}
                        onChange={(value) => updateGoods(index, 'goodsCost', value)}
                      />
                      {costError ? <div className="pm-field-error">{costError}</div> : null}
                    </td>
                    <td className="is-right">
                      <div className={`pm-cost-refund-cell${refundInfo.sameMonth === 0 ? ' is-empty' : ''}`}>
                        <span>{refundInfo.sameMonth > 0 ? moneyText(refundInfo.sameMonth) : '-'}</span>
                        {refundInfo.crossMonth > 0 ? (
                          <span className="pm-cost-refund-cell__cross" title="跨月退款记入发生月份并回溯关联原采购单">
                            跨月 {moneyText(refundInfo.crossMonth)}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="is-right">
                      <div
                        className={`pm-cost-net-cost${
                          goodsCosts[index] === null || netCost === 0 ? ' is-zero' : ''
                        }`}
                      >
                        {goodsCosts[index] === null ? '-' : moneyText(netCost)}
                      </div>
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
                    <td className="is-right">
                      <div className={`pm-cost-freight-share${freightShare === undefined ? ' is-empty' : ''}`}>
                        {freightShare === undefined ? '-' : moneyText(freightShare)}
                      </div>
                    </td>
                    <td className="pm-cost-op-cell">
                      {isOnline ? (
                        <span className="pm-cost-static">-</span>
                      ) : (
                        <button
                          type="button"
                          className="import-error-delete"
                          onClick={() => requestDeleteGoods(item.key)}
                        >
                          删除
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="pm-cost-refund-section">
          <div className="pm-cost-waybill-head">
            <div className="pm-cost-waybill-head__left">
              <div className="pm-cost-waybill-title">
                商品退款
                <QuestionTip text={GOODS_REFUND_TIP} className="pm-cost-waybill-tip" />
              </div>
            </div>
            {!isOnline ? (
              <button type="button" className="pm-waybill-add-btn pm-cost-refund-add" onClick={addGoodsRefund}>
                + 添加退款
              </button>
            ) : null}
          </div>
          {refundDrafts.length === 0 ? (
            <div className="pm-waybill-empty-block">
              {isOnline
                ? '暂无商品退款记录。'
                : '暂未录入商品退款，点击「添加退款」填写退款金额与发生时间；整单退款将按商品成本金额比例分摊到商品。'}
            </div>
          ) : null}
          {refundDrafts.map((refund) => {
            const info = goodsRefundPeriodInfo(refund, form.purchaseTime, record.orderNo);
            const goodsError = errors[`refund:${refund.id}:goods`];
            const amountError = errors[`refund:${refund.id}:amount`];
            const timeError = errors[`refund:${refund.id}:time`];
            const returnQtyError = errors[`refund:${refund.id}:qty`];
            const goodsOptions: SelectOption[] = form.goods.flatMap((draft) => {
              const meta = goodsMetaByKey.get(draft.key);
              if (!meta) return [];
              return [
                {
                  label: `${meta.title || meta.productCode || '商品'}${meta.skuCode ? `（${meta.skuCode}）` : ''}`,
                  value: draft.key,
                },
              ];
            });
            return (
              <div className="pm-cost-refund-row" key={refund.id}>
                <div className="pm-cost-refund-fields">
                  <div className="pm-cost-refund-field pm-cost-refund-field--scope">
                    <label>退款范围</label>
                    <Select
                      value={refund.scope}
                      options={REFUND_SCOPE_OPTIONS}
                      width="100%"
                      disabled={isOnline}
                      onChange={(value) =>
                        updateGoodsRefund(refund.id, { scope: value === 'order' ? 'order' : 'goods' })
                      }
                    />
                  </div>
                  {refund.scope === 'goods' ? (
                    <div className="pm-cost-refund-field pm-cost-refund-field--goods">
                      <label>指定商品</label>
                      <Select
                        value={refund.goodsKey || ''}
                        options={goodsOptions}
                        placeholder="请选择商品"
                        filterable
                        width="100%"
                        disabled={isOnline}
                        onChange={(value) => updateGoodsRefund(refund.id, { goodsKey: String(value || '') })}
                      />
                      {goodsError ? <div className="pm-field-error">{goodsError}</div> : null}
                    </div>
                  ) : null}
                  <div className="pm-cost-refund-field pm-cost-refund-field--amount">
                    <label>退款金额</label>
                    <NumberInput
                      compact
                      mode="amount"
                      min={0}
                      unit="RMB"
                      readOnly={isOnline}
                      value={String(refund.amount ?? '')}
                      ariaLabel="退款金额"
                      error={Boolean(amountError)}
                      onChange={(value) => updateGoodsRefund(refund.id, { amount: value })}
                    />
                    {amountError ? <div className="pm-field-error">{amountError}</div> : null}
                  </div>
                  <div className="pm-cost-refund-field pm-cost-refund-field--date">
                    <label>发生时间</label>
                    <VirtualDateTimePicker
                      value={refund.happenedAt}
                      onChange={(value) => updateGoodsRefund(refund.id, { happenedAt: value })}
                      ariaLabel="退款发生时间"
                      placeholder="请选择发生时间"
                      error={Boolean(timeError)}
                      disabled={isOnline}
                    />
                    {timeError ? <div className="pm-field-error">{timeError}</div> : null}
                  </div>
                  {refund.scope === 'goods' ? (
                    <div className="pm-cost-refund-field pm-cost-refund-field--return">
                      <label>退货退款</label>
                      <div className="pm-cost-refund-check">
                        <label>
                          <input
                            type="checkbox"
                            checked={Boolean(refund.returnGoods)}
                            disabled={isOnline}
                            onChange={(event) =>
                              updateGoodsRefund(refund.id, { returnGoods: event.target.checked })
                            }
                          />
                          <span>同时退货</span>
                        </label>
                      </div>
                    </div>
                  ) : null}
                  {refund.scope === 'goods' && refund.returnGoods ? (
                    <div className="pm-cost-refund-field pm-cost-refund-field--return-qty">
                      <label>退货数量</label>
                      <NumberInput
                        compact
                        min={0}
                        readOnly={isOnline}
                        value={String(refund.returnQty ?? '')}
                        ariaLabel="退货数量"
                        error={Boolean(returnQtyError)}
                        onChange={(value) => updateGoodsRefund(refund.id, { returnQty: value })}
                      />
                      {returnQtyError ? <div className="pm-field-error">{returnQtyError}</div> : null}
                    </div>
                  ) : null}
                </div>
                <div className="pm-cost-refund-foot">
                  <span
                    className={`pm-waybill-refund-tag${info.crossMonth ? ' is-after' : ''}`}
                    title={info.hint}
                  >
                    {info.hint || '请填写发生时间'}
                  </span>
                  {!isOnline ? (
                    <button
                      type="button"
                      className="import-error-delete pm-cost-refund-delete"
                      onClick={() => removeGoodsRefund(refund.id)}
                    >
                      删除
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pm-cost-waybill-section">
          <div className="pm-cost-waybill-head">
            <div className="pm-cost-waybill-head__left">
              <div className="pm-cost-waybill-title">
                运单与运费
                <QuestionTip text={WAYBILL_ALLOC_TIP} className="pm-cost-waybill-tip" />
              </div>
            </div>
            {!isOnline && !newWaybillOpen ? (
              <button
                type="button"
                className="pm-waybill-add-btn pm-cost-refund-add"
                onClick={() => {
                  setNewWaybillOpen(true);
                  setNewWaybillNo('');
                  setNewWaybillError('');
                }}
              >
                + 录入运单
              </button>
            ) : null}
          </div>
          {errors['waybill:global'] ? (
            <div className="pm-field-error pm-cost-waybill-global-error">{errors['waybill:global']}</div>
          ) : null}

          {myWaybills.length === 0 ? (
            <div className="pm-waybill-empty-block">
              {isOnline ? '暂无运单记录。' : '暂未录入运单，点击右上角「录入运单」填写运单号与采购运费。'}
            </div>
          ) : null}

          {myWaybills.map((waybill) => {
            const shared = isSharedWaybill(waybill);
            const locked = shared || isOnline;
            const recordCount = waybillTouchRecordIds(waybill).length;
            const waybillError = errors[`wb:${waybill.id}`];
            const pool = waybillPool(waybill);
            const ownLines = (waybill.lines || []).filter(
              (line) => line.recordId === record.id && (Number(line.qty) || 0) > 0,
            );
            const ownQty = ownLines.reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
            const positiveGoods = previewRecord.goods.filter((item) => goodsEffectiveQty(item) > 0);
            const totalEffective = positiveGoods.reduce((sum, item) => sum + goodsEffectiveQty(item), 0);
            const coveredKeys = new Set(ownLines.map((line) => line.goodsKey));
            const coversAll =
              positiveGoods.length > 0 &&
              positiveGoods.every((item) => coveredKeys.has(item.key)) &&
              ownQty >= totalEffective;
            const goodsSummary = ownLines.length
              ? `${coversAll ? '全部商品' : `${coveredKeys.size} 种商品`} · ${ownQty} 件`
              : '未包含本采购单商品';
            const manualAdjusted = waybill.rule === 'manual';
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
                  {!locked ? (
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
                    该运单由多个采购单合并发货，运费、退运费与分摊规则只读；本采购单包含的商品可调整。
                  </div>
                ) : null}
                <div className="pm-waybill-fields">
                  <div className="pm-waybill-field">
                    <label>承运商</label>
                    {locked ? (
                      <input className="pt-input pm-cost-readonly-input" value={waybill.carrier || '-'} readOnly aria-label="承运商" />
                    ) : (
                      <Select
                        value={waybill.carrier}
                        options={(EXPRESS_COMPANIES.includes(waybill.carrier) || !waybill.carrier
                          ? EXPRESS_COMPANIES
                          : [...EXPRESS_COMPANIES, waybill.carrier]
                        ).map((name) => ({ label: name, value: name }))}
                        placeholder="请选择承运商"
                        filterable
                        width="100%"
                        onChange={(value) => updateWaybillField(waybill.id, { carrier: String(value || '') })}
                      />
                    )}
                  </div>
                  <div className="pm-waybill-field">
                    <label>发货时间</label>
                    {locked ? (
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
                    {locked ? (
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
                    <label>净运费</label>
                    <div className="pm-waybill-readonly-value pm-waybill-pool">
                      <strong>{moneyText(pool)}</strong>
                    </div>
                  </div>
                </div>

                <div className="pm-waybill-meta-row">
                  <div className="pm-waybill-meta-item">
                    <span className="pm-waybill-meta-label">包含商品</span>
                    <span className="pm-waybill-goods-summary">{goodsSummary}</span>
                    {!isOnline ? (
                      <button
                        type="button"
                        className="vp-link-btn"
                        onClick={() => setCompositionWaybillId(waybill.id)}
                      >
                        编辑包含商品
                      </button>
                    ) : null}
                  </div>
                  <div className="pm-waybill-meta-item">
                    <span className="pm-waybill-meta-label">分摊</span>
                    <span>{manualAdjusted ? '已手动调整' : '按商品成本金额比例'}</span>
                    {!locked ? (
                      <button
                        type="button"
                        className="vp-link-btn"
                        onClick={() => setAllocationWaybillId(waybill.id)}
                      >
                        调整分摊
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="pm-waybill-refunds">
                  <div className="pm-waybill-refunds-head">
                    <span className="pm-waybill-refunds-title">退运费</span>
                    {!locked ? (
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
                      const refundInfo = refundPeriodInfo(refund, waybill, previewRecords);
                      return (
                        <div className="pm-waybill-refund-row" key={refund.id}>
                          <div className="pm-waybill-refund-date">
                            {locked ? (
                              <span>{refund.happenedAt || '-'}</span>
                            ) : (
                              <VirtualDateTimePicker
                                value={refund.happenedAt}
                                onChange={(value) =>
                                  updateWaybillRefund(waybill.id, refund.id, { happenedAt: value })
                                }
                                ariaLabel="退运费发生时间"
                                placeholder="请选择发生时间"
                              />
                            )}
                          </div>
                          <div className="pm-waybill-refund-amount">
                            {locked ? (
                              <span>{moneyText(Number(refund.amount) || 0)} RMB</span>
                            ) : (
                              <NumberInput
                                compact
                                mode="amount"
                                min={0}
                                unit="RMB"
                                value={String(refund.amount ?? '')}
                                ariaLabel="退运费金额"
                                onChange={(value) =>
                                  updateWaybillRefund(waybill.id, refund.id, { amount: value })
                                }
                              />
                            )}
                          </div>
                          <span
                            className={`pm-waybill-refund-tag${refundInfo.crossMonth ? ' is-after' : ''}`}
                            title={refundInfo.hint}
                          >
                            {refundInfo.hint || '请填写发生时间'}
                          </span>
                          {!locked ? (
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
                {waybillError ? <div className="pm-field-error pm-waybill-error">{waybillError}</div> : null}
              </div>
            );
          })}

          {newWaybillOpen ? (
            <div className="pm-waybill-new">              <label>运单号</label>
              <input
                className="pt-input"
                value={newWaybillNo}
                placeholder="请输入运单号"
                aria-label="新运单号"
                autoFocus
                onChange={(event) => {
                  setNewWaybillNo(event.target.value);
                  setNewWaybillError('');
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleSubmitNewWaybill();
                  } else if (event.key === 'Escape') {
                    setNewWaybillOpen(false);
                    setNewWaybillNo('');
                    setNewWaybillError('');
                  }
                }}
              />
              <Btn type="primary" onClick={handleSubmitNewWaybill}>
                确定
              </Btn>
              <Btn
                onClick={() => {
                  setNewWaybillOpen(false);
                  setNewWaybillNo('');
                  setNewWaybillError('');
                }}
              >
                取消
              </Btn>
              {newWaybillError ? <div className="pm-field-error pm-waybill-new__error">{newWaybillError}</div> : null}
              <div className="pm-waybill-new__hint">
                确定后默认包含本采购单全部未填运单号的商品数量，可在运单行点「编辑包含商品」调整。
              </div>
            </div>
          ) : null}

          <div className={`pm-waybill-unassigned-tip${unassignedQty === 0 ? ' is-ok' : ''}`}>
            {unassignedQty > 0
              ? `还有 ${unassignedQty} 件未填运单号，可稍后补充；保存后分摊仅按已填运单号的数量计算。`
              : myWaybills.length
                ? '全部商品已填写运单号。'
                : '暂未录入运单，保存后采购运费按 ¥ 0.00 计。'}
          </div>
        </div>

        <div className="pm-cost-summary">
          <span className="pm-cost-summary__item">
            商品成本合计 <strong>{moneyText(goodsCostTotal)}</strong>
          </span>
          <span className="pm-cost-summary__eq">−</span>
          <span className="pm-cost-summary__item">
            退款金额 <strong>{moneyText(refundAmountTotal)}</strong>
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
        {crossMonthRefundTotal > 0 ? (
          <div className="pm-cost-summary-note">
            另有跨月商品退款 {moneyText(crossMonthRefundTotal)} 记入退款发生月份并回溯关联原采购单，不冲减原月商品成本。
          </div>
        ) : null}
      </Modal>

      {compositionWaybill ? (
        <WaybillCompositionDialog
          waybillNo={compositionWaybill.waybillNo || '未填写运单号'}
          shared={isSharedWaybill(compositionWaybill)}
          items={previewRecord.goods.map((item) => {
            const currentQty = lineQtyOfWaybill(compositionWaybill, record.id, item.key);
            const otherQty = Math.max(0, allocatedQtyOf(waybillDrafts, record.id, item.key) - currentQty);
            return {
              key: item.key,
              title: item.title || item.productCode || '商品',
              image: item.image,
              effective: goodsEffectiveQty(item),
              otherQty,
              currentQty,
            };
          })}
          onConfirm={(qtyByGoods) => {
            applyWaybillComposition(compositionWaybill.id, qtyByGoods);
            setCompositionWaybillId(null);
          }}
          onClose={() => setCompositionWaybillId(null)}
        />
      ) : null}

      {allocationWaybill ? (
        <WaybillAllocationDialog
          waybill={allocationWaybill}
          records={previewRecords}
          recordId={record.id}
          onConfirm={(patch) => {
            applyWaybillAllocation(allocationWaybill.id, patch);
            setAllocationWaybillId(null);
          }}
          onClose={() => setAllocationWaybillId(null)}
        />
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
