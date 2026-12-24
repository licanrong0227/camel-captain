import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'animejs';
import { Select, type SelectOption } from './Select';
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
  orderAmount: number;
  goodsCost: number;
  shippingFee: number;
  refundAmount: number;
  shippingRefund: number;
  shippingNo: string;
  remark: string;
  adjustments: AmountAdjustment[];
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

export interface EditDialogData {
  id: number;
  supplierName: string;
  platformCode: string;
  platformName: string;
  platformOrderNo: string;
  buyerAccount: string;
  purchaseAccountId: number | '';
  purchaseAccountName: string;
  orderAmount: number | string;
  goodsCost: number | string;
  shippingFee: number | string;
  refundAmount: number | string;
  shippingRefund: number | string;
  adjustments?: AmountAdjustment[];
  shippingNo: string;
  remark: string;
  purchaseQty: number | string;
  productImage: string;
  productTitle: string;
  saleItemSku: string;
  saleOrderNo: string;
}

const ADJUST_MODE_OPTIONS: SelectOption[] = [
  { label: '加', value: 'add' },
  { label: '减', value: 'minus' },
];

export function filterAmountInput(raw: any): string {
  let text = String(raw === null || raw === undefined ? '' : raw).replace(/[^\d.]/g, '');
  const dot = text.indexOf('.');
  if (dot !== -1) {
    text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  }
  if (text.startsWith('.')) text = `0${text}`;
  return text;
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
}: {
  data: EditDialogData;
  productSources: EditProductSource[];
  purchaseAccountList: EditAccount[];
  buildLogs: (data: EditDialogData) => EditLog[];
  onClose: () => void;
  onSubmit: (payload: EditSubmitPayload) => void;
  onCopy: (value: string) => void;
}) {
  const [tab, setTab] = useState<'basic' | 'log'>('basic');
  const [platformCode, setPlatformCode] = useState(data.platformCode);
  const [buyerAccount, setBuyerAccount] = useState(data.buyerAccount);
  const [platformOrderNo] = useState(data.platformOrderNo);
  const [purchaseAccountId, setPurchaseAccountId] = useState<number | ''>(data.purchaseAccountId);
  const [purchaseQty, setPurchaseQty] = useState(String(data.purchaseQty === null || data.purchaseQty === undefined ? '' : data.purchaseQty));
  const [orderAmount, setOrderAmount] = useState(String(data.orderAmount === null || data.orderAmount === undefined ? '' : data.orderAmount));
  const [shippingFee, setShippingFee] = useState(String(data.shippingFee === null || data.shippingFee === undefined ? '' : data.shippingFee));
  const [goodsCost, setGoodsCost] = useState(String(data.goodsCost === null || data.goodsCost === undefined ? '' : data.goodsCost));
  const [refundAmount, setRefundAmount] = useState(String(data.refundAmount === null || data.refundAmount === undefined ? '' : data.refundAmount));
  const [shippingRefund, setShippingRefund] = useState(String(data.shippingRefund === null || data.shippingRefund === undefined ? '' : data.shippingRefund));
  const [adjustments, setAdjustments] = useState<Array<{ name: string; mode: 'add' | 'minus'; value: string }>>(() =>
    data.adjustments && data.adjustments.length
      ? data.adjustments.map((item) => ({ name: item.name || '', mode: item.mode === 'minus' ? 'minus' : 'add', value: String(item.value === null || item.value === undefined ? '' : item.value) }))
      : [{ name: '', mode: 'add', value: '' }],
  );
  const [shippingNo, setShippingNo] = useState(data.shippingNo || '');
  const [remark, setRemark] = useState(data.remark || '');
  const [logs, setLogs] = useState<EditLog[] | null>(null);

  useEffect(() => {
    if (tab === 'log' && logs === null) setLogs(buildLogs(data));
  }, [tab, logs, data, buildLogs]);

  const platformOptions: SelectOption[] = productSources.map((s) => ({ label: s.name, value: s.code }));
  const accountOptions: SelectOption[] = purchaseAccountList.map((a) => ({ label: a.platformUserName, value: a.id }));
  const selectedSource = productSources.find((s) => s.code === platformCode);
  const platformName = selectedSource ? selectedSource.name : data.platformName;
  const isOffline = platformCode === 'offline' || platformName === '线下采购';
  const amountPlaceholder = isOffline ? '请输入' : '自动生成';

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
      orderAmount: Number(orderAmount) || 0,
      goodsCost: Number(goodsCost) || 0,
      shippingFee: Number(shippingFee) || 0,
      refundAmount: Number(refundAmount) || 0,
      shippingRefund: isOffline ? Number(shippingRefund) || 0 : Number(data.shippingRefund) || 0,
      shippingNo: String(shippingNo || '').trim(),
      remark: String(remark || '').trim(),
      adjustments: cleanedAdjustments,
    });
  };

  return (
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
                  <div className="pt-form-item">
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
                      <Select
                        value={platformCode}
                        options={platformOptions}
                        placeholder="请选择"
                        width="100%"
                        clearable
                        onChange={(v) => setPlatformCode(v === '' ? '' : String(v))}
                      />
                    </div>
                  </div>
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
                  <div className="pt-form-item">
                    <label>下单数量</label>
                    <div className="pt-form-control">
                      <input
                        className="pt-input"
                        placeholder="请输入"
                        value={purchaseQty}
                        onChange={(event) => setPurchaseQty(event.target.value.replace(/[^\d]/g, ''))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="edit-section-card">
                <div className="edit-section-title">金额与单号</div>
                <div className="pt-form-grid">
                  <div className="pt-form-item">
                    <label>采购总额</label>
                    <div className="pt-form-control">
                      <div className="pt-input-group">
                        <input
                          className="pt-input"
                          placeholder={amountPlaceholder}
                          value={orderAmount}
                          disabled={!isOffline}
                          onChange={(event) => setOrderAmount(filterAmountInput(event.target.value))}
                          onBlur={(event) => {
                            if (event.target.value.endsWith('.')) setOrderAmount(event.target.value.slice(0, -1));
                          }}
                        />
                        <span className="pt-input-group__suffix">RMB</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-form-item">
                    <label>商品成本</label>
                    <div className="pt-form-control">
                      <div className="pt-input-group">
                        <input
                          className="pt-input"
                          placeholder={amountPlaceholder}
                          value={goodsCost}
                          disabled={!isOffline}
                          onChange={(event) => setGoodsCost(filterAmountInput(event.target.value))}
                          onBlur={(event) => {
                            if (event.target.value.endsWith('.')) setGoodsCost(event.target.value.slice(0, -1));
                          }}
                        />
                        <span className="pt-input-group__suffix">RMB</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-form-item">
                    <label>采购运费</label>
                    <div className="pt-form-control">
                      <div className="pt-input-group">
                        <input
                          className="pt-input"
                          placeholder={amountPlaceholder}
                          value={shippingFee}
                          disabled={!isOffline}
                          onChange={(event) => setShippingFee(filterAmountInput(event.target.value))}
                          onBlur={(event) => {
                            if (event.target.value.endsWith('.')) setShippingFee(event.target.value.slice(0, -1));
                          }}
                        />
                        <span className="pt-input-group__suffix">RMB</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-form-item">
                    <label>退款金额</label>
                    <div className="pt-form-control">
                      <div className="pt-input-group">
                        <input
                          className="pt-input"
                          placeholder={amountPlaceholder}
                          value={refundAmount}
                          disabled={!isOffline}
                          onChange={(event) => setRefundAmount(filterAmountInput(event.target.value))}
                          onBlur={(event) => {
                            if (event.target.value.endsWith('.')) setRefundAmount(event.target.value.slice(0, -1));
                          }}
                        />
                        <span className="pt-input-group__suffix">RMB</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-form-item">
                    <label>运费退费</label>
                    <div className="pt-form-control">
                      <div className="pt-input-group">
                        <input
                          className="pt-input"
                          placeholder={amountPlaceholder}
                          value={isOffline ? shippingRefund : ''}
                          disabled={!isOffline}
                          onChange={(event) => setShippingRefund(filterAmountInput(event.target.value))}
                          onBlur={(event) => {
                            if (event.target.value.endsWith('.')) setShippingRefund(event.target.value.slice(0, -1));
                          }}
                        />
                        <span className="pt-input-group__suffix">RMB</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-form-item">
                    <label>国内运单号</label>
                    <div className="pt-form-control">
                      <input
                        className="pt-input"
                        placeholder="请输入"
                        value={shippingNo}
                        onChange={(event) => setShippingNo(event.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <div className="pt-form-item amount-adjust-section">
                  <label>修正金额</label>
                  <div className="pt-form-control">
                    <div className="amount-adjust-head">
                      <span className="amount-adjust-desc">自定义修正项 · 加 / 减 + 金额，可添加多项</span>
                      <button
                        type="button"
                        className="amount-adjust-add"
                        onClick={() => setAdjustments((prev) => [...prev, { name: '', mode: 'add', value: '' }])}
                      >
                        + 添加一项
                      </button>
                    </div>
                    <div className="amount-adjust-list">
                      {adjustments.map((item, index) => (
                        <div className="amount-adjust-row" key={index}>
                          <input
                            className="pt-input amount-adjust-name"
                            placeholder="请输入修正项名称"
                            value={item.name}
                            onChange={(event) =>
                              setAdjustments((prev) =>
                                prev.map((row, i) => (i === index ? { ...row, name: event.target.value } : row)),
                              )
                            }
                          />
                          <div className="amount-adjust-mode">
                            <Select
                              value={item.mode}
                              options={ADJUST_MODE_OPTIONS}
                              width="100%"
                              onChange={(v) =>
                                setAdjustments((prev) =>
                                  prev.map((row, i) => (i === index ? { ...row, mode: v === 'minus' ? 'minus' : 'add' } : row)),
                                )
                              }
                            />
                          </div>
                          <div className="amount-adjust-value">
                            <div className="pt-input-group">
                              <input
                                className="pt-input"
                                placeholder="金额"
                                value={item.value}
                                onChange={(event) =>
                                  setAdjustments((prev) =>
                                    prev.map((row, i) =>
                                      i === index ? { ...row, value: filterAmountInput(event.target.value) } : row,
                                    ),
                                  )
                                }
                                onBlur={(event) => {
                                  if (event.target.value.endsWith('.')) {
                                    const trimmed = event.target.value.slice(0, -1);
                                    setAdjustments((prev) =>
                                      prev.map((row, i) => (i === index ? { ...row, value: trimmed } : row)),
                                    );
                                  }
                                }}
                              />
                              <span className="pt-input-group__suffix">RMB</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className="amount-adjust-remove"
                            aria-label="删除修正项"
                            onClick={() => setAdjustments((prev) => prev.filter((_, i) => i !== index))}
                          >
                            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                              <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="amount-adjust-hint">修正项名称自定义填写；确定时按「加 / 减」汇总，逐项留痕（原型演示）</div>
                  </div>
                </div>
                <div className="pt-form-grid">
                  <div className="pt-form-item pt-form-item--span2">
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
  onReimport: () => void;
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
    onReimport();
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
  onImported: () => void;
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
          onReimport={() => {
            setErrorOpen(false);
            notify('success', '导入成功');
            onImported();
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
