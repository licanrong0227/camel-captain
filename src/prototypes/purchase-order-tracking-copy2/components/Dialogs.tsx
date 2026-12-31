import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'animejs';
import { Select, type SelectOption } from './Select';
import { ExclaimTip } from './ExclaimTip';
import { COST_TEMPLATE_HEADERS, downloadCostTemplate } from './costTemplate';
import { PURCHASE_ACCOUNTS, PURCHASE_PLATFORMS, SYSTEM_SUPPLIERS } from './purchasePlatforms';
import ordersJson from '../data/orders.json';

/* ---------- 基础弹窗外壳 ---------- */
interface ModalProps {
  title?: React.ReactNode;
  width?: number;
  top?: string;
  className?: string;
  onClose?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerExtra?: React.ReactNode;
  showHeader?: boolean;
  animated?: boolean;
  closing?: boolean;
  onClosed?: () => void;
}

export function Modal({
  title,
  width = 640,
  top = '15vh',
  className = '',
  onClose,
  children,
  footer,
  headerExtra,
  showHeader = true,
  animated = false,
  closing = false,
  onClosed,
}: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;

  useEffect(() => {
    if (!animated || closing) return;
    const overlay = overlayRef.current;
    const panel = panelRef.current;
    if (!overlay || !panel) return;
    const overlayAnim = animate(overlay, { opacity: [0, 1], duration: 220, ease: 'outQuad' });
    const panelAnim = animate(panel, {
      opacity: [0, 1],
      translateY: [-18, 0],
      scale: [0.96, 1],
      duration: 320,
      ease: 'outCubic',
    });
    return () => {
      overlayAnim.revert();
      panelAnim.revert();
    };
  }, [animated]);

  useEffect(() => {
    if (!animated || !closing) return;
    const overlay = overlayRef.current;
    const panel = panelRef.current;
    if (!overlay || !panel) return;
    let cancelled = false;
    const overlayAnim = animate(overlay, { opacity: [1, 0], duration: 180, ease: 'inQuad' });
    const panelAnim = animate(panel, {
      opacity: [1, 0],
      translateY: [0, 12],
      scale: [1, 0.96],
      duration: 180,
      ease: 'inQuad',
      onComplete: () => {
        if (!cancelled) onClosedRef.current?.();
      },
    });
    return () => {
      cancelled = true;
      overlayAnim.revert();
      panelAnim.revert();
    };
  }, [animated, closing]);

  return (
    <div
      ref={overlayRef}
      className="pt-modal-overlay"
      style={{ paddingTop: top, ...(animated && !closing ? { opacity: 0 } : null) }}
    >
      <div
        ref={panelRef}
        className={`pt-modal ${className}`}
        style={{
          width,
          ...(animated && !closing ? { opacity: 0, transform: 'translateY(-18px) scale(0.96)' } : null),
        }}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : '弹窗'}
      >
        {showHeader ? (
          <div className="pt-modal-header">
            <span className="pt-modal-title">{title}</span>
            {headerExtra}
            {onClose ? (
              <button type="button" className="pt-modal-close" aria-label="Close" onClick={onClose}>
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="pt-modal-body">{children}</div>
        {footer ? <div className="pt-modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

/* ---------- 通用按钮 ---------- */
export function Btn({
  children,
  type = 'default',
  onClick,
  loading = false,
  disabled = false,
  className = '',
  icon,
}: {
  children: React.ReactNode;
  type?: 'primary' | 'default' | 'orange-outline' | 'ghost' | 'ghost-success';
  onClick?: (event: React.MouseEvent) => void;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`pt-btn pt-btn--${type}${loading ? ' is-loading' : ''}${disabled ? ' is-disabled' : ''} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {loading ? <span className="pt-btn-spinner" aria-hidden="true" /> : icon}
      <span>{children}</span>
    </button>
  );
}

/* ---------- 编辑采购信息 ---------- */
export interface AmountAdjustment {
  name: string;
  mode: 'add' | 'minus';
  value: number;
}

export interface EditSubmitPayload {
  id: number;
  platformCode: string;
  platformName: string;
  buyerAccount: string;
  platformOrderNo: string;
  purchaseAccountId: number | '';
  purchaseAccountName: string;
  purchaseQty: number;
  unitPrice: number;
  orderAmount: number;
  goodsCost: number;
  shippingFee: number;
  refundAmount: number;
  shippingRefund: number;
  shippingNo: string;
  remark: string;
  adjustments: AmountAdjustment[];
  onlineSynced: boolean;
}

export interface EditProductSource {
  id?: number;
  code: string;
  name: string;
}

export interface EditAccount {
  id: number;
  name: string;
  platformUserName: string;
}

export interface EditLog {
  createdAt: string;
  actionText: string;
  operateName: string;
  content: string;
}

export interface OnlineSyncData {
  unitPrice: number;
  purchaseQty: number;
  shippingFee: number;
  refundAmount: number;
  shippingRefund: number;
}

export interface EditDialogData {
  id: number;
  purchaseOrderNo?: string;
  supplierName: string;
  statusText?: string;
  supplyStatus?: number | string;
  platformCode: string;
  platformName: string;
  platformOrderNo: string;
  buyerAccount: string;
  purchaseAccountId: number | '';
  purchaseAccountName: string;
  unitPrice?: number | string;
  orderAmount: number | string;
  goodsCost: number | string;
  shippingFee: number | string;
  refundAmount: number | string;
  shippingRefund: number | string;
  adjustments?: AmountAdjustment[];
  onlineSynced?: boolean;
  onlineSyncData?: OnlineSyncData;
  shippingNo: string;
  remark: string;
  purchaseQty: number | string;
  productImage: string;
  productTitle: string;
  saleItemSku: string;
  saleOrderNo: string;
  lastPurchasePrice?: number | null;
  costSnapshot?: {
    goodsCost: number;
    shippingFee: number;
    refundAmount: number;
    shippingRefund: number;
    adjustmentNet: number;
    total: number;
  };
}

const ADJUST_MODE_OPTIONS: SelectOption[] = [
  { label: '加', value: 'add' },
  { label: '减', value: 'minus' },
];

type FormulaFieldKey = 'unitPrice' | 'purchaseQty' | 'goodsCost' | 'shippingFee' | 'refundAmount' | 'shippingRefund';

const FORMULA_FIELD_META: Record<FormulaFieldKey, { title: string; label: string; unit?: string; integer?: boolean }> = {
  unitPrice: { title: '编辑商品单价', label: '商品单价', unit: 'RMB' },
  purchaseQty: { title: '编辑下单数量', label: '下单数量', integer: true },
  goodsCost: { title: '编辑商品成本', label: '商品成本', unit: 'RMB' },
  shippingFee: { title: '编辑采购运费', label: '采购运费', unit: 'RMB' },
  refundAmount: { title: '编辑退款金额', label: '退款金额', unit: 'RMB' },
  shippingRefund: { title: '编辑运费退费', label: '运费退费', unit: 'RMB' },
};

const round2 = (value: number) => Math.round(value * 100) / 100;
const formatMoney = (value: number) => round2(value).toFixed(2);

export function filterAmountInput(raw: any): string {
  let text = String(raw === null || raw === undefined ? '' : raw).replace(/[^\d.]/g, '');
  const dot = text.indexOf('.');
  if (dot !== -1) {
    text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  }
  if (text.startsWith('.')) text = `0${text}`;
  return text;
}

function statusTagTone(statusText: string): string {
  const map: Record<string, string> = {
    待确认: 'warn',
    待发货: 'orange',
    运输中: 'blue',
    已签收待入库: 'blue',
    已入库: 'success',
    已出库: 'success',
    已拒绝: 'danger',
    已作废: 'gray',
  };
  return map[statusText] || 'gray';
}

function formatTime(value: any): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function relativeTime(value: any): string {
  if (!value) return '';
  const diff = Date.now() - new Date(value).getTime();
  if (Number.isNaN(diff)) return '';
  const hours = Math.max(0, Math.floor(diff / 3600000));
  const days = Math.floor(diff / 86400000);
  return hours < 24 ? `${hours}小时前` : `${days}天前`;
}

export function EditDialog({
  data,
  productSources,
  purchaseAccountList,
  buildLogs,
  onClose,
  onSubmit,
  onCopy,
  onNotify,
  onMaintainCost,
}: {
  data: EditDialogData;
  productSources: EditProductSource[];
  purchaseAccountList: EditAccount[];
  buildLogs: (data: EditDialogData) => EditLog[];
  onClose: () => void;
  onSubmit: (payload: EditSubmitPayload) => void;
  onCopy: (value: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info', text: string) => void;
  onMaintainCost?: (orderNo: string) => void;
}) {
  const [tab, setTab] = useState<'basic' | 'log'>('basic');
  const platformCode = data.platformCode;
  const [buyerAccount, setBuyerAccount] = useState(data.buyerAccount);
  const [platformOrderNo] = useState(data.platformOrderNo);
  const [purchaseAccountId, setPurchaseAccountId] = useState<number | ''>(data.purchaseAccountId);
  const [purchaseQty, setPurchaseQty] = useState(String(data.purchaseQty === null || data.purchaseQty === undefined ? '' : data.purchaseQty));
  const initialUnitPrice = (() => {
    if (data.unitPrice !== undefined && data.unitPrice !== null && data.unitPrice !== '') return String(data.unitPrice);
    const qty = Number(data.purchaseQty) || 0;
    const goods = data.goodsCost === '' ? NaN : Number(data.goodsCost);
    if (qty > 0 && Number.isFinite(goods) && goods > 0) return String(round2(goods / qty));
    const total = data.orderAmount === '' ? NaN : Number(data.orderAmount);
    if (qty > 0 && Number.isFinite(total) && total > 0) return String(round2(total / qty));
    return '';
  })();
  const [unitPrice, setUnitPrice] = useState(initialUnitPrice);
  const [goodsCost, setGoodsCost] = useState(() => {
    if (data.goodsCost !== undefined && data.goodsCost !== null && data.goodsCost !== '') return String(data.goodsCost);
    const qty = Number(data.purchaseQty) || 0;
    if (qty > 0 && initialUnitPrice !== '') return String(round2(Number(initialUnitPrice) * qty));
    return '';
  });
  const [shippingFee, setShippingFee] = useState(String(data.shippingFee === null || data.shippingFee === undefined ? '' : data.shippingFee));
  const [refundAmount, setRefundAmount] = useState(String(data.refundAmount === null || data.refundAmount === undefined ? '' : data.refundAmount));
  const [shippingRefund, setShippingRefund] = useState(String(data.shippingRefund === null || data.shippingRefund === undefined ? '' : data.shippingRefund));
  const [adjustments, setAdjustments] = useState<Array<{ name: string; mode: 'add' | 'minus'; value: string }>>(() =>
    data.adjustments && data.adjustments.length
      ? data.adjustments.map((item) => ({ name: item.name || '', mode: item.mode === 'minus' ? 'minus' : 'add', value: String(item.value === null || item.value === undefined ? '' : item.value) }))
      : [{ name: '', mode: 'add', value: '' }],
  );
  const [shippingNo] = useState(data.shippingNo || '');
  const [remark, setRemark] = useState(data.remark || '');
  const [logs, setLogs] = useState<EditLog[] | null>(null);
  const [fieldEdit, setFieldEdit] = useState<{ key: FormulaFieldKey; value: string } | null>(null);
  const [adjustEdit, setAdjustEdit] = useState<Array<{ name: string; mode: 'add' | 'minus'; value: string }> | null>(null);
  const [onlineSynced, setOnlineSynced] = useState(() => {
    const offline = data.platformCode === 'offline' || data.platformName === '线下采购';
    return !offline && data.onlineSynced === true;
  });
  const [syncing, setSyncing] = useState(false);
  const syncTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (tab === 'log' && logs === null) setLogs(buildLogs(data));
  }, [tab, logs, data, buildLogs]);

  const accountOptions: SelectOption[] = purchaseAccountList.map((a) => ({ label: a.platformUserName, value: a.id }));
  const selectedSource = productSources.find((s) => s.code === platformCode);
  const platformName = selectedSource ? selectedSource.name : data.platformName;
  const isOffline = platformCode === 'offline' || platformName === '线下采购';
  const qtyLocked = data.statusText !== '待确认';
  const PENDING_FIELD = '待同步';
  const PENDING_RESULT = '待计算';
  const isPending = (_raw: string) => false;
  const qtyNumber = Number(purchaseQty) || 0;
  const unitPriceNumber = Number(unitPrice) || 0;
  const goodsCostValue = round2(Number(goodsCost) || 0);
  const shippingFeeNumber = Number(shippingFee) || 0;
  const refundAmountNumber = Number(refundAmount) || 0;
  const shippingRefundNumber = Number(shippingRefund) || 0;
  const adjustmentNet = round2(
    adjustments.reduce((sum, item) => {
      const amount = Number(item.value) || 0;
      return sum + (item.mode === 'minus' ? -amount : amount);
    }, 0),
  );
  const totalAmountValue = round2(
    goodsCostValue + shippingFeeNumber - refundAmountNumber + shippingRefundNumber + adjustmentNet,
  );
  const readonlyCost = data.costSnapshot || {
    goodsCost: goodsCostValue,
    shippingFee: shippingFeeNumber,
    refundAmount: refundAmountNumber,
    shippingRefund: shippingRefundNumber,
    adjustmentNet,
    total: totalAmountValue,
  };
  const hasAmountInput =
    [unitPrice, purchaseQty, goodsCost, shippingFee, refundAmount, shippingRefund].some((value) => value !== '') ||
    adjustments.some((item) => Number(item.value) > 0);
  const moneyText = (raw: string, value: number) => {
    if (isPending(raw)) return PENDING_FIELD;
    return raw === '' ? '¥ 0.00' : `¥ ${formatMoney(value)}`;
  };
  const qtyDisplay = isPending(purchaseQty) ? PENDING_FIELD : purchaseQty === '' ? '-' : purchaseQty;
  const adjustmentOperator = adjustmentNet < 0 ? '−' : '+';

  const openFieldEdit = (key: FormulaFieldKey) => {
    if (!isOffline) return;
    if (key === 'purchaseQty' && qtyLocked) return;
    const current =
      key === 'unitPrice'
        ? unitPrice
        : key === 'purchaseQty'
          ? purchaseQty
          : key === 'goodsCost'
            ? goodsCost
            : key === 'shippingFee'
              ? shippingFee
              : key === 'refundAmount'
                ? refundAmount
                : shippingRefund;
    setFieldEdit({ key, value: current });
  };

  const confirmFieldEdit = () => {
    if (!fieldEdit) return;
    const meta = FORMULA_FIELD_META[fieldEdit.key];
    let value = fieldEdit.value.trim();
    if (!meta.integer && value.endsWith('.')) value = value.slice(0, -1);
    if (fieldEdit.key === 'unitPrice') {
      setUnitPrice(value);
      setGoodsCost(purchaseQty === '' || value === '' ? '' : String(round2((Number(value) || 0) * (Number(purchaseQty) || 0))));
    } else if (fieldEdit.key === 'purchaseQty') {
      setPurchaseQty(value);
      setGoodsCost(unitPrice === '' || value === '' ? '' : String(round2((Number(unitPrice) || 0) * (Number(value) || 0))));
    } else if (fieldEdit.key === 'goodsCost') {
      setGoodsCost(value);
      if (value === '') setUnitPrice('');
      else if (qtyNumber > 0) setUnitPrice(String(round2((Number(value) || 0) / qtyNumber)));
    } else if (fieldEdit.key === 'shippingFee') {
      setShippingFee(value);
      onNotify?.('info', '保存后，相同国内运单号的采购运费会同步更新');
    } else if (fieldEdit.key === 'refundAmount') setRefundAmount(value);
    else setShippingRefund(value);
    setFieldEdit(null);
  };

  const stepFieldValue = (delta: number) => {
    setFieldEdit((prev) => {
      if (!prev) return prev;
      const meta = FORMULA_FIELD_META[prev.key];
      const raw = Math.max(0, (Number(prev.value) || 0) + delta);
      return { ...prev, value: String(meta.integer ? Math.round(raw) : round2(raw)) };
    });
  };

  const openAdjustEdit = () => {
    setAdjustEdit(
      adjustments.length
        ? adjustments.map((item) => ({ ...item }))
        : [{ name: '', mode: 'add', value: '' }],
    );
  };

  const stepAdjustValue = (index: number, delta: number) => {
    setAdjustEdit((prev) =>
      (prev || []).map((row, i) => {
        if (i !== index) return row;
        const next = Math.max(0, round2((Number(row.value) || 0) + delta));
        return { ...row, value: String(next) };
      }),
    );
  };

  const handleOnlineSync = () => {
    if (isOffline || syncing) return;
    setSyncing(true);
    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    syncTimer.current = window.setTimeout(() => {
      const mock = data.onlineSyncData;
      if (mock) {
        setUnitPrice(String(mock.unitPrice));
        setPurchaseQty(String(mock.purchaseQty));
        setGoodsCost(String(round2(mock.unitPrice * mock.purchaseQty)));
        setShippingFee(String(mock.shippingFee));
        setRefundAmount(String(mock.refundAmount));
        setShippingRefund(String(mock.shippingRefund));
      }
      setOnlineSynced(true);
      setSyncing(false);
      onNotify?.('success', '同步成功');
    }, 600);
  };

  const commitAdjustEdit = () => {
    if (!adjustEdit) return;
    setAdjustments(
      adjustEdit.map((row) => ({
        ...row,
        value: row.value.endsWith('.') ? row.value.slice(0, -1) : row.value,
      })),
    );
    setAdjustEdit(null);
  };

  const submit = () => {
    const source = productSources.find((s) => s.code === platformCode);
    const account = purchaseAccountList.find((a) => String(a.id) === String(purchaseAccountId));
    const cleanedAdjustments: AmountAdjustment[] = adjustments
      .map((item) => ({
        name: item.name.trim(),
        mode: item.mode,
        value: Number(item.value) || 0,
      }))
      .filter((item) => item.name || item.value);
    onSubmit({
      id: data.id,
      platformCode,
      platformName: source ? source.name : data.platformName,
      buyerAccount: String(buyerAccount || '').trim(),
      platformOrderNo: String(platformOrderNo || '').trim(),
      purchaseAccountId: purchaseAccountId === '' ? '' : Number(purchaseAccountId),
      purchaseAccountName: account ? account.platformUserName : '',
      purchaseQty: Number(purchaseQty) || 0,
      unitPrice: Number(unitPrice) || 0,
      orderAmount: totalAmountValue,
      goodsCost: goodsCostValue,
      shippingFee: shippingFeeNumber,
      refundAmount: refundAmountNumber,
      shippingRefund: shippingRefundNumber,
      shippingNo: String(shippingNo || '').trim(),
      remark: String(remark || '').trim(),
      adjustments: cleanedAdjustments,
      onlineSynced: isOffline ? false : onlineSynced,
    });
  };

  const goodsCostKnown = isOffline ? unitPrice !== '' || purchaseQty !== '' || goodsCost !== '' : unitPrice !== '';
  const goodsPending = !isOffline && (isPending(unitPrice) || isPending(purchaseQty));
  const totalPending =
    !isOffline &&
    (goodsPending || isPending(shippingFee) || isPending(refundAmount) || isPending(shippingRefund));
  const goodsCostDisplay = goodsPending
    ? PENDING_RESULT
    : goodsCostKnown
      ? `¥ ${formatMoney(goodsCostValue)}`
      : '¥ 0.00';
  const totalDisplay = totalPending
    ? PENDING_RESULT
    : goodsCostKnown && hasAmountInput
      ? `¥ ${formatMoney(totalAmountValue)}`
      : '¥ 0.00';
  const adjustmentDisplay = `¥ ${formatMoney(Math.abs(adjustmentNet))}`;
  const adjustEditNet = round2(
    (adjustEdit || []).reduce(
      (sum, item) => sum + (item.mode === 'minus' ? -(Number(item.value) || 0) : Number(item.value) || 0),
      0,
    ),
  );
  const adjustEditTotalText =
    adjustEditNet === 0 ? '¥ 0.00' : `${adjustEditNet > 0 ? '+' : '−'} ¥ ${formatMoney(Math.abs(adjustEditNet))}`;

  const renderEditPencil = (
    _editLabel: string,
    _onEdit: () => void,
    _availableOnOnline = false,
    _disabled = false,
    _disabledTip = '',
  ): null => null;

  const renderFormulaPart = (
    label: string,
    display: string,
    options?: {
      onEdit?: () => void;
      editLabel?: string;
      fixed?: boolean;
      editOnline?: boolean;
      editDisabled?: boolean;
      editDisabledTip?: string;
      hint?: string;
      annotationId?: string;
      labelTip?: string;
    },
  ) => (
    <div className={`pr-formula-part${options?.fixed ? ' pr-formula-part--fixed' : ''}`} data-annotation-id={options?.annotationId}>
      <div className="pr-formula-part-label">
        {label}
        {options?.labelTip ? <ExclaimTip text={options.labelTip} /> : null}
      </div>
      <div className="pr-formula-part-row">
        <span className="pr-formula-part-value">{display}</span>
        {options?.onEdit
          ? renderEditPencil(
              options.editLabel || label,
              options.onEdit,
              options.editOnline,
              options.editDisabled,
              options.editDisabledTip,
            )
          : null}
      </div>
      {options?.hint ? <div className="pr-formula-part-hint">{options.hint}</div> : null}
    </div>
  );

  return (
    <>
      <Modal
        title="编辑采购信息"
        width={960}
        top="15vh"
        className="pt-edit-modal"
        onClose={onClose}
        footer={
          <div className="pt-edit-footer">
            <Btn type="orange-outline" onClick={onClose}>取消</Btn>
            <Btn type="primary" onClick={submit}>确定</Btn>
          </div>
      }
    >
      <div className="edit-dialog-body no-copy">
        <div className="edit-product-header">
          <div className="edit-product-img">
            {data.productImage ? (
              <img src={data.productImage} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="pt-img-placeholder" />
            )}
          </div>
          <div className="edit-product-meta">
            <div className="edit-product-title" title={data.productTitle}>{data.productTitle || '-'}</div>
            <div className="edit-product-attrs">
              <span>平台SKU编码：<em>{data.saleItemSku || '-'}</em></span>
              <span>平台订单号：<em>{data.saleOrderNo || '-'}</em></span>
              <span>供应商名称：<em>{data.supplierName || '-'}</em></span>
              {data.statusText ? (
                <div className="edit-attr-status-line">
                  <span className={`pt-status-tag edit-attr-status-tag pt-status-tag--${statusTagTone(data.statusText)}`}>
                    {data.statusText}
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="edit-dialog-tabs">
          <div
            className={`edit-dialog-tab-item${tab === 'basic' ? ' active' : ''}`}
            onClick={() => setTab('basic')}
          >
            基础信息
          </div>
          <div
            className={`edit-dialog-tab-item${tab === 'log' ? ' active' : ''}`}
            data-annotation-id="cost-change-logs"
            onClick={() => {
              setTab('log');
              if (logs === null) setLogs(buildLogs(data));
            }}
          >
            操作日志
          </div>
        </div>

        <div className="edit-dialog-main">
          {tab === 'basic' ? (
            <div className="edit-basic-wrap">
              <div className="edit-section-card">
                <div className="edit-section-title">采购信息</div>
                <div className="pt-form-grid">
                  <div className="pt-form-item pt-form-item--label-left">
                    <label>采购单号</label>
                    <div className="pt-form-control">
                      <button
                        type="button"
                        className={`pt-copy-pill${platformOrderNo ? '' : ' is-empty'}`}
                        disabled={!platformOrderNo}
                        title={platformOrderNo ? '点击复制' : ''}
                        onClick={() => {
                          if (platformOrderNo) onCopy(platformOrderNo);
                        }}
                      >
                        <span className="pt-copy-pill__text">{platformOrderNo || '-'}</span>
                        <svg
                          className="pt-copy-pill__icon"
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="pt-form-item">
                    <label>采购渠道</label>
                    <div className="pt-form-control">
                      <input className="pt-input" readOnly value={platformName || '-'} aria-label="采购渠道" />
                    </div>
                  </div>
                  <div className="pt-form-item">
                    <label>国内运单号</label>
                    <div className="pt-form-control">
                      <input className="pt-input" readOnly value={shippingNo || '-'} aria-label="国内运单号" />
                    </div>
                  </div>
                  <div className="pt-form-item pt-form-item--label-left">
                    <label>采购数量</label>
                    <div className="pt-form-control">
                      <input className="pt-input" readOnly value={data.purchaseQty === null || data.purchaseQty === undefined || data.purchaseQty === '' ? '-' : String(data.purchaseQty)} aria-label="采购数量" />
                    </div>
                  </div>
                  {isOffline ? null : (
                    <>
                      <div className="pt-form-item">
                        <label>买手号</label>
                        <div className="pt-form-control">
                          <input
                            className="pt-input"
                            placeholder="请输入"
                            value={buyerAccount}
                            onChange={(event) => setBuyerAccount(event.target.value)}
                          />
                        </div>
                      </div>
                      <div className="pt-form-item">
                        <label>采购账号</label>
                        <div className="pt-form-control">
                          <Select
                            value={purchaseAccountId}
                            options={accountOptions}
                            placeholder="请选择"
                            width="100%"
                            clearable
                            filterable
                            onChange={(v) => setPurchaseAccountId(v === '' ? '' : Number(v))}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="edit-section-card">
                <div className="pr-section-head">
                  <div className="edit-section-title">金额与单号</div>
                </div>
                <div className="pr-cost-formula">
                  <div className="pr-cost-readonly-item pr-cost-readonly-item--total pr-cost-formula__total">
                    <div className="pr-cost-readonly-item__label">采购总额（RMB）</div>
                    <div className="pr-cost-readonly-item__value">¥ {formatMoney(readonlyCost.total)}</div>
                  </div>
                  <span className="pr-cost-formula__eq">=</span>
                  <div className="pr-cost-formula__group">
                    <div className="pr-cost-readonly-item pr-cost-formula__card">
                      <div className="pr-cost-readonly-item__label">商品成本（RMB）</div>
                      <div className="pr-cost-readonly-item__value">¥ {formatMoney(readonlyCost.goodsCost)}</div>
                    </div>
                    <span className="pr-cost-formula__op">+</span>
                    <div className="pr-cost-readonly-item pr-cost-formula__card">
                      <div className="pr-cost-readonly-item__label">
                        采购运费（RMB）
                        <ExclaimTip text="按运单分摊后的采购侧运费份额（不含国际运费）" />
                      </div>
                      <div className="pr-cost-readonly-item__value">¥ {formatMoney(readonlyCost.shippingFee)}</div>
                    </div>
                    <span className={"pr-cost-formula__op" + (readonlyCost.refundAmount ? " is-deduction" : "")}>−</span>
                    <div className="pr-cost-readonly-item pr-cost-formula__card">
                      <div className="pr-cost-readonly-item__label">退款金额（RMB）</div>
                      <div className={"pr-cost-readonly-item__value" + (readonlyCost.refundAmount ? " is-deduction" : "")}>¥ {formatMoney(readonlyCost.refundAmount)}</div>
                    </div>
                    <span className="pr-cost-formula__op">+</span>
                    <div className="pr-cost-readonly-item pr-cost-formula__card">
                      <div className="pr-cost-readonly-item__label">运费退费（RMB）</div>
                      <div className="pr-cost-readonly-item__value">¥ {formatMoney(readonlyCost.shippingRefund)}</div>
                    </div>
                    <span className={"pr-cost-formula__op" + (readonlyCost.adjustmentNet < 0 ? " is-deduction" : "")}>{readonlyCost.adjustmentNet < 0 ? '−' : '+'}</span>
                    <div className="pr-cost-readonly-item pr-cost-formula__card">
                      <div className="pr-cost-readonly-item__label">修正金额（RMB）</div>
                      <div className={"pr-cost-readonly-item__value" + (readonlyCost.adjustmentNet < 0 ? " is-deduction" : "")}>¥ {formatMoney(Math.abs(readonlyCost.adjustmentNet))}</div>
                    </div>
                  </div>
                </div>
                <div className="pr-formula-meta">
                  <div className="pt-form-item">
                    <label>备注</label>
                    <div className="pt-form-control">
                      <input
                        className="pt-input"
                        placeholder="请输入"
                        value={remark}
                        onChange={(event) => setRemark(event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="edit-log-wrap">
              <div className="edit-log-timeline">
                {(logs || []).map((log, index) => (
                  <div className="edit-log-item" key={index}>
                    <div className="edit-log-time">
                      <div>{formatTime(log.createdAt)}</div>
                      <div className="edit-log-relative">{relativeTime(log.createdAt)}</div>
                    </div>
                    <div className={`edit-log-axis${index === (logs || []).length - 1 ? ' is-last' : ''}`}>
                      <span className={`edit-log-dot${index === 0 ? ' is-first' : ''}`} />
                    </div>
                    <div className="edit-log-card">
                      <div className="edit-log-card__head">
                        <span className="edit-log-action">{log.actionText || '-'}</span>
                        <span className="edit-log-operator">{log.operateName || '-'}</span>
                      </div>
                      <div className="edit-log-card__body">{log.content || '-'}</div>
                    </div>
                  </div>
                ))}
                {(logs || []).length === 0 ? <div className="log-empty">暂无日志记录</div> : null}
              </div>
            </div>
          )}
        </div>
      </div>
      </Modal>
      {fieldEdit ? (
        <div
          className="pt-sub-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setFieldEdit(null);
          }}
        >
          <div
            className="pt-sub-modal"
            role="dialog"
            aria-modal="true"
            aria-label={FORMULA_FIELD_META[fieldEdit.key].title}
          >
            <div className="pt-sub-header">
              <span className="pt-sub-title">{FORMULA_FIELD_META[fieldEdit.key].title}</span>
              <button
                type="button"
                className="pt-sub-close"
                aria-label="Close"
                onClick={() => setFieldEdit(null)}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="pt-sub-body">
              {(() => {
                const meta = FORMULA_FIELD_META[fieldEdit.key];
                const input = (
                  <input
                    className="pt-amount-step-input"
                    autoFocus
                    placeholder="请输入"
                    value={fieldEdit.value}
                    onChange={(event) =>
                      setFieldEdit({
                        key: fieldEdit.key,
                        value: meta.integer
                          ? event.target.value.replace(/[^\d]/g, '')
                          : filterAmountInput(event.target.value),
                      })
                    }
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') confirmFieldEdit();
                    }}
                  />
                );
                return (
                  <>
                    <div className="pt-form-item pr-sub-form-item">
                      <label>{meta.label}</label>
                      <div className="pt-form-control">
                        <div className="pt-amount-stepper">
                          <button
                            type="button"
                            className="pt-amount-step-btn"
                            aria-label={`减少${meta.label}`}
                            disabled={(Number(fieldEdit.value) || 0) <= 0}
                            onClick={() => stepFieldValue(-1)}
                          >
                            −
                          </button>
                          {input}
                          {meta.unit ? <span className="pt-amount-step-unit">{meta.unit}</span> : null}
                          <button
                            type="button"
                            className="pt-amount-step-btn"
                            aria-label={`增加${meta.label}`}
                            onClick={() => stepFieldValue(1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    {fieldEdit.key === 'unitPrice' && typeof data.lastPurchasePrice === 'number' ? (
                      <div className="pr-last-price-row">
                        <button
                          type="button"
                          className="pr-last-price-btn"
                          onClick={() =>
                            setFieldEdit((prev) =>
                              prev ? { ...prev, value: formatMoney(Number(data.lastPurchasePrice) || 0) } : prev,
                            )
                          }
                        >
                          一键带入最近采购单价（¥ {formatMoney(Number(data.lastPurchasePrice) || 0)}）
                        </button>
                      </div>
                    ) : null}
                  </>
                );
              })()}
            </div>
            <div className="pt-sub-footer">
              <Btn type="orange-outline" onClick={() => setFieldEdit(null)}>取消</Btn>
              <Btn type="primary" onClick={confirmFieldEdit}>确定</Btn>
            </div>
          </div>
        </div>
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
                {adjustEdit.map((item, index) => (
                  <div className="amount-adjust-row" key={index}>
                    <input
                      className="pt-input amount-adjust-name"
                      placeholder="请输入修正项名称"
                      value={item.name}
                      onChange={(event) =>
                        setAdjustEdit((prev) =>
                          (prev || []).map((row, i) => (i === index ? { ...row, name: event.target.value } : row)),
                        )
                      }
                    />
                    <div className="amount-adjust-mode">
                      <Select
                        value={item.mode}
                        options={ADJUST_MODE_OPTIONS}
                        width="100%"
                        onChange={(v) =>
                          setAdjustEdit((prev) =>
                            (prev || []).map((row, i) =>
                              i === index ? { ...row, mode: v === 'minus' ? 'minus' : 'add' } : row,
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="amount-adjust-value">
                      <div className="pt-amount-stepper">
                        <button
                          type="button"
                          className="pt-amount-step-btn"
                          aria-label="减少金额"
                          disabled={(Number(item.value) || 0) <= 0}
                          onClick={() => stepAdjustValue(index, -1)}
                        >
                          −
                        </button>
                        <input
                          className="pt-amount-step-input"
                          placeholder="金额"
                          value={item.value}
                          onChange={(event) =>
                            setAdjustEdit((prev) =>
                              (prev || []).map((row, i) =>
                                i === index ? { ...row, value: filterAmountInput(event.target.value) } : row,
                              ),
                            )
                          }
                          onBlur={(event) => {
                            if (event.target.value.endsWith('.')) {
                              const trimmed = event.target.value.slice(0, -1);
                              setAdjustEdit((prev) =>
                                (prev || []).map((row, i) => (i === index ? { ...row, value: trimmed } : row)),
                              );
                            }
                          }}
                        />
                        <span className="pt-amount-step-unit">RMB</span>
                        <button
                          type="button"
                          className="pt-amount-step-btn"
                          aria-label="增加金额"
                          onClick={() => stepAdjustValue(index, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="amount-adjust-remove"
                      aria-label="删除修正项"
                      onClick={() => setAdjustEdit((prev) => (prev || []).filter((_, i) => i !== index))}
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
                onClick={() => setAdjustEdit((prev) => [...(prev || []), { name: '', mode: 'add', value: '' }])}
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
    </>
  );
}

/* ---------- 导入采购数据 ---------- */
const IMPORT_ERROR_INITIAL: string[][] = [
  [
    '',
    '324000056377',
    '1123231016',
    '667cf71',
    'abc',
    '',
    '-5',
    '',
    '',
    '0',
    '',
    'Packaging Box',
    '线下采购',
    '',
    '测试供应商',
    '',
    '',
    '',
  ],
  [
    'PO20261221000008',
    '324000056390',
    '1123231018',
    '667cf71',
    '120.567',
    '100',
    '5.678',
    '',
    '',
    '1.5',
    'SF1234567890',
    '单肩包',
    '未知平台',
    'detail.1688.com/offer/123.html',
    '未知供应商',
    '',
    '',
    '',
  ],
  [
    'PO20261221000099',
    '324000056391',
    '1123231018',
    '667cf75',
    '',
    '',
    '',
    '',
    '',
    '3',
    'SF1234567891',
    '单肩包',
    '1688',
    '',
    '测试供应商',
    '',
    'unknown_01',
    '',
  ],
  [
    'PO20261221000009',
    '324000056400',
    '1123231020',
    '667cf80',
    '88',
    '',
    '6',
    '',
    '',
    '3',
    'SF1234567892',
    '单肩包',
    '1688',
    'https://detail.1688.com/offer/123456.html',
    '测试供应商',
    '',
    '1',
    '',
  ],
  [
    'PO20261221000009',
    '324000056400',
    '1123231020',
    '667cf80',
    '88',
    '',
    '6',
    '',
    '',
    '3',
    'SF1234567893',
    '单肩包',
    '1688',
    '',
    '测试供应商',
    '',
    '',
    '',
  ],
];

interface ImportRow {
  rowNo: number;
  cells: string[];
}

const SYSTEM_PURCHASE_ORDER_NOS = new Set<string>(
  ((ordersJson as { rows?: Array<{ purchaseOrder?: { orderNo?: string } }> }).rows || [])
    .map((row) => row.purchaseOrder?.orderNo)
    .filter((no): no is string => Boolean(no)),
);

function isValidLink(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    return url.hostname.includes('.') || url.hostname === 'localhost';
  } catch {
    return false;
  }
}

function validateImportRows(rows: ImportRow[], checkSystem = false): string[][][] {
  const amountPattern = /^-?\d+(\.\d+)?$/;
  const maxTwoDecimalsPattern = /^\d+(\.\d{1,2})?$/;
  const platformNames = PURCHASE_PLATFORMS.map((platform) => platform.name).filter(Boolean);
  const accountNames = PURCHASE_ACCOUNTS.map((account) => account.platformUserName || account.name).filter(Boolean);
  const identityKeys = rows.map((row) => row.cells.slice(0, 4).map((cell) => cell.trim()));
  return rows.map((row, rowIndex) =>
    row.cells.map((raw, colIndex) => {
      const value = raw.trim();
      const errors: string[] = [];
      if (colIndex === 0) {
        if (!value) errors.push('必填项，不能为空');
        else if (checkSystem && !SYSTEM_PURCHASE_ORDER_NOS.has(value)) errors.push('采购单号在系统中不存在');
      } else if (colIndex === 1 || colIndex === 2) {
        if (!value) errors.push('必填项，不能为空');
      } else if (colIndex === 3) {
        if (!value) errors.push('必填项，不能为空');
        else {
          const key = identityKeys[rowIndex];
          if (key.every(Boolean)) {
            const firstIndex = identityKeys.findIndex(
              (other, index) => index < rowIndex && other.every(Boolean) && other.every((v, i) => v === key[i]),
            );
            if (firstIndex !== -1) errors.push(`与第 ${rows[firstIndex].rowNo} 行数据重复`);
          }
        }
      } else if (colIndex === 4) {
        if (!value) errors.push('必填项，不能为空');
        else if (!amountPattern.test(value)) errors.push('金额格式不正确，请输入数字');
        else if (Number(value) < 0) errors.push('金额不能为负数');
        else if (!maxTwoDecimalsPattern.test(value)) errors.push('金额最多保留 2 位小数');
      } else if (colIndex === 5 || colIndex === 6 || colIndex === 7 || colIndex === 8) {
        if (value) {
          if (!amountPattern.test(value)) errors.push('金额格式不正确，请输入数字');
          else if (Number(value) < 0) errors.push('金额不能为负数');
          else if (!maxTwoDecimalsPattern.test(value)) errors.push('金额最多保留 2 位小数');
        }
      } else if (colIndex === 9) {
        if (value) {
          if (!amountPattern.test(value)) errors.push('采购数量必须为正整数');
          else if (Number(value) <= 0) errors.push('采购数量必须大于 0');
          else if (!/^\d+$/.test(value)) errors.push('采购数量必须为正整数');
        }
      } else if (colIndex === 12) {
        if (value && !platformNames.includes(value)) {
          errors.push(`采购渠道不存在，可选：${platformNames.join('、')}`);
        }
      } else if (colIndex === 13) {
        if (value && !isValidLink(value)) {
          errors.push('采购源链接需为有效链接，请以 http:// 或 https:// 开头');
        }
      } else if (colIndex === 14) {
        if (value && !SYSTEM_SUPPLIERS.includes(value)) {
          errors.push('供应商不存在，请核对系统中的供应商名称');
        }
      } else if (colIndex === 16) {
        if (value && !accountNames.includes(value)) {
          errors.push('采购账号不存在，请核对系统中的采购账号');
        }
      }
      return errors;
    }),
  );
}

function ImportErrorDialog({
  onClose,
  onInvalid,
  onReimport,
}: {
  onClose: () => void;
  onInvalid: (count: number) => void;
  onReimport: (rows: string[][]) => void;
}) {
  const [rows, setRows] = useState<ImportRow[]>(() =>
    IMPORT_ERROR_INITIAL.map((cells, index) => ({ rowNo: index + 2, cells: [...cells] })),
  );
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);
  const [systemCheckApplied, setSystemCheckApplied] = useState(false);
  const errors = validateImportRows(rows, systemCheckApplied);
  const errorCount = errors.reduce(
    (total, row) => total + row.reduce((sum, cellErrors) => sum + cellErrors.length, 0),
    0,
  );

  const updateCell = (rowIndex: number, colIndex: number, value: string) => {
    setRows((prev) =>
      prev.map((row, r) =>
        r === rowIndex
          ? { ...row, cells: row.cells.map((cell, c) => (c === colIndex ? value : cell)) }
          : row,
      ),
    );
  };

  const confirmDeleteRow = () => {
    if (deleteIndex === null) return;
    setRows((prev) => prev.filter((_, index) => index !== deleteIndex));
    setDeleteIndex(null);
  };

  const handleReimport = () => {
    if (errorCount > 0) {
      onInvalid(errorCount);
      return;
    }
    if (!systemCheckApplied) {
      const sysErrors = validateImportRows(rows, true);
      const sysCount = sysErrors.reduce(
        (total, row) => total + row.reduce((sum, cellErrors) => sum + cellErrors.length, 0),
        0,
      );
      if (sysCount > 0) {
        setSystemCheckApplied(true);
        onInvalid(sysCount);
        return;
      }
    }
    onReimport(rows.map((row) => row.cells));
  };

  const deleteRowNo = deleteIndex === null ? 0 : (rows[deleteIndex]?.rowNo ?? 0);
  const deleteOrderNo = deleteIndex === null ? '' : (rows[deleteIndex]?.cells[0] || '').trim();

  return (
    <>
    <Modal
      title={rows.length === 0 ? '导入采购数据' : errorCount > 0 ? '导入校验未通过' : '导入校验通过'}
      width={1320}
      top="6vh"
      className="pt-import-error-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>关闭</Btn>
          <Btn type="primary" disabled={rows.length === 0} onClick={handleReimport}>重新导入</Btn>
        </div>
      }
    >
      <div className={`import-error-summary${rows.length > 0 && errorCount === 0 ? ' is-success' : ''}`} data-annotation-id="import-validation-rules">
        {rows.length === 0
          ? '数据行已全部删除，请关闭弹窗后重新选择文件导入。'
          : errorCount > 0
            ? `${systemCheckApplied ? '二次校验未通过：' : ''}共 ${rows.length} 行数据，发现 ${errorCount} 处错误，请直接修改标红单元格后点击「重新导入」。`
            : `共 ${rows.length} 行数据，错误已全部修正，点击「重新导入」即可完成导入。`}
      </div>
      <div className="import-error-table-wrap">
        <table className="import-error-table">
          <colgroup><col style={{ width: '64px' }} /><col style={{ width: '48px' }} /><col style={{ width: '130px' }} /><col style={{ width: '140px' }} /><col style={{ width: '150px' }} /><col style={{ width: '150px' }} /><col style={{ width: '130px' }} /><col style={{ width: '95px' }} /><col style={{ width: '95px' }} /><col style={{ width: '95px' }} /><col style={{ width: '95px' }} /><col style={{ width: '95px' }} /><col style={{ width: '115px' }} /><col style={{ width: '115px' }} /><col style={{ width: '90px' }} /><col style={{ width: '75px' }} /><col style={{ width: '100px' }} /><col style={{ width: '75px' }} /><col style={{ width: '90px' }} /><col style={{ width: '75px' }} /></colgroup>
          <thead>
            <tr>
              <th className="import-error-op">操作</th>
              <th className="import-error-rowno">行号</th>
              {COST_TEMPLATE_HEADERS.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={COST_TEMPLATE_HEADERS.length + 2} className="import-error-empty">
                  暂无数据行
                </td>
              </tr>
            ) : null}
            {rows.map((row, rowIndex) => (
              <tr key={row.rowNo}>
                <td className="import-error-op">
                  <button
                    type="button"
                    className="import-error-delete"
                    onClick={() => setDeleteIndex(rowIndex)}
                  >
                    删除
                  </button>
                </td>
                <td className="import-error-rowno">{row.rowNo}</td>
                {row.cells.map((cell, colIndex) => {
                  const cellErrors = errors[rowIndex][colIndex];
                  const hasError = cellErrors.length > 0;
                  return (
                    <td key={colIndex} className={hasError ? 'is-error' : ''}>
                      <input
                        className={`import-error-input${hasError ? ' is-error' : ''}`}
                        value={cell}
                        placeholder={hasError ? '（空）' : ''}
                        aria-label={`第 ${row.rowNo} 行 ${COST_TEMPLATE_HEADERS[colIndex]}`}
                        onChange={(event) => updateCell(rowIndex, colIndex, event.target.value)}
                      />
                      {cellErrors.map((reason) => (
                        <span key={reason} className="import-error-reason">
                          {reason}
                        </span>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
    {deleteIndex !== null ? (
      <Modal
        title="删除行数据"
        width={440}
        top="24vh"
        className="pt-row-delete-modal"
        onClose={() => setDeleteIndex(null)}
        footer={
          <div>
            <Btn onClick={() => setDeleteIndex(null)}>取消</Btn>
            <Btn type="primary" onClick={confirmDeleteRow}>确定删除</Btn>
          </div>
        }
      >
        <div className="pt-row-delete-tip">
          {`确定删除第 ${deleteRowNo} 行${deleteOrderNo ? `（采购单号：${deleteOrderNo}）` : ''}数据吗？删除后该行将不再参与本次导入。`}
        </div>
      </Modal>
    ) : null}
    </>
  );
}

export function ImportDialog({
  onClose,
  onImported,
  notify,
}: {
  onClose: () => void;
  onImported: (result: { fileName: string; rows: string[][]; existingAction: 'skip' | 'overwrite' }) => void;
  notify: (type: 'success' | 'warning' | 'error' | 'info', text: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [existingAction, setExistingAction] = useState<'skip' | 'overwrite'>('skip');
  const [closing, setClosing] = useState(false);
  const [errorOpen, setErrorOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const afterCloseRef = useRef<(() => void) | null>(null);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
  }, []);

  const startClose = () => {
    if (closing) return;
    setClosing(true);
  };

  const handleClosed = () => {
    const after = afterCloseRef.current;
    afterCloseRef.current = null;
    if (after) after();
    onClose();
  };

  const submit = () => {
    if (!file) {
      notify('warning', '请选择Excel文件');
      return;
    }
    setLoading(true);
    timerRef.current = window.setTimeout(() => {
      setLoading(false);
      setErrorOpen(true);
    }, 700);
  };

  return (
    <>
      <Modal
        title="导入采购成本"
      width={420}
      top="6vh"
      className="pt-import-modal"
      animated
      closing={closing}
      onClosed={handleClosed}
      onClose={startClose}
      footer={
        <div>
          <Btn onClick={startClose}>取消</Btn>
          <Btn type="primary" loading={loading} disabled={loading} onClick={submit}>确定</Btn>
        </div>
      }
    >
      <div className="cm-import-dialog__body">
        <div className="cm-import-notice" role="note">
          <span className="cm-import-notice-icon" aria-hidden="true">!</span>
          <span>您可通过「导出」选择系统模板「采购单数据导入模板」导出，在导出的模板基础上编辑后再导入。</span>
        </div>
        <div className="cm-import-panel">
          <div className="cm-import-excel-icon" aria-hidden="true">
            <svg width="58" height="68" viewBox="0 0 58 68" fill="none">
              <path d="M8 4h28l14 14v42a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#fff" stroke="#e4e7ed" strokeWidth="1.5" />
              <path d="M36 4v10a4 4 0 0 0 4 4h10" fill="#f5f7fa" stroke="#e4e7ed" strokeWidth="1.5" />
              <rect x="10" y="28" width="28" height="22" rx="5" fill="#fff" stroke="#d9f0dd" strokeWidth="1.5" />
              <line x1="18" y1="44" x2="30" y2="44" stroke="#e4e7ed" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="18" y1="39" x2="30" y2="39" stroke="#e4e7ed" strokeWidth="1.5" strokeLinecap="round" />
              <rect x="4" y="24" width="24" height="24" rx="5" fill="#3fbf5f" />
              <path d="M10 30l12 12M22 30L10 42" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
          <div className="cm-import-upload">
            <button
              type="button"
              className="pt-btn pt-btn--primary cm-import-select-btn"
              onClick={() => inputRef.current && inputRef.current.click()}
            >
              选择Excel文件
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".xls,.xlsx"
              className="pt-hidden-file"
              onChange={(event) => {
                const picked = event.target.files && event.target.files[0];
                if (picked) setFile(picked);
                event.target.value = '';
              }}
            />
          </div>
          {file ? <span className="cm-import-filename">{file.name}</span> : null}
          <a
            className="cm-btn-template"
            href="javascript:void(0)"
            download="采购成本导入模板.xls"
            onClick={(event) => {
              event.preventDefault();
              downloadCostTemplate([], '采购成本导入模板.xls');
            }}
          >
            下载模板
          </a>
        </div>
        <div className="cm-import-existing">
          <span className="cm-import-existing-label">已存在的数据</span>
          <div role="radiogroup" className="pt-radio-group cm-import-existing-options">
            {(
              [
                { value: 'skip', label: '跳过' },
                { value: 'overwrite', label: '覆盖' },
              ] as const
            ).map((option) => {
              const checked = existingAction === option.value;
              return (
                <label
                  key={option.value}
                  role="radio"
                  aria-checked={checked}
                  className={`pt-radio${checked ? ' is-checked' : ''}`}
                  onClick={() => setExistingAction(option.value)}
                >
                  <span className={`pt-radio-inner${checked ? ' is-checked' : ''}`} />
                  <span className="pt-radio-label">{option.label}</span>
                </label>
              );
            })}
          </div>
        </div>
        {existingAction === 'skip' ? (
          <div className="cm-import-existing-hint">采购总额和采购运费为 0 时视为无数据，选择「跳过」也会直接覆盖已有数据。</div>
        ) : null}
        <div className="cm-import-online-hint">
          线上采购的采购单：采购总额、商品成本、采购运费、退款金额、运费退费通过采购渠道自动获取，导入时不会更改，也不参与校验。
        </div>
      </div>
      </Modal>
      {errorOpen ? (
        <ImportErrorDialog
          onClose={() => setErrorOpen(false)}
          onInvalid={(count) => notify('warning', `仍有 ${count} 处错误，请修改后重新导入`)}
          onReimport={(rows) => {
            setErrorOpen(false);
            notify('success', '导入成功');
            onImported({ fileName: file ? file.name : '', rows, existingAction });
            startClose();
          }}
        />
      ) : null}
    </>
  );
}

/* ---------- 物流轨迹 ---------- */
export interface TraceStep {
  acceptTime: string;
  remark: string;
}

export function TraceDialog({
  title,
  steps,
  loading,
  onClose,
}: {
  title: string;
  steps: TraceStep[];
  loading: boolean;
  onClose: () => void;
}) {
  return (
    <Modal title={title} width={900} top="6vh" className="pt-trace-modal" onClose={onClose}>
      <div className="logistics-trace-wrap">
        {loading ? (
          <div className="pt-trace-loading">
            <span className="pt-btn-spinner" aria-hidden="true" />
            <span>加载中…</span>
          </div>
        ) : steps.length ? (
          <div className="pt-timeline">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`pt-timeline-item ${index === 0 ? 'trace-step-latest' : 'trace-step-history'}`}
              >
                <div className="pt-timeline-axis">
                  <span className={`pt-timeline-dot${index === 0 ? ' is-latest' : ''}`} />
                </div>
                <div className="pt-timeline-content">
                  <div className="pt-timeline-time">{step.acceptTime}</div>
                  <div className="pt-timeline-remark">{step.remark}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="log-empty"> 暂无物流轨迹 </div>
        )}
      </div>
    </Modal>
  );
}

/* ---------- 批量查找 ---------- */
export function BatchSearchDialog({
  searchTypeOptions,
  initialType,
  onCancel,
  onConfirm,
}: {
  searchTypeOptions: SelectOption[];
  initialType: string;
  onCancel: () => void;
  onConfirm: (payload: { searchType: string; searchValue: string }) => void;
}) {
  const [searchType, setSearchType] = useState(initialType || 'platformOrderNo');
  const [searchValue, setSearchValue] = useState('');

  return (
    <Modal
      title="批量查找"
      width={640}
      top="6vh"
      className="pt-batch-search-modal"
      onClose={onCancel}
      footer={
        <div>
          <Btn onClick={onCancel}>取消</Btn>
          <Btn type="primary" onClick={() => onConfirm({ searchType, searchValue })}>确定</Btn>
        </div>
      }
    >
      <div role="radiogroup" className="pt-radio-group batch-search-type-group">
        {searchTypeOptions.map((option) => {
          const checked = String(searchType) === String(option.value);
          return (
            <label
              key={String(option.value)}
              role="radio"
              aria-checked={checked}
              className={`pt-radio${checked ? ' is-checked' : ''}`}
              onClick={() => setSearchType(String(option.value))}
            >
              <span className={`pt-radio-inner${checked ? ' is-checked' : ''}`} />
              <span className="pt-radio-label">{option.label}</span>
            </label>
          );
        })}
      </div>
      <textarea
        className="pt-textarea"
        rows={10}
        placeholder="请输入多个内容，用换行分割，批量搜索不支持模糊查找"
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
      />
    </Modal>
  );
}

/* ---------- 作废确认 ---------- */
export function VoidDialog({
  count,
  orderNo,
  onClose,
  onConfirm,
}: {
  count: number;
  orderNo?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    const text = reason.trim();
    if (!text) {
      setError('请填写作废原因');
      return;
    }
    onConfirm(text);
  };
  return (
    <Modal
      title={count > 1 ? `批量作废（${count} 单）` : '作废采购单'}
      width={480}
      top="22vh"
      className="pt-void-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>确定作废</Btn>
        </div>
      }
    >
      <div className="pt-void-body">
        <div className="pt-void-tip">
          {count > 1
            ? `确定作废选中的 ${count} 条采购单吗？作废后不可恢复。`
            : `确定作废采购单${orderNo ? ` ${orderNo}` : ''}吗？作废后不可恢复。`}
        </div>
        <div className="pt-void-field">
          <label className="pt-void-label">
            <i>*</i>作废原因
          </label>
          <div className="pt-void-control">
            <textarea
              className={`pt-textarea pt-void-textarea${error ? ' is-error' : ''}`}
              rows={3}
              maxLength={200}
              placeholder="请输入作废原因"
              value={reason}
              aria-label="作废原因"
              onChange={(event) => {
                setReason(event.target.value);
                if (error) setError('');
              }}
            />
            {error ? <div className="pt-void-error">{error}</div> : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 关闭剩余 ---------- */
const CLOSE_REMAIN_REASONS = ['少发', '缺货', '供应商取消', '物流丢件', '其他'];

export function CloseRemainDialog({
  orderNo,
  productTitle,
  sku,
  qty,
  onClose,
  onConfirm,
}: {
  orderNo?: string;
  productTitle?: string;
  sku?: string;
  qty: number;
  onClose: () => void;
  onConfirm: (payload: { reason: string; remark: string; qty: number }) => void;
}) {
  const [reason, setReason] = useState('');
  const [remark, setRemark] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    if (!reason) {
      setError('请选择关闭原因');
      return;
    }
    if (reason === '其他' && !remark.trim()) {
      setError('请填写关闭原因说明');
      return;
    }
    onConfirm({ reason, remark: remark.trim(), qty });
  };
  return (
    <Modal
      title="关闭剩余"
      width={520}
      top="18vh"
      className="pt-close-remain-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={submit}>确定关闭</Btn>
        </div>
      }
    >
      <div className="pt-close-remain-body">
        <div className="pt-close-remain-tip">
          关闭后该商品行状态将变为「已关闭」，未入库数量不再计入待入库，少发部分不产生商品成本，也不参与运费分摊。
        </div>
        <div className="pt-close-remain-info">
          <div>
            <span>采购单号</span>
            <b>{orderNo || '-'}</b>
          </div>
          {sku ? (
            <div>
              <span>SKU规格型号</span>
              <b>{sku}</b>
            </div>
          ) : null}
          <div className="pt-close-remain-product">
            <span>商品</span>
            <b title={productTitle}>{productTitle || '-'}</b>
          </div>
          <div>
            <span>未入库数量</span>
            <b className="pt-close-remain-qty">{qty} 件</b>
          </div>
        </div>
        <div className="pt-close-remain-field">
          <label className="pt-close-remain-label">
            <i>*</i>关闭原因
          </label>
          <div className="pt-close-remain-control">
            <div className="pt-close-remain-options">
              {CLOSE_REMAIN_REASONS.map((item) => (
                <label
                  key={item}
                  className={`pt-close-remain-option${reason === item ? ' is-active' : ''}`}
                >
                  <input
                    type="radio"
                    name="close-remain-reason"
                    checked={reason === item}
                    onChange={() => {
                      setReason(item);
                      if (error) setError('');
                    }}
                  />
                  <span>{item}</span>
                </label>
              ))}
            </div>
            {reason === '其他' ? (
              <input
                className="pt-input pt-close-remain-input"
                placeholder="请填写关闭原因说明"
                value={remark}
                maxLength={100}
                aria-label="关闭原因说明"
                onChange={(event) => {
                  setRemark(event.target.value);
                  if (error) setError('');
                }}
              />
            ) : null}
            {error ? <div className="pt-void-error">{error}</div> : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------- 关闭采购确认 ---------- */
export function ClosePurchaseDialog({
  orderNo,
  supplierName,
  statusLabel,
  onClose,
  onConfirm,
}: {
  orderNo?: string;
  supplierName?: string;
  statusLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      title="关闭采购"
      width={460}
      top="22vh"
      className="pt-close-purchase-modal"
      onClose={onClose}
      footer={
        <div>
          <Btn onClick={onClose}>取消</Btn>
          <Btn type="primary" onClick={onConfirm}>确定关闭</Btn>
        </div>
      }
    >
      <div className="pt-close-remain-body">
        <div className="pt-close-remain-tip">
          关闭后该采购单状态将变为「已关闭」，供应商端将同步显示「已关闭」；关闭后不可重新邀约，也不可恢复。
        </div>
        <div className="pt-close-remain-info">
          <div>
            <span>采购单号</span>
            <b>{orderNo || '-'}</b>
          </div>
          <div>
            <span>当前状态</span>
            <b>{statusLabel || '-'}</b>
          </div>
          <div className="pt-close-remain-product">
            <span>供应商</span>
            <b title={supplierName}>{supplierName || '-'}</b>
          </div>
        </div>
      </div>
    </Modal>
  );
}
