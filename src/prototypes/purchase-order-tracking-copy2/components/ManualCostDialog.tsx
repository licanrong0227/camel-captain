import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  goodsRefundAllocatedKeys,
  goodsRefundPeriodInfo,
  goodsRefundReturnQtyByGoods,
  parseGoodsRefundAmount,
  type GoodsRefundRecord,
  type GoodsRefundScope,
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
  waybillDisplayLabel,
  waybillPool,
  waybillShareKey,
  waybillShipMethod,
  waybillTouchRecordIds,
  WAYBILL_SHIP_METHOD_LABELS,
  type Waybill,
  type WaybillRule,
  type WaybillShipMethod,
} from '../data/freightManagement';
import { buildOnlineSyncSnapshot } from '../data/onlineSync';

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

const SHIP_METHOD_OPTIONS: SelectOption[] = [
  { label: '快递', value: 'express' },
  { label: '货拉拉', value: 'lalamove' },
  { label: '自送', value: 'self' },
];

function contactRoleLabel(method: WaybillShipMethod): string {
  return method === 'lalamove' ? '司机' : '送货人';
}

function cloneWaybills(waybills: Waybill[]): Waybill[] {
  return waybills.map((waybill) => ({
    ...waybill,
    refunds: (waybill.refunds || []).map((refund) => ({ ...refund })),
    lines: (waybill.lines || []).map((line) => ({ ...line })),
    manualShares: waybill.manualShares ? { ...waybill.manualShares } : undefined,
  }));
}

function toDateTimeMs(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(String(value || '').trim());
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] || 0),
    Number(match[5] || 0),
    Number(match[6] || 0),
  );
  return Number.isNaN(date.getTime()) ? null : date.getTime();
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
  if (!/^\d+$/.test(text)) return '实际采购数量须为不小于 0 的整数';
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

function validateContactPhone(value: string): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (!/^1\d{10}$/.test(text)) return '请输入正确的手机号';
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

function validateReturnShippingFee(value: string): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (!NUMBER_PATTERN.test(text)) return '退货运费格式不正确，请输入数字';
  if (Number(text) < 0) return '退货运费不能为负数';
  if (!TWO_DECIMALS_PATTERN.test(text)) return '退货运费最多保留 2 位小数';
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
  if (qty === null || qty <= 0) return '';
  const priceText = normalizeAmountText(unitPriceText);
  if (!priceText || validateUnitPrice(priceText)) return '';
  return round2(qty * Number(priceText)).toFixed(2);
}

function computeUnitPriceText(goodsCostText: string, qtyText: string): string {
  const qty = parseQtyNumber(qtyText);
  if (qty === null || qty <= 0) return '';
  const costText = normalizeAmountText(goodsCostText);
  if (!costText || validateGoodsCost(costText)) return '';
  return String(round2(Number(costText) / qty));
}

function goodsCostOf(draft: GoodsDraft): number | null {
  const qty = parseQtyNumber(draft.actualQty);
  if (qty === null) return null;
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

function returnedQtyTotal(refund: GoodsRefundRecord): number {
  return Object.values(refund.returnQtyByGoods || {}).reduce((sum, qty) => sum + (Number(qty) || 0), 0);
}

function distributeReturnQtyByAvailable(
  total: number,
  pools: { key: string; available: number }[],
): Record<string, number> | undefined {
  const qty = Math.floor(Number(total) || 0);
  if (qty <= 0) return undefined;
  const usable = pools.filter((item) => item.available > 0);
  const sumAvailable = usable.reduce((sum, item) => sum + item.available, 0);
  if (!usable.length || qty > sumAvailable) return undefined;
  const shares = usable.map((item) => {
    const exact = (qty * item.available) / sumAvailable;
    const floor = Math.floor(exact);
    return { key: item.key, available: item.available, floor, frac: exact - floor };
  });
  const result: Record<string, number> = {};
  let allocated = 0;
  shares.forEach((item) => {
    if (item.floor > 0) result[item.key] = item.floor;
    allocated += item.floor;
  });
  let remainder = qty - allocated;
  const order = [...shares].sort((a, b) => b.frac - a.frac || b.available - a.available);
  let index = 0;
  while (remainder > 0 && order.length) {
    const target = order[index % order.length];
    const current = result[target.key] || 0;
    if (current < target.available) {
      result[target.key] = current + 1;
      remainder -= 1;
    }
    index += 1;
  }
  return Object.keys(result).length ? result : undefined;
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
        goodsCost: item.goodsCost || computeGoodsCostText(actualQty, unitPrice) || '0.00',
        adjustments: toAdjustmentDrafts(item.adjustments),
      };
    }),
  };
}

function normalizeRefundDraft(refund: GoodsRefundRecord, goodsKeys: string[]): GoodsRefundRecord {
  const amount = String(refund.amount ?? '').trim() ? String(refund.amount) : '0.00';
  const returnGoods = Boolean(refund.returnGoods);
  let scope: GoodsRefundScope = refund.scope === 'order' ? 'order' : 'goods';
  let goodsKey = refund.goodsKey || '';
  if (!refund.scope && (Array.isArray(refund.goodsKeys) || refund.goodsKey)) {
    const allocated = goodsRefundAllocatedKeys(refund, goodsKeys);
    if (allocated.length === goodsKeys.length && goodsKeys.length > 1) {
      scope = 'order';
      goodsKey = '';
    } else {
      scope = 'goods';
      goodsKey = allocated[0] || refund.goodsKey || goodsKeys[0] || '';
    }
  }
  if (scope === 'goods' && !goodsKeys.includes(goodsKey)) goodsKey = goodsKeys[0] || '';
  let returnQtyByGoods: Record<string, number> | undefined;
  if (returnGoods) {
    if (refund.returnQtyByGoods) {
      returnQtyByGoods = { ...refund.returnQtyByGoods };
    } else if (scope === 'goods' && goodsKey) {
      const qty = Math.floor(Number(refund.returnQty) || 0);
      if (qty > 0) returnQtyByGoods = { [goodsKey]: qty };
    }
  }
  return {
    id: refund.id,
    scope,
    goodsKey: scope === 'goods' ? goodsKey : undefined,
    amount,
    happenedAt: refund.happenedAt,
    returnGoods,
    returnQtyByGoods,
    returnShippingFee: refund.returnShippingFee,
    source: refund.source,
  };
}

function buildInitialRefunds(record: PurchaseRecord): GoodsRefundRecord[] {
  const goodsKeys = record.goods.map((item) => item.key);
  if (record.refunds && record.refunds.length) {
    return record.refunds.map((item) => normalizeRefundDraft(item, goodsKeys));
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
  `仅快递发货维护采购运费：同一运单号的采购运费减去退运费，得到这张运单的净运费；系统默认按运单内各商品采购数量占比自动分摊到商品行（也可切换为按商品成本金额比例或手动调整），除不尽的尾差计入分摊额最大的一行。同一运单号跨采购单只计一次运费，各采购单分别展示自己商品的分摊结果。货拉拉、自送仅记录发货信息，不维护采购运费。退运费按发生月份归期：同月退费直接冲减该运单的净运费，次月退费记入发生月份并回溯关联原采购单。`;

const GOODS_REFUND_TIP =
  `商品退款每笔先选择退款范围：「指定商品」时退款金额直接冲减所选商品的成本金额；「整单退款」时按本采购单各商品成本金额比例分摊，除不尽的尾差计入成本金额最大的一行。同月退款直接冲减原商品成本；跨月退款记入退款发生月份并回溯关联原采购单，原月商品成本不变。勾选退货退款时填写退货数量：指定商品退款按该商品退货数量扣减实际采购数量；整单退款按各商品可退数量比例分摊退货数量并扣减对应商品的实际采购数量；退货运费摊入所选分摊商品成本并计入采购成本（指定商品退款摊入该商品，整单退款按商品成本金额比例分摊）。`;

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
              title={`${segment.waybillNo}${segment.shared ? '（共享发货）' : ''}，数量 ${segment.qty}`}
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
          {segments.length ? `未维护 · ${remaining} 件` : '未维护'}
        </span>
      ) : null}
      {!segments.length && remaining <= 0 ? (
        <span className="pm-cost-wb__pending">{effectiveQty > 0 ? '未维护' : '-'}</span>
      ) : null}
    </div>
  );
}

interface WaybillCompositionItem {
  key: string;
  recordId: string;
  goodsKey: string;
  orderNo?: string;
  title: string;
  image?: string;
  effective: number;
  otherQty: number;
  currentQty: number;
}

function WaybillCompositionDialog({
  label,
  shipMethod,
  shared,
  items,
  onConfirm,
  onClose,
}: {
  label: string;
  shipMethod: WaybillShipMethod;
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
        setError(`${name} 本次发货数量须为大于 0 的整数`);
        return;
      }
      if (Number(text) > max) {
        setError(`${name} 本次发货数量不能超过 ${max}`);
        return;
      }
      result[item.key] = Number(text);
    }
    if (!Object.keys(result).length) {
      setError('请至少选择 1 个商品并填写本次发货数量');
      return;
    }
    onConfirm(result);
  };

  return (
    <Modal
      title="这次发货包含的商品"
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
            <span className="pm-cost-wb__chip-text">{label}</span>
          </span>
          {shared ? (
            <span className="pm-wb-compose__note">
              {shipMethod === 'express'
                ? '共享发货：运费与分摊在任一共享采购单修改后对所有共享采购单生效，可在此统一查看并调整各共享采购单包含的商品。'
                : '共享发货：司机/送货人信息在任一共享采购单修改后对所有共享采购单生效，可在此统一查看并调整各共享采购单包含的商品。'}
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
                      {item.orderNo ? `${item.orderNo} · ` : ''}
                      {`实际采购 ${item.effective} 件 · 其他发货已填 ${item.otherQty} 件`}
                    </span>
                  </span>
                </label>
                <div className="pm-wb-compose__qty">
                  <span>本次发货数量</span>
                  <NumberInput
                    compact
                    min={1}
                    max={max}
                    value={row.qty}
                    disabled={!row.checked}
                    ariaLabel={`${item.title || '商品'} 本次发货数量`}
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
          未勾选或数量不足的部分会保留为「未维护」，可再新增其他发货。
        </div>
      </div>
    </Modal>
  );
}

function ShareFromWaybillDialog({
  waybill,
  records,
  waybills,
  currentRecordId,
  supplier,
  onCancel,
  onConfirm,
}: {
  waybill: Waybill;
  records: PurchaseRecord[];
  waybills: Waybill[];
  currentRecordId: string;
  supplier: string;
  onCancel: () => void;
  onConfirm: (shares: { recordId: string; orderNo: string; qtyByGoods: Record<string, number> }[]) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [pickedRecordId, setPickedRecordId] = useState('');
  const [selection, setSelection] = useState<Record<string, Record<string, { checked: boolean; qty: string }>>>({});
  const [error, setError] = useState('');
  const method = waybillShipMethod(waybill);

  const remainingOf = (rec: PurchaseRecord, item: PurchaseGoodsItem) =>
    Math.max(0, goodsEffectiveQty(item) - allocatedQtyOf(waybills, rec.id, item.key));

  const eligibleRecords = records.filter((rec) => {
    if (rec.id === currentRecordId) return false;
    if (rec.lifecycle === 'void' || rec.lifecycle === 'archived') return false;
    if (supplier && !rec.suppliers.includes(supplier)) return false;
    return rec.goods.some((item) => remainingOf(rec, item) > 0);
  });

  const candidates = keyword.trim()
    ? eligibleRecords.filter((rec) => rec.orderNo.toLowerCase().includes(keyword.trim().toLowerCase()))
    : eligibleRecords;

  const pickedRecord = pickedRecordId ? records.find((rec) => rec.id === pickedRecordId) || null : null;

  const statsOf = (rec: PurchaseRecord) =>
    rec.goods.reduce(
      (acc, item) => {
        const row = selection[rec.id]?.[item.key];
        if (row && row.checked) {
          acc.count += 1;
          acc.qty += Number(row.qty) || 0;
        }
        return acc;
      },
      { count: 0, qty: 0 },
    );

  const totalSelected = eligibleRecords.reduce((sum, rec) => sum + statsOf(rec).count, 0);

  const rowOf = (rec: PurchaseRecord, item: PurchaseGoodsItem) => {
    const saved = selection[rec.id]?.[item.key];
    if (saved) return saved;
    const rem = remainingOf(rec, item);
    return { checked: false, qty: rem > 0 ? String(rem) : '' };
  };

  const pickRecord = (rec: PurchaseRecord) => {
    setPickedRecordId(rec.id);
    setError('');
  };

  const updateRow = (rec: PurchaseRecord, item: PurchaseGoodsItem, patch: Partial<{ checked: boolean; qty: string }>) => {
    setError('');
    setSelection((prev) => {
      const current = prev[rec.id]?.[item.key] || rowOf(rec, item);
      const next = { ...current, ...patch };
      if (patch.checked && !String(next.qty ?? '').trim()) {
        const rem = remainingOf(rec, item);
        next.qty = rem > 0 ? String(rem) : '';
      }
      return { ...prev, [rec.id]: { ...(prev[rec.id] || {}), [item.key]: next } };
    });
  };

  const submit = () => {
    const shares: { recordId: string; orderNo: string; qtyByGoods: Record<string, number> }[] = [];
    for (const rec of eligibleRecords) {
      const qtyByGoods: Record<string, number> = {};
      for (const item of rec.goods) {
        const row = selection[rec.id]?.[item.key];
        if (!row || !row.checked) continue;
        const text = String(row.qty ?? '').trim();
        const max = remainingOf(rec, item);
        const name = item.title.length > 16 ? `${item.title.slice(0, 16)}…` : item.title || '商品';
        if (!/^\d+$/.test(text) || Number(text) <= 0) {
          setError(`${rec.orderNo} 的 ${name} 共享数量须为大于 0 的整数`);
          return;
        }
        if (Number(text) > max) {
          setError(`${rec.orderNo} 的 ${name} 共享数量不能超过 ${max}`);
          return;
        }
        qtyByGoods[item.key] = Number(text);
      }
      if (Object.keys(qtyByGoods).length) {
        shares.push({ recordId: rec.id, orderNo: rec.orderNo, qtyByGoods });
      }
    }
    if (!shares.length) {
      setError('请至少选择 1 个商品并填写共享数量');
      return;
    }
    onConfirm(shares);
  };

  return (
    <Modal
      title="共享发货"
      width={760}
      top="12vh"
      className="pm-wb-share-from-modal"
      onClose={onCancel}
      footer={
        <div>
          <Btn onClick={onCancel}>取消</Btn>
          <Btn type="primary" onClick={submit} disabled={!eligibleRecords.length || totalSelected === 0}>
            确定共享
          </Btn>
        </div>
      }
    >
      <div className="pm-wb-share-from">
        <div className="pm-wb-compose__head">
          <span className="pm-cost-wb__chip">
            <span className="pm-cost-wb__chip-text">{waybillDisplayLabel(waybill)}</span>
          </span>
          <span className="pm-wb-compose__note">
            {method === 'express'
              ? '可选择多个同供应商采购单的商品，确定后一并并入本次发货，成为共享发货，运费与分摊规则对所有共享采购单生效。'
              : '可选择多个同供应商采购单的商品，确定后一并并入本次发货，成为共享发货，司机/送货人信息对所有共享采购单生效。'}
          </span>
        </div>
        <div className="pm-wb-share-from__body">
          <div className="pm-wb-share-from__pane">
            <div className="pm-wb-share-from__pane-title">选择采购单</div>
            <input
              className="pt-input pm-wb-share-from__search"
              value={keyword}
              placeholder="搜索采购单号"
              aria-label="搜索采购单号"
              onChange={(event) => setKeyword(event.target.value)}
            />
            <div className="pm-wb-share-from__records" role="listbox" aria-label="选择采购单">
              {candidates.length ? (
                candidates.map((rec) => {
                  const remainCount = rec.goods.reduce((sum, item) => sum + remainingOf(rec, item), 0);
                  const active = rec.id === pickedRecordId;
                  const selected = statsOf(rec).count > 0;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={`pm-wb-share-from__record${active ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
                      onClick={() => pickRecord(rec)}
                    >
                      <span className="pm-wb-share-from__record-head">
                        <span className="pm-wb-share-from__record-no">{rec.orderNo}</span>
                        {selected ? (
                          <span className="pm-wb-share-from__record-check" aria-label="已选择商品">
                            <span aria-hidden="true">✓</span>
                          </span>
                        ) : null}
                      </span>
                      <span className="pm-wb-share-from__record-meta">
                        {`${rec.goods.length} 个商品 · 可共享 ${remainCount} 件`}
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="pm-wb-share-from__empty">暂无可共享的同供应商采购单</div>
              )}
            </div>
          </div>
          <div className="pm-wb-share-from__pane pm-wb-share-from__pane--goods">
            <div className="pm-wb-share-from__pane-title">选择商品</div>
            {pickedRecord ? (
              <div className="pm-wb-compose__list pm-wb-share-from__goods">
                {pickedRecord.goods.map((item) => {
                  const row = rowOf(pickedRecord, item);
                  const effective = goodsEffectiveQty(item);
                  const otherQty = allocatedQtyOf(waybills, pickedRecord.id, item.key);
                  const max = Math.max(0, effective - otherQty);
                  const disabled = max <= 0;
                  return (
                    <div key={item.key} className={`pm-wb-compose__row${row.checked ? '' : ' is-off'}`}>
                      <label className="pm-wb-compose__check">
                        <input
                          type="checkbox"
                          checked={row.checked}
                          disabled={disabled}
                          aria-label={`共享 ${item.title || '商品'}`}
                          onChange={(event) => updateRow(pickedRecord, item, { checked: event.target.checked })}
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
                            {`实际采购 ${effective} 件 · 已有发货已填 ${otherQty} 件`}
                          </span>
                        </span>
                      </label>
                      <div className="pm-wb-compose__qty">
                        <span>共享数量</span>
                        <NumberInput
                          compact
                          min={1}
                          max={max}
                          value={row.qty}
                          disabled={!row.checked || disabled}
                          ariaLabel={`${item.title || '商品'} 共享数量`}
                          onChange={(value) => updateRow(pickedRecord, item, { qty: value })}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="pm-wb-share-from__empty">请先在左侧选择采购单</div>
            )}
          </div>
        </div>
        {error ? <div className="pm-field-error">{error}</div> : null}
        <div className="pm-wb-compose__hint">
          可切换到左侧其他采购单继续勾选商品，已选商品会保留；确定后所选采购单的商品一并并入本次发货，发货信息沿用当前卡片，可在共享后的任一采购单中调整。
        </div>
      </div>
    </Modal>
  );
}

interface NewShipmentDraft {
  shipMethod: WaybillShipMethod;
  waybillNo: string;
  carrier: string;
  contactName: string;
  contactPhone: string;
  plateNo: string;
  shippedAt: string;
  purchaseFee: string;
}

const EMPTY_NEW_SHIPMENT: NewShipmentDraft = {
  shipMethod: 'express',
  waybillNo: '',
  carrier: '',
  contactName: '',
  contactPhone: '',
  plateNo: '',
  shippedAt: '',
  purchaseFee: '',
};

function NewShipmentDialog({
  draft,
  error,
  minDate,
  onChange,
  onSubmit,
  onCancel,
}: {
  draft: NewShipmentDraft;
  error: string;
  minDate?: string;
  onChange: (patch: Partial<NewShipmentDraft>) => void;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const method = draft.shipMethod;
  const isExpress = method === 'express';
  const role = contactRoleLabel(method);
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSubmit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
    }
  };
  return (
    <Modal
      title="新增发货"
      width={480}
      top="18vh"
      className="pm-wb-new-modal"
      onClose={onCancel}
      footer={
        <div>
          <Btn onClick={onCancel}>取消</Btn>
          <Btn type="primary" onClick={onSubmit}>
            确定
          </Btn>
        </div>
      }
    >
      <div className="pm-wb-new">
        <label className="pm-required">发货方式</label>
        <Select
          value={method}
          options={SHIP_METHOD_OPTIONS}
          width="100%"
          onChange={(value) => onChange({ shipMethod: value === 'lalamove' || value === 'self' ? value : 'express' })}
        />
        {isExpress ? (
          <>
            <label className="pm-required">运单号</label>
            <input
              className="pt-input"
              value={draft.waybillNo}
              placeholder="请输入运单号"
              aria-label="新运单号"
              autoFocus
              onChange={(event) => onChange({ waybillNo: event.target.value })}
              onKeyDown={handleKeyDown}
            />
            <label className="pm-required">承运商</label>
            <Select
              value={draft.carrier}
              options={EXPRESS_COMPANIES.map((name) => ({ label: name, value: name }))}
              placeholder="请选择承运商"
              filterable
              width="100%"
              onChange={(value) => onChange({ carrier: String(value || '') })}
            />
            <label>采购运费</label>
            <NumberInput
              mode="amount"
              min={0}
              unit="RMB"
              placeholder="选填，请输入采购运费"
              ariaLabel="采购运费"
              value={draft.purchaseFee}
              onChange={(value) => onChange({ purchaseFee: value })}
            />
          </>
        ) : (
          <>
            <label>{role}姓名</label>
            <input
              className="pt-input"
              value={draft.contactName}
              placeholder={`请输入${role}姓名`}
              aria-label={`${role}姓名`}
              autoFocus
              onChange={(event) => onChange({ contactName: event.target.value })}
              onKeyDown={handleKeyDown}
            />
            <label className="pm-required">{role}手机号</label>
            <input
              className="pt-input"
              value={draft.contactPhone}
              placeholder="请输入手机号"
              maxLength={11}
              aria-label={`${role}手机号`}
              onChange={(event) => onChange({ contactPhone: event.target.value })}
              onKeyDown={handleKeyDown}
            />
            {method === 'lalamove' ? (
              <>
                <label>车牌号</label>
                <input
                  className="pt-input"
                  value={draft.plateNo}
                  placeholder="请输入车牌号"
                  aria-label="车牌号"
                  onChange={(event) => onChange({ plateNo: event.target.value })}
                  onKeyDown={handleKeyDown}
                />
              </>
            ) : null}
          </>
        )}
        <label>发货时间</label>
        <VirtualDateTimePicker
          value={draft.shippedAt}
          onChange={(value) => onChange({ shippedAt: value })}
          ariaLabel="发货时间"
          placeholder="请选择发货时间"
          minDate={minDate}
        />
        {error ? <div className="pm-field-error">{error}</div> : null}
        <div className="pm-wb-new__hint">
          {isExpress
            ? '确定后默认包含本采购单全部未维护发货的商品数量，可在发货行点「编辑包含商品」调整；相同运单号在其他采购单出现时可选择导入原发货信息或按现有信息更新。'
            : '确定后默认包含本采购单全部未维护发货的商品数量，可在发货行点「编辑包含商品」调整；相同手机号在其他采购单出现时可选择导入原发货信息或按现有信息更新。'}
        </div>
      </div>
    </Modal>
  );
}

type ShareOption = 'import' | 'update';

function ShareWaybillConfirmDialog({
  label,
  shipMethod,
  orderNos,
  existing,
  incoming,
  onCancel,
  onConfirm,
}: {
  label: string;
  shipMethod: WaybillShipMethod;
  orderNos: string[];
  existing?: {
    carrier?: string;
    contactName?: string;
    contactPhone?: string;
    plateNo?: string;
    shippedAt?: string;
    purchaseFee?: number | string;
  };
  incoming: NewShipmentDraft;
  onCancel: () => void;
  onConfirm: (mode: ShareOption) => void;
}) {
  const isExpress = shipMethod === 'express';
  const identityWord = isExpress ? '运单号' : '手机号';
  const targetWord = isExpress ? '该运单' : shipMethod === 'lalamove' ? '该货拉拉发货' : '该自送发货';
  const [mode, setMode] = useState<ShareOption>('import');
  const existingFee =
    isExpress && existing && String(existing.purchaseFee ?? '').trim()
      ? `采购运费 ¥${String(existing.purchaseFee).trim()}`
      : '';
  const incomingFee = isExpress && incoming.purchaseFee.trim() ? `采购运费 ¥${incoming.purchaseFee.trim()}` : '';
  const existingParts = existing
    ? isExpress
      ? [
          existing.carrier || '未选择承运商',
          existing.shippedAt || '未填发货时间',
          ...(existingFee ? [existingFee] : []),
        ]
      : [
          `${existing.contactName || '-'} ${existing.contactPhone || '-'}`,
          ...(shipMethod === 'lalamove' ? [existing.plateNo || '未填车牌号'] : []),
          existing.shippedAt || '未填发货时间',
        ]
    : [];
  const incomingParts = isExpress
    ? [incoming.carrier || '未选择承运商', incoming.shippedAt || '未填发货时间', ...(incomingFee ? [incomingFee] : [])]
    : [
        `${incoming.contactName.trim() || '-'} ${incoming.contactPhone.trim() || '-'}`,
        ...(shipMethod === 'lalamove' ? [incoming.plateNo.trim() || '未填车牌号'] : []),
        incoming.shippedAt || '未填发货时间',
      ];
  return (
    <Modal
      title="共享发货确认"
      width={480}
      top="20vh"
      className="pm-wb-share-confirm-modal"
      onClose={onCancel}
      footer={
        <div>
          <Btn onClick={onCancel}>取消</Btn>
          <Btn type="primary" onClick={() => onConfirm(mode)}>
            确认共享
          </Btn>
        </div>
      }
    >
      <div className="pm-wb-share-confirm">
        <div className="pm-wb-share-confirm__msg">
          {identityWord} <strong>{label}</strong> 已被其他采购单绑定
          {orderNos.length ? `（${orderNos.join('、')}）` : ''}，是否共享{targetWord}？
        </div>
        <div className="pm-wb-share-confirm__options" role="radiogroup" aria-label="共享发货信息处理方式">
          <div
            className={`pm-wb-share-option${mode === 'import' ? ' is-active' : ''}`}
            role="radio"
            aria-checked={mode === 'import'}
            tabIndex={0}
            onClick={() => setMode('import')}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') setMode('import');
            }}
          >
            <span className="pm-wb-share-option__dot" aria-hidden="true" />
            <div>
              <div className="pm-wb-share-option__title">导入原来的信息</div>
              <div className="pm-wb-share-option__desc">
                沿用其他采购单已填写的发货信息{existingParts.length ? `（${existingParts.join(' · ')}）` : ''}，不修改原发货信息。
              </div>
            </div>
          </div>
          <div
            className={`pm-wb-share-option${mode === 'update' ? ' is-active' : ''}`}
            role="radio"
            aria-checked={mode === 'update'}
            tabIndex={0}
            onClick={() => setMode('update')}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') setMode('update');
            }}
          >
            <span className="pm-wb-share-option__dot" aria-hidden="true" />
            <div>
              <div className="pm-wb-share-option__title">按照现有的信息更新</div>
              <div className="pm-wb-share-option__desc">
                用本次填写的信息覆盖原发货信息{incomingParts.length ? `（${incomingParts.join(' · ')}）` : ''}，所有共享采购单同步更新。
              </div>
            </div>
          </div>
        </div>
        <div className="pm-wb-share-confirm__hint">
          {isExpress
            ? '共享后该运单包含多个采购单的商品，运费与分摊规则在任一采购单修改后对所有共享采购单生效。'
            : '共享后该发货包含多个采购单的商品，司机/送货人信息与包含商品在任一采购单修改后对所有共享采购单生效。'}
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
  const [rule, setRule] = useState<WaybillRule>(
    waybill.rule === 'manual' ? 'manual' : waybill.rule === 'ratio' ? 'ratio' : 'qty',
  );
  const previewAlloc = useMemo(
    () => allocateWaybill({ ...waybill, rule: rule === 'manual' ? 'qty' : rule, manualShares: undefined }, records, recordId),
    [waybill, records, recordId, rule],
  );
  const [shares, setShares] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    previewAlloc.entries.forEach((entry) => {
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
      previewAlloc.entries.forEach((entry) => {
        prefill[lineKey(entry.recordId, entry.goodsKey)] = entry.share.toFixed(2);
      });
      setShares(prefill);
    }
    setRule(next);
  };

  const manualTotal = round2(
    previewAlloc.entries.reduce((sum, entry) => {
      const text = String(shares[lineKey(entry.recordId, entry.goodsKey)] ?? '').trim();
      const value = text ? Number(text) : 0;
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0),
  );

  const submit = () => {
    if (rule !== 'manual') {
      onConfirm({ rule, manualShares: undefined });
      return;
    }
    const manualShares: Record<string, string> = {};
    for (const entry of previewAlloc.entries) {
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
            className={`pm-wb-alloc__rule${rule === 'qty' ? ' is-active' : ''}`}
            onClick={() => switchRule('qty')}
          >
            按采购数量比例
          </button>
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
            {previewAlloc.entries.map((entry) => {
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
                      <NumberInput
                        compact
                        mode="amount"
                        min={0}
                        className="pm-wb-alloc__stepper"
                        value={shares[key] ?? ''}
                        ariaLabel={`${lineGoods?.productCode || '商品'}分摊采购运费`}
                        onChange={(value) => {
                          setError('');
                          setShares((prev) => ({ ...prev, [key]: value }));
                        }}
                      />
                    ) : (
                      <span>{moneyText(entry.share)}</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {previewAlloc.entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="pm-wb-alloc__empty">
                  该运单暂无本采购单商品
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        {rule === 'qty' ? (
          <div className="pm-wb-alloc__note">
            按运单内各商品采购数量占比自动分摊，除不尽的尾差计入分摊额最大的一行。
          </div>
        ) : rule === 'ratio' ? (
          <div className="pm-wb-alloc__note">
            按运单内各商品成本金额占比自动分摊（商品成本为空时按采购数量占比），除不尽的尾差计入分摊额最大的一行。
          </div>
        ) : (
          <div className="pm-wb-alloc__manual-foot">
            <span>
              手动分摊合计 <strong>{moneyText(manualTotal)}</strong> / 净运费 <strong>{moneyText(pool)}</strong>
            </span>
            <button type="button" className="vp-link-btn" onClick={() => switchRule('qty')}>
              恢复按数量比例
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
  onOpenRecord,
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
  onOpenRecord?: (recordId: string, nextWaybills?: Waybill[]) => void;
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
  const [deleteRefundId, setDeleteRefundId] = useState<string | null>(null);
  const [compositionWaybillId, setCompositionWaybillId] = useState<string | null>(null);
  const [shareFromWaybillId, setShareFromWaybillId] = useState<string | null>(null);
  const [sharedPopover, setSharedPopover] = useState<{ waybillId: string; left: number; top: number } | null>(null);
  const [allocationWaybillId, setAllocationWaybillId] = useState<string | null>(null);
  const [newWaybillOpen, setNewWaybillOpen] = useState(false);
  const [newShipment, setNewShipment] = useState<NewShipmentDraft>({ ...EMPTY_NEW_SHIPMENT });
  const [newWaybillError, setNewWaybillError] = useState('');
  const [shareConfirm, setShareConfirm] = useState<{
    waybillId: string;
    label: string;
    method: WaybillShipMethod;
    orderNos: string[];
  } | null>(null);
  const [deleteWaybillId, setDeleteWaybillId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const syncTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!sharedPopover) return;
    const close = () => setSharedPopover(null);
    const onDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('.pm-waybill-shared-popover') || target?.closest('.pm-waybill-shared-tag')) return;
      close();
    };
    window.addEventListener('mousedown', onDown, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [sharedPopover]);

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
          if (qty === null || qty <= 0) {
            next.goodsCost = '0.00';
            return next;
          }
          const priceText = normalizeAmountText(item.unitPrice);
          if (priceText && !validateUnitPrice(priceText)) {
            next.goodsCost = computeGoodsCostText(value, item.unitPrice) || '0.00';
          } else {
            const costText = normalizeAmountText(item.goodsCost);
            if (costText && !validateGoodsCost(costText)) {
              next.unitPrice = computeUnitPriceText(costText, value);
            } else {
              next.goodsCost = '0.00';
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
      amount: '0.00',
      happenedAt: formatNowText(),
      returnGoods: false,
      returnShippingFee: '0.00',
      source: 'manual',
    };
    commitRefundDrafts([...refundDrafts, next]);
  };

  const updateGoodsRefund = (id: string, patch: Partial<GoodsRefundRecord>) => {
    const current = refundDrafts.find((refund) => refund.id === id);
    if (!current) return;
    const normalizedPatch: Partial<GoodsRefundRecord> = { ...patch };
    if (normalizedPatch.returnGoods === true) {
      const feeText = String(
        normalizedPatch.returnShippingFee !== undefined ? normalizedPatch.returnShippingFee : current.returnShippingFee ?? '',
      ).trim();
      if (!feeText) normalizedPatch.returnShippingFee = '0.00';
    }
    if (normalizedPatch.returnGoods === false) {
      normalizedPatch.returnQtyByGoods = undefined;
      normalizedPatch.returnQty = undefined;
    }
    const nextScope: GoodsRefundScope =
      normalizedPatch.scope !== undefined ? normalizedPatch.scope : current.scope === 'order' ? 'order' : 'goods';
    if (nextScope === 'order') {
      normalizedPatch.goodsKey = undefined;
    } else if (normalizedPatch.scope === 'goods' || normalizedPatch.goodsKey !== undefined) {
      const nextGoodsKey =
        normalizedPatch.goodsKey !== undefined ? normalizedPatch.goodsKey : current.goodsKey || form.goods[0]?.key || '';
      if (!nextGoodsKey) normalizedPatch.goodsKey = form.goods[0]?.key || '';
      else normalizedPatch.goodsKey = nextGoodsKey;
    }
    const scopeChanged = nextScope !== (current.scope === 'order' ? 'order' : 'goods');
    const goodsKeyChanged =
      nextScope === 'goods' && Boolean(normalizedPatch.goodsKey) && normalizedPatch.goodsKey !== current.goodsKey;
    const keepsReturn = Boolean(normalizedPatch.returnGoods ?? current.returnGoods);
    if ((scopeChanged || goodsKeyChanged) && keepsReturn && normalizedPatch.returnQtyByGoods === undefined) {
      const total = returnedQtyTotal(current);
      const pools = form.goods.map((draft) => {
        const key = draft.key;
        const oldQty = Math.floor(Number(current.returnQtyByGoods?.[key]) || 0);
        const actual = parseQtyNumber(draft.actualQty) ?? 0;
        return { key, available: Math.max(0, actual + oldQty) };
      });
      if (nextScope === 'order') {
        const sumAvailable = pools.reduce((sum, item) => sum + item.available, 0);
        const clamped = Math.min(total, sumAvailable);
        if (clamped > 0) {
          normalizedPatch.returnQtyByGoods = distributeReturnQtyByAvailable(clamped, pools);
          normalizedPatch.returnQty = String(clamped);
        }
      } else if (normalizedPatch.goodsKey) {
        const available = pools.find((item) => item.key === normalizedPatch.goodsKey)?.available ?? 0;
        const clamped = Math.min(total, available);
        normalizedPatch.returnQtyByGoods = clamped > 0 ? { [normalizedPatch.goodsKey]: clamped } : undefined;
        normalizedPatch.returnQty = String(clamped);
      }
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
        const meta = goodsMetaByKey.get(key);
        const title = meta?.title || meta?.productCode || '商品';
        setErrors((prev) => ({
          ...prev,
          [`refund:${id}:qty`]: `「${title}」退货数量不能超过可退数量 ${available + oldQty}`,
        }));
        return;
      }
    }
    commitRefundDrafts(nextRefunds);
  };

  const changeGoodsRefundReturnQty = (id: string, raw: string) => {
    const refund = refundDrafts.find((item) => item.id === id);
    if (!refund) return;
    const total = Math.floor(Number(raw) || 0);
    const currentQtyByGoods = refund.returnQtyByGoods || {};
    const pools = form.goods.map((draft) => {
      const key = draft.key;
      const oldQty = Math.floor(Number(currentQtyByGoods[key]) || 0);
      const actual = parseQtyNumber(draft.actualQty) ?? 0;
      return { key, available: Math.max(0, actual + oldQty) };
    });
    const maxQty =
      refund.scope === 'order'
        ? pools.reduce((sum, item) => sum + item.available, 0)
        : pools.find((item) => item.key === refund.goodsKey)?.available ?? 0;
    if (total > maxQty) {
      setErrors((prev) => ({
        ...prev,
        [`refund:${id}:qty`]: `退货数量不能超过可退数量 ${maxQty}`,
      }));
      return;
    }
    let returnQtyByGoods: Record<string, number> | undefined;
    if (total > 0) {
      returnQtyByGoods =
        refund.scope === 'order'
          ? distributeReturnQtyByAvailable(total, pools)
          : refund.goodsKey
            ? { [refund.goodsKey]: total }
            : undefined;
    }
    updateGoodsRefund(id, { returnQty: raw, returnQtyByGoods });
  };

  const removeGoodsRefund = (id: string) => {
    commitRefundDrafts(refundDrafts.filter((refund) => refund.id !== id));
  };

  const requestDeleteGoodsRefund = (id: string) => {
    setDeleteRefundId(id);
  };

  const confirmDeleteGoodsRefund = () => {
    if (!deleteRefundId) return;
    removeGoodsRefund(deleteRefundId);
    setDeleteRefundId(null);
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
          waybillNo: waybillDisplayLabel(waybill),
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

  const compositionItems = useMemo<WaybillCompositionItem[]>(() => {
    if (!compositionWaybill) return [];
    const sharedWaybill = isSharedWaybill(compositionWaybill);
    const touched = waybillTouchRecordIds(compositionWaybill);
    const scopeIds = sharedWaybill
      ? [record.id, ...touched.filter((id) => id !== record.id)]
      : [record.id];
    const items: WaybillCompositionItem[] = [];
    const seen = new Set<string>();
    scopeIds.forEach((recordId) => {
      const candidate = previewRecords.find((rec) => rec.id === recordId);
      if (!candidate) return;
      candidate.goods.forEach((item) => {
        const key = lineKey(candidate.id, item.key);
        if (seen.has(key)) return;
        seen.add(key);
        const currentQty = lineQtyOfWaybill(compositionWaybill, candidate.id, item.key);
        const otherQty = Math.max(0, allocatedQtyOf(waybillDrafts, candidate.id, item.key) - currentQty);
        items.push({
          key,
          recordId: candidate.id,
          goodsKey: item.key,
          orderNo: sharedWaybill ? candidate.orderNo : undefined,
          title: item.title || item.productCode || '商品',
          image: item.image,
          effective: goodsEffectiveQty(item),
          otherQty,
          currentQty,
        });
      });
    });
    return items;
  }, [compositionWaybill, previewRecords, waybillDrafts, record.id]);

  const shareFromWaybill = shareFromWaybillId
    ? waybillDrafts.find((waybill) => waybill.id === shareFromWaybillId) || null
    : null;

  const allocationWaybill = allocationWaybillId
    ? waybillDrafts.find((waybill) => waybill.id === allocationWaybillId) || null
    : null;

  const goodsFreightShares = useMemo(() => {
    const result = new Map<string, number>();
    myWaybills.forEach((waybill) => {
      if (waybillShipMethod(waybill) !== 'express') return;
      const allocation = allocations.get(waybill.id);
      if (!allocation) return;
      allocation.entries.forEach((entry) => {
        if (entry.recordId !== record.id) return;
        result.set(entry.goodsKey, round2((result.get(entry.goodsKey) || 0) + entry.share));
      });
    });
    return result;
  }, [myWaybills, allocations, record.id]);

  const closeNewShipmentDialog = () => {
    setNewWaybillOpen(false);
    setNewShipment({ ...EMPTY_NEW_SHIPMENT });
    setNewWaybillError('');
  };

  const handleSubmitNewWaybill = () => {
    const method = newShipment.shipMethod;
    const waybillNo = newShipment.waybillNo.trim();
    const carrier = newShipment.carrier.trim();
    const contactPhone = newShipment.contactPhone.trim();
    if (method === 'express') {
      if (!waybillNo) {
        setNewWaybillError('请输入运单号');
        return;
      }
      if (!carrier) {
        setNewWaybillError('请选择承运商');
        return;
      }
      const feeError = validateShippingFee(newShipment.purchaseFee);
      if (feeError) {
        setNewWaybillError(feeError);
        return;
      }
    } else if (!contactPhone) {
      setNewWaybillError(method === 'lalamove' ? '请输入司机手机号' : '请输入送货人手机号');
      return;
    } else {
      const phoneError = validateContactPhone(contactPhone);
      if (phoneError) {
        setNewWaybillError(phoneError);
        return;
      }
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
    const shareKey = waybillShareKey(method, waybillNo, contactPhone);
    const existing = waybillDrafts.find(
      (waybill) => waybillShareKey(waybillShipMethod(waybill), waybill.waybillNo || '', waybill.contactPhone || '') === shareKey,
    );
    if (existing) {
      if (existing.supplier !== supplierName) {
        setNewWaybillError(
          method === 'express'
            ? `该运单号属于供应商「${existing.supplier || '-'}」，不能合并`
            : `该手机号属于供应商「${existing.supplier || '-'}」，不能合并`,
        );
        return;
      }
      if (waybillTouchRecordIds(existing).includes(record.id)) {
        setNewWaybillError(method === 'express' ? '该运单号已在本采购单中' : '该手机号已在本采购单中');
        return;
      }
      if (!pendingLines.length) {
        setNewWaybillError('当前采购单商品已全部维护发货信息');
        return;
      }
      const orderNos = waybillTouchRecordIds(existing)
        .filter((id) => id !== record.id)
        .map((id) => records.find((candidate) => candidate.id === id)?.orderNo || '')
        .filter(Boolean);
      setShareConfirm({
        waybillId: existing.id,
        label: method === 'express' ? waybillNo : contactPhone,
        method,
        orderNos,
      });
      return;
    }
    if (!pendingLines.length) {
      setNewWaybillError('当前采购单商品已全部维护发货信息');
      return;
    }
    setWaybillDrafts((prev) => [
      ...prev,
      {
        id: `wb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        waybillNo: method === 'express' ? waybillNo : '',
        carrier: method === 'express' ? carrier : '',
        supplier: supplierName,
        shippedAt: newShipment.shippedAt.trim(),
        purchaseFee: method === 'express' ? newShipment.purchaseFee.trim() : '',
        refunds: [],
        lines: pendingLines,
        rule: 'qty',
        ownerRecordId: record.id,
        shipMethod: method,
        contactName: method === 'express' ? '' : newShipment.contactName.trim(),
        contactPhone: method === 'express' ? '' : contactPhone,
        plateNo: method === 'lalamove' ? newShipment.plateNo.trim() : '',
      },
    ]);
    if (errors['waybill:global']) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next['waybill:global'];
        return next;
      });
    }
    closeNewShipmentDialog();
  };

  const handleConfirmShareWaybill = (mode: 'import' | 'update') => {
    if (!shareConfirm) return;
    const pendingLines = previewRecord.goods.flatMap((item) => {
      const rem = remainingQtyOf(item.key);
      return rem > 0 ? [{ recordId: record.id, goodsKey: item.key, qty: rem }] : [];
    });
    const targetId = shareConfirm.waybillId;
    const method = shareConfirm.method;
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== targetId) return waybill;
        const next = { ...waybill, lines: [...(waybill.lines || []), ...pendingLines] };
        if (mode !== 'update') return next;
        if (method === 'express') {
          next.waybillNo = newShipment.waybillNo.trim() || waybill.waybillNo;
          next.carrier = newShipment.carrier.trim() || waybill.carrier;
          if (newShipment.purchaseFee.trim()) next.purchaseFee = newShipment.purchaseFee.trim();
        } else {
          next.contactName = newShipment.contactName.trim();
          next.contactPhone = newShipment.contactPhone.trim() || waybill.contactPhone;
          if (method === 'lalamove') next.plateNo = newShipment.plateNo.trim();
        }
        next.shippedAt = newShipment.shippedAt.trim() || waybill.shippedAt;
        return next;
      }),
    );
    const baseToast =
      method === 'express'
        ? `已共享至运单 ${shareConfirm.label}`
        : `已共享至${WAYBILL_SHIP_METHOD_LABELS[method]}发货（${shareConfirm.label}）`;
    onNotify('success', `${baseToast}${mode === 'update' ? '（已按现有信息更新）' : '（已导入原发货信息）'}`);
    if (errors['waybill:global']) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next['waybill:global'];
        return next;
      });
    }
    setShareConfirm(null);
    closeNewShipmentDialog();
  };

  const applyWaybillComposition = (waybillId: string, qtyByLine: Record<string, number>) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        let next = waybill;
        compositionItems.forEach((item) => {
          const qty = Number(qtyByLine[item.key]) || 0;
          const current = lineQtyOfWaybill(next, item.recordId, item.goodsKey);
          if (qty > 0) {
            next = upsertWaybillLine(next, item.recordId, item.goodsKey, qty);
          } else if (current > 0) {
            next = removeWaybillLine(next, item.recordId, item.goodsKey);
          }
        });
        return next;
      }),
    );
  };

  const applyShareFromWaybill = (
    waybillId: string,
    shares: { recordId: string; orderNo: string; qtyByGoods: Record<string, number> }[],
  ) => {
    setWaybillDrafts((prev) =>
      prev.map((waybill) => {
        if (waybill.id !== waybillId) return waybill;
        let next = waybill;
        shares.forEach((share) => {
          Object.entries(share.qtyByGoods).forEach(([goodsKey, qty]) => {
            if (qty > 0) {
              next = upsertWaybillLine(next, share.recordId, goodsKey, lineQtyOfWaybill(next, share.recordId, goodsKey) + qty);
            }
          });
        });
        return next;
      }),
    );
    if (errors['waybill:global']) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next['waybill:global'];
        return next;
      });
    }
    onNotify('success', `已共享至采购单 ${shares.map((share) => share.orderNo).join('、')}`);
    setShareFromWaybillId(null);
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
    const nextRefunds = refundDrafts.flatMap((refund) => {
      if (refund.scope === 'goods' && refund.goodsKey === targetKey) return [];
      const returnQtyByGoods = refund.returnQtyByGoods
        ? Object.fromEntries(Object.entries(refund.returnQtyByGoods).filter(([key]) => key !== targetKey))
        : refund.returnQtyByGoods;
      return [{ ...refund, returnQtyByGoods }];
    });
    commitRefundDrafts(nextRefunds);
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
  const returnShippingFeeTotal = refundSummary.returnShippingFeeTotal;
  const adjustmentTotal = useMemo(
    () => round2(goodsAdjustmentNets.reduce((sum, net) => sum + net, 0)),
    [goodsAdjustmentNets],
  );
  const freightShareTotal = freightSummary.share;
  const totalAmount = round2(
    goodsCostTotal - refundAmountTotal + returnShippingFeeTotal + freightShareTotal + adjustmentTotal,
  );
  const adjustmentOperator = adjustmentTotal < 0 ? '−' : '+';
  const sumActualQty = useMemo(
    () => form.goods.reduce((sum, item) => sum + (Number(item.actualQty) || 0), 0),
    [form.goods],
  );
  const sumReturnedQty = useMemo(
    () => Object.values(returnedQtyByGoods).reduce((sum, qty) => sum + (Number(qty) || 0), 0),
    [returnedQtyByGoods],
  );
  const sumNetCost = round2(goodsCostTotal - refundAmountTotal + returnShippingFeeTotal);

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
    onNotify('success', '已删除发货');
  };

  const handleSync = () => {
    if (syncing || !onSync) return;
    setSyncing(true);
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      setSyncing(false);
      if (isOnline) {
        const snapshot = buildOnlineSyncSnapshot({
          record,
          goods: previewRecord.goods,
          supplier: supplierName,
          purchaseTime: form.purchaseTime,
          existingRefunds: refundDrafts,
        });
        const syncedRefunds = [
          ...refundDrafts.filter((refund) => refund.source !== 'platform'),
          ...snapshot.refunds,
        ];
        commitRefundDrafts(syncedRefunds);
        const syncPrefix = `wb-sync-${record.orderNo}-`;
        setWaybillDrafts((prev) => [
          ...prev.filter(
            (waybill) => waybill.ownerRecordId !== record.id && !waybill.id.startsWith(syncPrefix),
          ),
          ...cloneWaybills(snapshot.waybills),
        ]);
        updateField('trackingNo', snapshot.trackingNo);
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
          nextItem.goodsCost = computeGoodsCostText(nextItem.actualQty, nextItem.unitPrice) || '0.00';
        } else if (qty !== null && costValid) {
          nextItem.unitPrice = computeUnitPriceText(nextItem.goodsCost, nextItem.actualQty);
        }
        if (!String(nextItem.goodsCost ?? '').trim()) nextItem.goodsCost = '0.00';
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
      const qtyNumber = parseQtyNumber(draft.actualQty);
      const returnedQty = returnedQtyByGoods[draft.key] || 0;
      const costNumber = Number(normalizeAmountText(draft.goodsCost) || 0);
      if (qtyError) {
        nextErrors[`goods:${draft.key}:qty`] = qtyError;
      } else if (
        costNumber > 0 &&
        (qtyNumber === null || (qtyNumber <= 0 && returnedQty <= 0))
      ) {
        nextErrors[`goods:${draft.key}:qty`] = '请先填写实际采购数量';
      }
      const priceError = validateUnitPrice(draft.unitPrice);
      if (priceError) nextErrors[`goods:${draft.key}:price`] = priceError;
      const costError = validateGoodsCost(draft.goodsCost);
      if (costError) nextErrors[`goods:${draft.key}:cost`] = costError;
    });

    const purchaseTimeText = form.purchaseTime.trim();
    const purchaseTimeMs =
      purchaseTimeText && !validateDateTimeText(purchaseTimeText, false)
        ? toDateTimeMs(purchaseTimeText)
        : null;

    refundDrafts.forEach((refund) => {
      const prefix = `refund:${refund.id}:`;
      const amountText = String(refund.amount ?? '').trim();
      const amountError = validateRefundAmount(amountText);
      if (amountError) nextErrors[`${prefix}amount`] = amountError;
      const happenedAt = String(refund.happenedAt || '').trim();
      if (!happenedAt) {
        nextErrors[`${prefix}time`] = '请选择退款发生时间';
      } else if (validateDateTimeText(happenedAt, false)) {
        nextErrors[`${prefix}time`] = '退款发生时间格式不正确';
      } else if (purchaseTimeMs !== null) {
        const happenedAtMs = toDateTimeMs(happenedAt);
        if (happenedAtMs !== null && happenedAtMs < purchaseTimeMs) {
          nextErrors[`${prefix}time`] = '退款发生时间不能早于采购时间';
        }
      }
      const validKeys = form.goods.map((draft) => draft.key);
      if (refund.scope === 'goods' && (!refund.goodsKey || !validKeys.includes(refund.goodsKey))) {
        nextErrors[`${prefix}goods`] = '请选择退款商品';
      }
      if (refund.returnGoods) {
        const returnQtyText = String(refund.returnQty ?? '').trim();
        if (returnQtyText && !/^\d+$/.test(returnQtyText)) {
          nextErrors[`${prefix}qty`] = '退货数量须为不小于 0 的整数';
        }
        const returnFeeText = String(refund.returnShippingFee ?? '').trim();
        if (returnFeeText) {
          const returnFeeError = validateReturnShippingFee(returnFeeText);
          if (returnFeeError) nextErrors[`${prefix}returnFee`] = returnFeeError;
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
        nextErrors['waybill:global'] = `${item.title || item.productCode || '商品'}已维护发货信息的数量 ${used} 超过实际采购数量 ${effective}`;
        break;
      }
    }

    myWaybills.forEach((waybill) => {
      const method = waybillShipMethod(waybill);
      const isExpress = method === 'express';
      const messages: string[] = [];
      if (isExpress) {
        if (!waybill.waybillNo.trim()) messages.push('请输入运单号');
        if (!String(waybill.carrier || '').trim()) messages.push('请选择承运商');
        const feeError = validateShippingFee(String(waybill.purchaseFee ?? ''));
        if (feeError) messages.push(feeError);
      } else {
        const role = contactRoleLabel(method);
        const phone = String(waybill.contactPhone || '').trim();
        if (!phone) {
          messages.push(method === 'lalamove' ? '请输入司机手机号' : '请输入送货人手机号');
        } else {
          const phoneError = validateContactPhone(phone);
          if (phoneError) messages.push(phoneError);
        }
      }
      if (waybill.shippedAt.trim()) {
        if (validateDateTimeText(waybill.shippedAt, false)) {
          messages.push('发货时间格式不正确');
        } else if (purchaseTimeMs !== null) {
          const shippedAtMs = toDateTimeMs(waybill.shippedAt);
          if (shippedAtMs !== null && shippedAtMs < purchaseTimeMs) {
            messages.push('发货时间不能早于采购时间');
          }
        }
      }
      if (isExpress) {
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
        if (waybill.rule === 'manual') {
          const allocation = allocations.get(waybill.id);
          if (allocation && Math.abs(allocation.diff) > 0.004) {
            messages.push(`手动分摊合计与净运费相差 ¥ ${Math.abs(allocation.diff).toFixed(2)}，请在「调整分摊」中调整一致`);
          }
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
          goodsCost: costText ? Number(costText).toFixed(2) : '0.00',
          refundAmount: '',
          trackingNo: form.trackingNo.trim(),
          adjustments,
        },
      ];
    });
    const normalizedRefunds: GoodsRefundRecord[] = refundDrafts.map((refund) => {
      const amount = parseGoodsRefundAmount(refund.amount);
      const happenedAt = String(refund.happenedAt || '').trim();
      const returnGoods = Boolean(refund.returnGoods);
      const returnFeeText = String(refund.returnShippingFee ?? '').trim();
      const scope: GoodsRefundScope = refund.scope === 'order' ? 'order' : 'goods';
      const goodsKey =
        scope === 'goods'
          ? form.goods.some((draft) => draft.key === refund.goodsKey)
            ? refund.goodsKey
            : form.goods[0]?.key
          : undefined;
      const allowedReturnKeys =
        scope === 'goods' ? (goodsKey ? [goodsKey] : []) : form.goods.map((draft) => draft.key);
      const returnQtyByGoods = returnGoods
        ? Object.fromEntries(
            Object.entries(refund.returnQtyByGoods || {})
              .filter(([key]) => allowedReturnKeys.includes(key))
              .map(([key, value]) => [key, Math.floor(Number(value) || 0)] as const)
              .filter(([, qty]) => qty > 0),
          )
        : undefined;
      return {
        id: refund.id,
        scope,
        goodsKey,
        amount: amount.toFixed(2),
        happenedAt,
        returnGoods,
        returnQtyByGoods:
          returnQtyByGoods && Object.keys(returnQtyByGoods).length > 0 ? returnQtyByGoods : undefined,
        returnShippingFee:
          returnGoods && returnFeeText && !validateReturnShippingFee(returnFeeText)
            ? parseGoodsRefundAmount(returnFeeText).toFixed(2)
            : undefined,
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
      ...(returnShippingFeeTotal > 0 ? [`退货运费 ¥ ${returnShippingFeeTotal.toFixed(2)}`] : []),
      `分摊采购运费 ¥ ${freightShareTotal.toFixed(2)}`,
      `采购成本 ¥ ${totalAmount.toFixed(2)}`,
    ];
    if (crossMonthRefundTotal > 0) {
      logDetailParts.push(`跨月商品退款 ¥ ${crossMonthRefundTotal.toFixed(2)} 记入发生月并回溯关联原采购单 ${record.orderNo}`);
    }
    if (unassignedQty > 0) logDetailParts.push(`还有 ${unassignedQty} 件未维护发货信息`);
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

  const unassignedTip = (
    <div className={`pm-waybill-unassigned-tip${unassignedQty === 0 ? ' is-ok' : ''}`}>
      {unassignedQty > 0
        ? `还有 ${unassignedQty} 件未维护发货信息，可稍后补充；保存后分摊仅按快递运单包含的数量计算。`
        : myWaybills.length
          ? '全部商品已维护发货信息。'
          : '暂未维护发货信息，保存后采购运费按 ¥ 0.00 计。'}
    </div>
  );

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
            <div className="pm-cost-footer__summary">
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
                  退货运费 <strong>{moneyText(returnShippingFeeTotal)}</strong>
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
                  采购成本 <strong>{moneyText(totalAmount)}</strong>
                </span>
              </div>
              {crossMonthRefundTotal > 0 ? (
                <div className="pm-cost-summary-note">
                  另有跨月商品退款 {moneyText(crossMonthRefundTotal)} 记入退款发生月份并回溯关联原采购单，不冲减原月商品成本。
                </div>
              ) : null}
            </div>
            <div className="pm-cost-footer__row">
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
              <col />
              <col style={{ width: 114 }} />
              <col style={{ width: 132 }} />
              <col style={{ width: 112 }} />
              <col style={{ width: 116 }} />
              <col style={{ width: 96 }} />
              <col style={{ width: 136 }} />
              <col style={{ width: 120 }} />
              <col style={{ width: 44 }} />
            </colgroup>
            <thead>
              <tr>
                <th>商品</th>
                <th>实际采购数量</th>
                <th>发货信息</th>
                <th>采购单价<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">商品成本<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">分摊运费<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">采购成本<span className="pm-cost-th-unit">（RMB）</span></th>
                <th className="is-right">其他调整<span className="pm-cost-th-unit">（RMB）</span></th>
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
                const refundInfo = refundSummary.byGoods[item.key] || {
                  sameMonth: 0,
                  crossMonth: 0,
                  total: 0,
                  returnShippingFee: 0,
                };
                const returnedQty = returnedQtyByGoods[item.key] || 0;
                const netCost = round2(
                  (goodsCosts[index] ?? 0) - refundInfo.sameMonth + refundInfo.returnShippingFee,
                );
                const specText = `SKU规格型号：${item.skuCode || '-'} · 采购产品规格：${item.productSpec || '-'}`;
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
                        <div className="pm-cost-goods-main">
                          <div className="pm-cost-goods__title" title={item.title}>
                            {item.title || '-'}
                          </div>
                          <div className="pm-cost-goods-meta">
                            <span className="pm-cost-goods-meta__item">
                              <span className="pm-cost-goods-meta__label">平台订单号</span>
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
                                <span className="pm-cost-goods-meta__empty">-</span>
                              )}
                            </span>
                            <span className="pm-cost-goods-meta__item">
                              <span className="pm-cost-goods-meta__label">线上编码</span>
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
                                <span className="pm-cost-goods-meta__empty">-</span>
                              )}
                            </span>
                          </div>
                          <div className="pm-cost-goods-spec" title={specText}>
                            {specText}
                          </div>
                        </div>
                      </div>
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
                      <div className="pm-cost-qty-meta">
                        <span>计划 {item.planQty || '-'}</span>
                        {returnedQty > 0 ? <span className="pm-cost-return-hint">已退 {returnedQty} 件</span> : null}
                      </div>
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
                        value={draft ? draft.goodsCost : '0.00'}
                        ariaLabel={`${item.productCode || '商品'}商品成本`}
                        error={Boolean(costError)}
                        onChange={(value) => updateGoods(index, 'goodsCost', value)}
                        onBlur={() => {
                          if (!String(draft?.goodsCost ?? '').trim()) {
                            updateGoods(index, 'goodsCost', '0.00');
                          }
                        }}
                      />
                      {costError ? <div className="pm-field-error">{costError}</div> : null}
                    </td>
                    <td className="is-right">
                      <div
                        className={`pm-cost-net-cost${freightShare === undefined ? ' is-zero' : ''}`}
                        title="该商品当前分摊到的采购运费合计"
                      >
                        {freightShare === undefined ? '-' : moneyText(freightShare)}
                      </div>
                    </td>
                    <td className="is-right">
                      <div className="pm-cost-result-cell">
                        <div
                          className={`pm-cost-net-cost${
                            goodsCosts[index] === null || netCost === 0 ? ' is-zero' : ''
                          }`}
                        >
                          {goodsCosts[index] === null ? '-' : moneyText(netCost)}
                        </div>
                        {refundInfo.sameMonth > 0 ? (
                          <div className="pm-cost-result-sub">退款 {moneyText(refundInfo.sameMonth)}</div>
                        ) : null}
                        {refundInfo.crossMonth > 0 ? (
                          <div
                            className="pm-cost-result-sub is-cross"
                            title="跨月退款记入发生月份并回溯关联原采购单"
                          >
                            跨月退款 {moneyText(refundInfo.crossMonth)}
                          </div>
                        ) : null}
                        {goodsCosts[index] !== null && refundInfo.returnShippingFee > 0 ? (
                          <div className="pm-cost-result-sub is-fee" title="退货运费已摊入该商品成本">
                            含退货运费 {moneyText(refundInfo.returnShippingFee)}
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="is-right">
                      <div className="pm-cost-adjust-cell">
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
            <tfoot>
              <tr className="pm-cost-sum-row">
                <td>合计</td>
                <td>
                  <span className="pm-cost-sum-row__qty">
                    {sumActualQty}
                    {sumReturnedQty > 0 ? (
                      <span className="pm-cost-return-hint">已退 {sumReturnedQty} 件</span>
                    ) : null}
                  </span>
                </td>
                <td>
                  <span className="pm-cost-sum-row__dash">-</span>
                </td>
                <td>
                  <span className="pm-cost-sum-row__dash">-</span>
                </td>
                <td className="is-right">{moneyText(goodsCostTotal)}</td>
                <td className="is-right">
                  {freightSummary.hasWaybill ? (
                    <span className={`pm-cost-sum-row__num${freightShareTotal === 0 ? ' is-zero' : ''}`}>
                      {moneyText(freightShareTotal)}
                    </span>
                  ) : (
                    <span className="pm-cost-sum-row__dash">-</span>
                  )}
                </td>
                <td className="is-right">
                  <span className={`pm-cost-sum-row__num${sumNetCost === 0 ? ' is-zero' : ''}`}>
                    {moneyText(sumNetCost)}
                  </span>
                </td>
                <td className="is-right" title="修正金额合计">
                  <span className={`pm-cost-sum-row__num${adjustmentTotal === 0 ? ' is-zero' : ''}`}>
                    {adjustmentText(adjustmentTotal)}
                  </span>
                </td>
                <td className="pm-cost-op-cell">
                  <span className="pm-cost-sum-row__dash">-</span>
                </td>
              </tr>
            </tfoot>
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
            const returnFeeError = errors[`refund:${refund.id}:returnFee`];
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
            const returnTotalQty = returnedQtyTotal(refund);
            const returnQtyText =
              refund.returnQty !== undefined ? String(refund.returnQty) : String(returnTotalQty);
            const returnPools = form.goods.map((draft) => {
              const key = draft.key;
              const oldQty = Math.floor(Number(refund.returnQtyByGoods?.[key]) || 0);
              const actual = parseQtyNumber(draft.actualQty) ?? 0;
              return { key, available: Math.max(0, actual + oldQty) };
            });
            const returnQtyMax =
              refund.scope === 'order'
                ? returnPools.reduce((sum, item) => sum + item.available, 0)
                : returnPools.find((item) => item.key === refund.goodsKey)?.available ?? 0;
            return (
              <div className="pm-cost-refund-row" key={refund.id}>
                <div className="pm-cost-refund-top">
                  <div className="pm-cost-refund-fields">
                    <div className="pm-cost-refund-field pm-cost-refund-field--scope">
                      <label>退款范围</label>
                      <Select
                        value={refund.scope === 'order' ? 'order' : 'goods'}
                        options={REFUND_SCOPE_OPTIONS}
                        width="100%"
                        disabled={isOnline}
                        onChange={(value) =>
                          updateGoodsRefund(refund.id, { scope: value === 'order' ? 'order' : 'goods' })
                        }
                      />
                    </div>
                    {refund.scope !== 'order' ? (
                      <div className="pm-cost-refund-field pm-cost-refund-field--goods">
                        <label className="pm-required">指定商品</label>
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
                      <label className="pm-required">退款金额</label>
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
                        onBlur={() => {
                          if (!String(refund.amount ?? '').trim()) {
                            updateGoodsRefund(refund.id, { amount: '0.00' });
                          }
                        }}
                      />
                      {amountError ? <div className="pm-field-error">{amountError}</div> : null}
                    </div>
                    <div className="pm-cost-refund-field pm-cost-refund-field--date">
                      <label className="pm-required">发生时间</label>
                      <VirtualDateTimePicker
                        value={refund.happenedAt}
                        onChange={(value) => updateGoodsRefund(refund.id, { happenedAt: value })}
                        ariaLabel="退款发生时间"
                        placeholder="请选择发生时间"
                        error={Boolean(timeError)}
                        disabled={isOnline}
                        minDate={form.purchaseTime}
                      />
                      {timeError ? <div className="pm-field-error">{timeError}</div> : null}
                    </div>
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
                    {refund.returnGoods ? (
                      <div className="pm-cost-refund-field pm-cost-refund-field--return-qty">
                        <label className="pm-required">退货数量</label>
                        <NumberInput
                          compact
                          min={0}
                          max={returnQtyMax}
                          readOnly={isOnline}
                          value={returnQtyText}
                          ariaLabel="退货数量"
                          error={Boolean(returnQtyError)}
                          onChange={(value) => changeGoodsRefundReturnQty(refund.id, value)}
                          onBlur={() => {
                            if (!String(refund.returnQty ?? '').trim()) {
                              updateGoodsRefund(refund.id, { returnQty: '0' });
                            }
                          }}
                        />
                        {returnQtyError ? <div className="pm-field-error">{returnQtyError}</div> : null}
                      </div>
                    ) : null}
                    {refund.returnGoods ? (
                      <div className="pm-cost-refund-field pm-cost-refund-field--return-fee">
                        <label>退货运费</label>
                        <NumberInput
                          compact
                          mode="amount"
                          min={0}
                          unit="RMB"
                          value={
                            refund.returnShippingFee === undefined ||
                            refund.returnShippingFee === null ||
                            String(refund.returnShippingFee).trim() === ''
                              ? '0.00'
                              : String(refund.returnShippingFee)
                          }
                          ariaLabel="退货运费"
                          error={Boolean(returnFeeError)}
                          onChange={(value) => updateGoodsRefund(refund.id, { returnShippingFee: value })}
                        />
                        {returnFeeError ? <div className="pm-field-error">{returnFeeError}</div> : null}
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
                      onClick={() => requestDeleteGoodsRefund(refund.id)}
                    >
                      删除
                    </button>
                  ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pm-cost-waybill-section">
          <div className="pm-cost-waybill-head">
            <div className="pm-cost-waybill-head__left">
              <div className="pm-cost-waybill-title">
                发货与运费
                <QuestionTip text={WAYBILL_ALLOC_TIP} className="pm-cost-waybill-tip" />
              </div>
            </div>
            {!isOnline ? (
              <button
                type="button"
                className="pm-waybill-add-btn pm-cost-refund-add"
                onClick={() => {
                  setNewWaybillOpen(true);
                  setNewShipment({ ...EMPTY_NEW_SHIPMENT });
                  setNewWaybillError('');
                }}
              >
                + 新增发货
              </button>
            ) : null}
          </div>
          {errors['waybill:global'] ? (
            <div className="pm-field-error pm-cost-waybill-global-error">{errors['waybill:global']}</div>
          ) : null}

          {myWaybills.length === 0 ? (
            <div className="pm-waybill-empty-block">
              {unassignedTip}
              <div>{isOnline ? '暂无发货记录。' : '点击右上角「新增发货」维护快递单号、货拉拉/自送信息与采购运费。'}</div>
            </div>
          ) : (
            unassignedTip
          )}

          {myWaybills.map((waybill) => {
            const method = waybillShipMethod(waybill);
            const isExpress = method === 'express';
            const methodLabel = WAYBILL_SHIP_METHOD_LABELS[method];
            const displayLabel = waybillDisplayLabel(waybill);
            const contactRole = contactRoleLabel(method);
            const shared = isSharedWaybill(waybill);
            const locked = isOnline;
            const touchedRecordIds = waybillTouchRecordIds(waybill);
            const recordCount = touchedRecordIds.length;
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
            const sharedLineItems = shared
              ? previewRecords
                  .filter((candidate) => touchedRecordIds.includes(candidate.id))
                  .flatMap((candidate) =>
                    candidate.goods
                      .filter((item) => goodsEffectiveQty(item) > 0)
                      .map((item) => ({ rec: candidate, item })),
                  )
              : [];
            const sharedCoversAll =
              sharedLineItems.length > 0 &&
              sharedLineItems.every(
                ({ rec: candidate, item }) =>
                  lineQtyOfWaybill(waybill, candidate.id, item.key) >= goodsEffectiveQty(item),
              );
            const sharedPositiveLines = (waybill.lines || []).filter((line) => (Number(line.qty) || 0) > 0);
            const sharedQty = sharedPositiveLines.reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
            const sharedGoodsCount = new Set(sharedPositiveLines.map((line) => line.goodsKey)).size;
            const goodsSummary = shared
              ? sharedPositiveLines.length
                ? `${sharedCoversAll ? '全部商品' : `${sharedGoodsCount} 种商品`} · ${sharedQty} 件`
                : '未包含本采购单商品'
              : ownLines.length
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
                    <span className="pm-waybill-no">
                      {isExpress ? `运单 ${waybill.waybillNo || '未填写运单号'}` : displayLabel}
                    </span>
                    {waybill.fromSupplier ? (
                      <span
                        className="pm-waybill-source-tag"
                        title="已自动带出供应商在供应商系统填写的发货信息"
                      >
                        供应商发货
                      </span>
                    ) : null}
                    {shared ? (
                      <button
                        type="button"
                        className="pm-waybill-shared-tag"
                        title="点击查看共享该发货的采购单"
                        aria-haspopup="dialog"
                        aria-expanded={sharedPopover?.waybillId === waybill.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          const rect = event.currentTarget.getBoundingClientRect();
                          setSharedPopover((prev) =>
                            prev?.waybillId === waybill.id
                              ? null
                              : {
                                  waybillId: waybill.id,
                                  left: Math.max(8, Math.min(rect.left, window.innerWidth - 256)),
                                  top: rect.bottom + 6,
                                },
                          );
                        }}
                      >
                        共享发货 · {recordCount} 个采购单合并发货
                        <svg
                          className="pm-waybill-shared-tag__caret"
                          width="12"
                          height="12"
                          viewBox="0 0 12 12"
                          aria-hidden="true"
                        >
                          <path
                            d="M2.5 4.5L6 8l3.5-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    ) : null}
                  </div>
                  {!locked ? (
                    <div className="pm-waybill-head-actions">
                      <button
                        type="button"
                        className="vp-link-btn"
                        onClick={() => setShareFromWaybillId(waybill.id)}
                      >
                        共享发货
                      </button>
                      <button
                        type="button"
                        className="vp-link-btn vp-link-btn--danger"
                        onClick={() => setDeleteWaybillId(waybill.id)}
                      >
                        删除发货
                      </button>
                    </div>
                  ) : null}
                </div>
                {shared ? (
                  <div className="pm-waybill-shared-hint">
                    {isExpress
                      ? '该发货由多个采购单合并发货，运费、退运费与分摊规则在任一采购单修改后对所有共享采购单生效；本采购单包含的商品可调整。'
                      : '该发货由多个采购单合并发货，司机/送货人信息在任一采购单修改后对所有共享采购单生效；本采购单包含的商品可调整。'}
                  </div>
                ) : null}
                {isExpress ? (
                  <div className="pm-waybill-fields">
                    <div className="pm-waybill-field">
                      <label className="pm-required">承运商</label>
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
                          placeholder="请选择发货时间"
                          minDate={form.purchaseTime}
                        />
                      )}
                    </div>
                    <div className="pm-waybill-field">
                      <label className="pm-required">采购运费</label>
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
                ) : (
                  <div className="pm-waybill-fields">
                    <div className="pm-waybill-field">
                      <label>{contactRole}姓名</label>
                      {locked ? (
                        <input
                          className="pt-input pm-cost-readonly-input"
                          value={waybill.contactName || '-'}
                          readOnly
                          aria-label={`${contactRole}姓名`}
                        />
                      ) : (
                        <input
                          className="pt-input"
                          value={waybill.contactName || ''}
                          placeholder={`请输入${contactRole}姓名`}
                          aria-label={`${contactRole}姓名`}
                          onChange={(event) => updateWaybillField(waybill.id, { contactName: event.target.value })}
                        />
                      )}
                    </div>
                    <div className="pm-waybill-field">
                      <label className="pm-required">{contactRole}手机号</label>
                      {locked ? (
                        <input
                          className="pt-input pm-cost-readonly-input"
                          value={waybill.contactPhone || '-'}
                          readOnly
                          aria-label={`${contactRole}手机号`}
                        />
                      ) : (
                        <input
                          className="pt-input"
                          value={waybill.contactPhone || ''}
                          placeholder="请输入手机号"
                          maxLength={11}
                          aria-label={`${contactRole}手机号`}
                          onChange={(event) => updateWaybillField(waybill.id, { contactPhone: event.target.value })}
                        />
                      )}
                    </div>
                    {method === 'lalamove' ? (
                      <div className="pm-waybill-field">
                        <label>车牌号</label>
                        {locked ? (
                          <input
                            className="pt-input pm-cost-readonly-input"
                            value={waybill.plateNo || '-'}
                            readOnly
                            aria-label="车牌号"
                          />
                        ) : (
                          <input
                            className="pt-input"
                            value={waybill.plateNo || ''}
                            placeholder="请输入车牌号"
                            aria-label="车牌号"
                            onChange={(event) => updateWaybillField(waybill.id, { plateNo: event.target.value })}
                          />
                        )}
                      </div>
                    ) : null}
                    <div className="pm-waybill-field">
                      <label>发货时间</label>
                      {locked ? (
                        <input className="pt-input pm-cost-readonly-input" value={waybill.shippedAt || '-'} readOnly aria-label="发货时间" />
                      ) : (
                        <VirtualDateTimePicker
                          value={waybill.shippedAt}
                          onChange={(value) => updateWaybillField(waybill.id, { shippedAt: value })}
                          ariaLabel="发货时间"
                          placeholder="请选择发货时间"
                          minDate={form.purchaseTime}
                        />
                      )}
                    </div>
                  </div>
                )}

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
                  {isExpress ? (
                    <div className="pm-waybill-meta-item">
                      <span className="pm-waybill-meta-label">分摊</span>
                      <span>
                        {manualAdjusted
                          ? '已手动调整'
                          : waybill.rule === 'ratio'
                            ? '按商品成本金额比例'
                            : '按采购数量比例'}
                      </span>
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
                  ) : null}
                </div>

                {isExpress ? (
                  <div className="pm-waybill-refunds">
                    <div className="pm-waybill-refunds-head">
                      <span className="pm-waybill-refunds-title">退运费</span>
                      <button
                        type="button"
                        className="pm-waybill-add-refund"
                        onClick={() => addWaybillRefund(waybill.id)}
                      >
                        + 添加退运费
                      </button>
                    </div>
                    {waybill.refunds.length ? (
                      waybill.refunds.map((refund) => {
                        const refundInfo = refundPeriodInfo(refund, waybill, previewRecords);
                        return (
                          <div className="pm-waybill-refund-row" key={refund.id}>
                            <div className="pm-waybill-refund-date">
                              <VirtualDateTimePicker
                                value={refund.happenedAt}
                                onChange={(value) =>
                                  updateWaybillRefund(waybill.id, refund.id, { happenedAt: value })
                                }
                                ariaLabel="退运费发生时间"
                                placeholder="请选择发生时间"
                              />
                            </div>
                            <div className="pm-waybill-refund-amount">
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
                            </div>
                            <span
                              className={`pm-waybill-refund-tag${refundInfo.crossMonth ? ' is-after' : ''}`}
                              title={refundInfo.hint}
                            >
                              {refundInfo.hint || '请填写发生时间'}
                            </span>
                            <button
                              type="button"
                              className="import-error-delete"
                              onClick={() => removeWaybillRefund(waybill.id, refund.id)}
                            >
                              删除
                            </button>
                          </div>
                        );
                      })
                    ) : (
                      <div className="pm-waybill-refunds-empty">暂无退运费记录</div>
                    )}
                  </div>
                ) : null}
                {waybillError ? <div className="pm-field-error pm-waybill-error">{waybillError}</div> : null}
              </div>
            );
          })}
        </div>
      </Modal>

      {newWaybillOpen ? (
        <NewShipmentDialog
          draft={newShipment}
          error={newWaybillError}
          minDate={form.purchaseTime}
          onChange={(patch) => {
            setNewShipment((prev) => ({ ...prev, ...patch }));
            setNewWaybillError('');
          }}
          onSubmit={handleSubmitNewWaybill}
          onCancel={() => {
            closeNewShipmentDialog();
            setShareConfirm(null);
          }}
        />
      ) : null}

      {shareConfirm ? (
        <ShareWaybillConfirmDialog
          label={shareConfirm.label}
          shipMethod={shareConfirm.method}
          orderNos={shareConfirm.orderNos}
          existing={waybillDrafts.find((waybill) => waybill.id === shareConfirm.waybillId)}
          incoming={newShipment}
          onCancel={() => setShareConfirm(null)}
          onConfirm={handleConfirmShareWaybill}
        />
      ) : null}

      {compositionWaybill ? (
        <WaybillCompositionDialog
          label={waybillDisplayLabel(compositionWaybill)}
          shipMethod={waybillShipMethod(compositionWaybill)}
          shared={isSharedWaybill(compositionWaybill)}
          items={compositionItems}
          onConfirm={(qtyByLine) => {
            applyWaybillComposition(compositionWaybill.id, qtyByLine);
            setCompositionWaybillId(null);
          }}
          onClose={() => setCompositionWaybillId(null)}
        />
      ) : null}

      {shareFromWaybill ? (
        <ShareFromWaybillDialog
          waybill={shareFromWaybill}
          records={previewRecords}
          waybills={waybillDrafts}
          currentRecordId={record.id}
          supplier={shareFromWaybill.supplier || supplierName}
          onCancel={() => setShareFromWaybillId(null)}
          onConfirm={(shares) => applyShareFromWaybill(shareFromWaybill.id, shares)}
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
          title="删除发货"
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
            {(() => {
              const target = waybillDrafts.find((waybill) => waybill.id === deleteWaybillId);
              if (!target) return '';
              const touchedCount = waybillTouchRecordIds(target).length;
              const sharedTip =
                touchedCount > 1 ? `该发货与 ${touchedCount} 个采购单合并发货，删除后将同时从这 ${touchedCount} 个采购单中移除。` : '';
              if (waybillShipMethod(target) === 'express') {
                return `确定删除运单「${target.waybillNo || '-'}」吗？${sharedTip}删除后其运费、退运费与分摊结果将一并移除，包含的商品将恢复为未维护发货信息。`;
              }
              return `确定删除这次发货（${waybillDisplayLabel(target)}）吗？${sharedTip}删除后其包含的商品将恢复为未维护发货信息。`;
            })()}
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

      {deleteRefundId ? (
        <Modal
          title="删除退款"
          width={440}
          top="24vh"
          className="pt-row-delete-modal"
          onClose={() => setDeleteRefundId(null)}
          footer={
            <div>
              <Btn onClick={() => setDeleteRefundId(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmDeleteGoodsRefund}>确定删除</Btn>
            </div>
          }
        >
          <div className="pt-row-delete-tip">
            {(() => {
              const target = refundDrafts.find((refund) => refund.id === deleteRefundId);
              if (!target) return '';
              const amountText = String(target.amount ?? '').trim()
                ? moneyText(Number(target.amount))
                : '-';
              let scopeText = '整单退款';
              if (target.scope !== 'order') {
                const meta = target.goodsKey ? goodsMetaByKey.get(target.goodsKey) : undefined;
                const name = meta ? meta.title || meta.productCode || '' : '';
                scopeText = name ? `指定商品：${name}` : '指定商品';
              }
              const returnTip = target.returnGoods ? '，退货数量同步恢复' : '';
              return `确定删除这笔商品退款（${scopeText}，退款金额 ${amountText}）吗？删除后该笔退款金额将不再计入本采购单商品成本${returnTip}。`;
            })()}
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

      {sharedPopover
        ? (() => {
            const popoverWaybill = waybillDrafts.find((waybill) => waybill.id === sharedPopover.waybillId);
            if (!popoverWaybill) return null;
            const sharedList = waybillTouchRecordIds(popoverWaybill)
              .map((id) => records.find((candidate) => candidate.id === id))
              .filter((candidate): candidate is PurchaseRecord => Boolean(candidate));
            return createPortal(
              <div
                className="pm-waybill-shared-popover"
                role="dialog"
                aria-label="共享该发货的采购单"
                style={{ left: sharedPopover.left, top: sharedPopover.top }}
              >
                <div className="pm-waybill-shared-popover__title">共享该发货的采购单</div>
                {sharedList.map((candidate) => (
                  <button
                    type="button"
                    key={candidate.id}
                    className={`pm-waybill-shared-popover__item${candidate.id === record.id ? ' is-current' : ''}`}
                    title={`${candidate.orderNo || '-'}${candidate.suppliers?.[0] ? ` · ${candidate.suppliers[0]}` : ''}`}
                    onClick={() => {
                      setSharedPopover(null);
                      if (candidate.id !== record.id) onOpenRecord?.(candidate.id, cloneWaybills(waybillDrafts));
                    }}
                  >
                    <span className="pm-waybill-shared-popover__no">{candidate.orderNo || '-'}</span>
                    {candidate.id === record.id ? (
                      <span className="pm-waybill-shared-popover__current">当前采购单</span>
                    ) : (
                      <span className="pm-waybill-shared-popover__go">查看详情 ›</span>
                    )}
                  </button>
                ))}
              </div>,
              document.body,
            );
          })()
        : null}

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
