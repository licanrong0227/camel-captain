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
  shippingNo: string;
  remark: string;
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
  shippingNo: string;
  remark: string;
  purchaseQty: number | string;
  productImage: string;
  productTitle: string;
  saleItemSku: string;
  saleOrderNo: string;
}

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
  const [shippingNo, setShippingNo] = useState(data.shippingNo || '');
  const [remark, setRemark] = useState(data.remark || '');
  const [logs, setLogs] = useState<EditLog[] | null>(null);

  useEffect(() => {
    if (tab === 'log' && logs === null) setLogs(buildLogs(data));
  }, [tab, logs, data, buildLogs]);

  const platformOptions: SelectOption[] = productSources.map((s) => ({ label: s.name, value: s.code }));
  const accountOptions: SelectOption[] = purchaseAccountList.map((a) => ({ label: a.platformUserName, value: a.id }));

  const submit = () => {
    const source = productSources.find((s) => s.code === platformCode);
    const account = purchaseAccountList.find((a) => String(a.id) === String(purchaseAccountId));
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
      goodsCost: Number(data.goodsCost) || 0,
      shippingFee: Number(shippingFee) || 0,
      shippingNo: String(shippingNo || '').trim(),
      remark: String(remark || '').trim(),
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
                          placeholder="请输入"
                          value={orderAmount}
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
                    <label>采购运费</label>
                    <div className="pt-form-control">
                      <div className="pt-input-group">
                        <input
                          className="pt-input"
                          placeholder="请输入"
                          value={shippingFee}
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
    '-5',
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
    '5.678',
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
    '6',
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
    '6',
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
      } else if (colIndex === 5) {
        if (value) {
          if (!amountPattern.test(value)) errors.push('金额格式不正确，请输入数字');
          else if (Number(value) < 0) errors.push('金额不能为负数');
          else if (!maxTwoDecimalsPattern.test(value)) errors.push('金额最多保留 2 位小数');
        }
      } else if (colIndex === 6) {
        if (value) {
          if (!amountPattern.test(value)) errors.push('采购数量必须为正整数');
          else if (Number(value) <= 0) errors.push('采购数量必须大于 0');
          else if (!/^\d+$/.test(value)) errors.push('采购数量必须为正整数');
        }
      } else if (colIndex === 9) {
        if (value && !platformNames.includes(value)) {
          errors.push(`采购渠道不存在，可选：${platformNames.join('、')}`);
        }
      } else if (colIndex === 10) {
        if (value && !isValidLink(value)) {
          errors.push('采购源需为有效链接，请以 http:// 或 https:// 开头');
        }
      } else if (colIndex === 11) {
        if (value && !SYSTEM_SUPPLIERS.includes(value)) {
          errors.push('供应商不存在，请核对系统中的供应商名称');
        }
      } else if (colIndex === 13) {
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
          <colgroup><col style={{ width: '64px' }} /><col style={{ width: '48px' }} /><col style={{ width: '130px' }} /><col style={{ width: '140px' }} /><col style={{ width: '150px' }} /><col style={{ width: '150px' }} /><col style={{ width: '130px' }} /><col style={{ width: '95px' }} /><col style={{ width: '95px' }} /><col style={{ width: '115px' }} /><col style={{ width: '115px' }} /><col style={{ width: '90px' }} /><col style={{ width: '75px' }} /><col style={{ width: '100px' }} /><col style={{ width: '75px' }} /><col style={{ width: '90px' }} /><col style={{ width: '75px' }} /></colgroup>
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
          <span>您可在采购单列表勾选采购单后，在底部批量操作区点击「导出采购数据模板」导出模板，在导出的模板基础上编辑后再导入。</span>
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

/* ---------- 统一导出 ---------- */
interface ExportField {
  key: string;
  source: string;
  group: string;
  name: string;
  primary?: boolean;
}

const PURCHASE_GROUPS: { title: string; fields: string[] }[] = [
  { title: '基础信息', fields: ['采购渠道订单号', '平台订单号', '平台订单状态', '平台订单标记'] },
  { title: '金额信息', fields: ['采购总额', '采购运费', '付款状态'] },
  { title: '物流信息', fields: ['国内运单号', '国内包裹状态', '国内跟踪信息', '国际运单号', '国际物流状态', '国际跟踪信息'] },
  { title: '采购信息', fields: ['采购渠道', '买手号', '采购账号'] },
  {
    title: '时间节点',
    fields: ['平台订单创建时间', '平台订单付款时间', '采购订单创建时间', '采购订单付款时间', '国内物流签收时间', '平台订单提交平台时间', '采购订单出库时间'],
  },
  { title: '出入库', fields: ['入库状态', '入库数量', '出库状态', '出库数量', '出库备注'] },
  { title: '其他', fields: ['平台产品图像'] },
];

const OTHER_SOURCES: { source: string; groups: { title: string; fields: string[] }[] }[] = [
  {
    source: '我的订单',
    groups: [
      { title: '订单信息', fields: ['订单号', '平台订单号', '店铺名称', '订单状态', '买家账号'] },
    ],
  },
  {
    source: '认领中心',
    groups: [
      { title: '认领信息', fields: ['货源链接', '采集平台', '认领状态', '认领时间'] },
    ],
  },
  {
    source: '我的商品',
    groups: [
      { title: '商品信息', fields: ['线上产品编号', '产品标题', 'SKU 编码', '库存数量'] },
    ],
  },
  {
    source: '订单明细报表',
    groups: [
      { title: '明细信息', fields: ['订单号', 'SKU 编码', '数量', '单价', '销售额'] },
    ],
  },
  {
    source: '国际物流轨迹',
    groups: [
      { title: '轨迹信息', fields: ['运单号', '物流状态', '轨迹信息', '更新时间'] },
    ],
  },
];

const PURCHASE_FIELDS: ExportField[] = PURCHASE_GROUPS.flatMap((group) =>
  group.fields.map((name) => ({
    key: `采购单跟踪|${name}`,
    source: '采购单跟踪',
    group: group.title,
    name,
    primary: name === '采购渠道订单号',
  })),
);

const ALL_FIELDS: ExportField[] = [
  ...PURCHASE_FIELDS,
  ...OTHER_SOURCES.flatMap((src) =>
    src.groups.flatMap((group) =>
      group.fields.map((name) => ({
        key: `${src.source}|${name}`,
        source: src.source,
        group: group.title,
        name,
      })),
    ),
  ),
];

const FIELD_MAP: Record<string, ExportField> = ALL_FIELDS.reduce((acc, field) => {
  acc[field.key] = field;
  return acc;
}, {} as Record<string, ExportField>);

const DEFAULT_SELECTED = ['采购单跟踪|采购渠道订单号'];

interface ExportTemplate {
  name: string;
  fields: string[];
}

const BUILTIN_TEMPLATES: ExportTemplate[] = [
  { name: '默认模板', fields: ['采购单跟踪|采购渠道订单号'] },
  {
    name: '采购成本导出',
    fields: [
      '采购单跟踪|采购渠道订单号',
      '采购单跟踪|平台订单号',
      '采购单跟踪|采购渠道',
      '采购单跟踪|采购账号',
      '采购单跟踪|采购总额',
      '采购单跟踪|采购运费',
      '采购单跟踪|付款状态',
    ],
  },
  {
    name: '物流跟踪导出',
    fields: [
      '采购单跟踪|采购渠道订单号',
      '采购单跟踪|国内运单号',
      '采购单跟踪|国内包裹状态',
      '采购单跟踪|国际运单号',
      '采购单跟踪|国际物流状态',
      '采购单跟踪|国际跟踪信息',
    ],
  },
];

export function ExportDialog({
  onClose,
  notify,
}: {
  onClose: () => void;
  notify: (type: 'success' | 'warning' | 'error' | 'info', text: string) => void;
}) {
  const [selected, setSelected] = useState<string[]>(DEFAULT_SELECTED);
  const [templates, setTemplates] = useState<ExportTemplate[]>(BUILTIN_TEMPLATES);
  const [templateName, setTemplateName] = useState('');
  const [manageOpen, setManageOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(true);
  const [openSources, setOpenSources] = useState<Record<string, boolean>>({});
  const [closing, setClosing] = useState(false);
  const dragIndex = useRef<number | null>(null);

  const startClose = () => {
    if (closing) return;
    setClosing(true);
  };

  const purchaseSelectedCount = useMemo(
    () => PURCHASE_FIELDS.filter((f) => selected.includes(f.key)).length,
    [selected],
  );

  const toggleField = (key: string) => {
    if (FIELD_MAP[key]?.primary) return;
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const toggleGroup = (fields: string[]) => {
    const keys = fields.map((name) => `采购单跟踪|${name}`);
    const allSelected = keys.every((k) => selected.includes(k));
    setSelected((prev) => {
      if (allSelected) return prev.filter((k) => !keys.includes(k) || FIELD_MAP[k]?.primary);
      const missing = keys.filter((k) => !prev.includes(k));
      return [...prev, ...missing];
    });
  };

  const toggleSource = (fields: ExportField[]) => {
    const keys = fields.map((f) => f.key);
    const allSelected = keys.every((k) => selected.includes(k));
    setSelected((prev) => {
      if (allSelected) return prev.filter((k) => !keys.includes(k) || FIELD_MAP[k]?.primary);
      const missing = keys.filter((k) => !prev.includes(k));
      return [...prev, ...missing];
    });
  };

  const templateOptions: SelectOption[] = templates.map((t) => ({ label: t.name, value: t.name }));

  const applyTemplate = (name: any) => {
    setTemplateName(String(name || ''));
    const tpl = templates.find((t) => t.name === name);
    if (tpl) setSelected(tpl.fields.filter((k) => FIELD_MAP[k]));
  };

  const saveTemplate = () => {
    if (!selected.length) {
      notify('warning', '请先选择导出字段');
      return;
    }
    let idx = 1;
    while (templates.some((t) => t.name === `自定义模板${idx}`)) idx += 1;
    const name = `自定义模板${idx}`;
    const next = [...templates, { name, fields: selected.slice() }];
    setTemplates(next);
    setTemplateName(name);
    notify('success', '模板保存成功');
  };

  const confirmExport = () => {
    if (!selected.length) {
      notify('warning', '请至少选择一个导出字段');
      return;
    }
    notify('success', '导出任务已创建，可前往任务管理器查看并下载');
    startClose();
  };

  return (
    <Modal
      title="统一导出 - 当前来源: 采购单跟踪"
      width={1050}
      top="7vh"
      className="pt-export-modal"
      animated
      closing={closing}
      onClosed={onClose}
      onClose={startClose}
      footer={
        <div className="pt-export-footer">
          <span className="pt-export-count">已选 {selected.length} / {ALL_FIELDS.length} 字段</span>
          <div className="pt-export-actions">
            <Btn type="orange-outline" onClick={startClose}>取消</Btn>
            <Btn type="orange-outline" onClick={saveTemplate}>保存为模板</Btn>
            <Btn type="ghost-success" onClick={confirmExport}>确认导出</Btn>
          </div>
        </div>
      }
    >
      <div className="ue-wrap">
        <div className="ue-tip">
          <span className="ue-tip-icon">!</span>
          <span>导出将以 采购单跟踪 的当前筛选条件为准</span>
        </div>
        <div className="ue-toolbar">
          <div className="ue-template-select">
            <Select
              value={templateName}
              options={templateOptions}
              placeholder="- 选择模版快速填充 -"
              width="100%"
              clearable
              onChange={applyTemplate}
            />
          </div>
          <button type="button" className="ue-link" onClick={() => setManageOpen((v) => !v)}>
            管理模版
          </button>
        </div>
        {manageOpen ? (
          <div className="ue-manage">
            {templates.map((tpl) => (
              <div className="ue-manage-item" key={tpl.name}>
                <span className="ue-manage-name">{tpl.name}</span>
                <span className="ue-manage-meta">{tpl.fields.length} 个字段</span>
                <button
                  type="button"
                  className="ue-manage-apply"
                  onClick={() => {
                    applyTemplate(tpl.name);
                    setManageOpen(false);
                  }}
                >
                  使用
                </button>
                <button
                  type="button"
                  className="ue-manage-del"
                  onClick={() => {
                    setTemplates((prev) => prev.filter((t) => t.name !== tpl.name));
                    if (templateName === tpl.name) setTemplateName('');
                  }}
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="ue-panels">
          <div className="ue-panel ue-panel--left">
            <div className="ue-panel-head">可选字段（按来源分组）</div>
            <div className="ue-panel-body">
              <div className="ue-source">
                <div className="ue-source-head">
                  <button
                    type="button"
                    className="ue-caret"
                    onClick={() => setPurchaseOpen((v) => !v)}
                    aria-label="展开或收起"
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" style={{ transform: purchaseOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} aria-hidden="true">
                      <path d="M1.5 3l3.5 4 3.5-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <span className="ue-source-name">采购单跟踪</span>
                  <span className="ue-source-badge">当前页</span>
                  <span className="ue-source-count">{PURCHASE_FIELDS.length} 字段</span>
                  <label className="ue-check" onClick={(event) => event.stopPropagation()}>
                    <span
                      className={`ue-checkbox${purchaseSelectedCount === PURCHASE_FIELDS.length ? ' is-checked' : purchaseSelectedCount > 0 ? ' is-indeterminate' : ''}`}
                      onClick={() => toggleSource(PURCHASE_FIELDS)}
                    />
                    <span>全选</span>
                  </label>
                </div>
                {purchaseOpen ? (
                  <div className="ue-groups">
                    {PURCHASE_GROUPS.map((group) => {
                      const keys = group.fields.map((name) => `采购单跟踪|${name}`);
                      const count = keys.filter((k) => selected.includes(k)).length;
                      return (
                        <div className="ue-group" key={group.title}>
                          <div className="ue-group-head">
                            <span className="ue-group-title">{group.title}</span>
                            <span className="ue-group-count">{group.fields.length} 字段</span>
                            <label className="ue-check" onClick={(event) => event.stopPropagation()}>
                              <span
                                className={`ue-checkbox${count === keys.length ? ' is-checked' : count > 0 ? ' is-indeterminate' : ''}`}
                                onClick={() => toggleGroup(group.fields)}
                              />
                              <span>全选</span>
                            </label>
                          </div>
                          <div className="ue-chips">
                            {group.fields.map((name) => {
                              const key = `采购单跟踪|${name}`;
                              const active = selected.includes(key);
                              return (
                                <button
                                  type="button"
                                  key={key}
                                  className={`ue-chip${active ? ' is-selected' : ''}`}
                                  onClick={() => toggleField(key)}
                                >
                                  {name}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              {OTHER_SOURCES.map((src) => {
                const fields = ALL_FIELDS.filter((f) => f.source === src.source);
                const count = fields.filter((f) => selected.includes(f.key)).length;
                const expanded = !!openSources[src.source];
                return (
                  <div className="ue-source ue-source--other" key={src.source}>
                    <div className="ue-source-head">
                      <button
                        type="button"
                        className="ue-caret"
                        onClick={() => setOpenSources((prev) => ({ ...prev, [src.source]: !prev[src.source] }))}
                        aria-label="展开或收起"
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)' }} aria-hidden="true">
                          <path d="M1.5 3l3.5 4 3.5-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <span className="ue-source-name">{src.source}</span>
                      <span className="ue-source-count">{fields.length} 字段</span>
                      <label className="ue-check" onClick={(event) => event.stopPropagation()}>
                        <span
                          className={`ue-checkbox${count === fields.length ? ' is-checked' : count > 0 ? ' is-indeterminate' : ''}`}
                          onClick={() => toggleSource(fields)}
                        />
                        <span>全选</span>
                      </label>
                    </div>
                    {expanded ? (
                      <div className="ue-chips ue-chips--other">
                        {fields.map((f) => (
                          <button
                            type="button"
                            key={f.key}
                            className={`ue-chip${selected.includes(f.key) ? ' is-selected' : ''}`}
                            onClick={() => toggleField(f.key)}
                          >
                            {f.name}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ue-panel ue-panel--right">
            <div className="ue-panel-head">已选字段（拖拽排序导出顺序）</div>
            <div className="ue-panel-body">
              {selected.length === 0 ? (
                <div className="ue-empty">请从左侧选择需要导出的字段</div>
              ) : (
                selected.map((key, index) => {
                  const field = FIELD_MAP[key];
                  if (!field) return null;
                  return (
                    <div
                      key={key}
                      className="ue-selected-item"
                      draggable
                      onDragStart={(event) => {
                        dragIndex.current = index;
                        event.dataTransfer.effectAllowed = 'move';
                        try {
                          event.dataTransfer.setData('text/plain', key);
                        } catch {
                          // ignore
                        }
                      }}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault();
                        const from = dragIndex.current;
                        dragIndex.current = null;
                        if (from === null || from === index) return;
                        setSelected((prev) => {
                          const next = prev.slice();
                          const [moved] = next.splice(from, 1);
                          next.splice(index, 0, moved);
                          return next;
                        });
                      }}
                    >
                      <span className="ue-drag" aria-hidden="true">
                        <svg width="8" height="14" viewBox="0 0 8 14" fill="currentColor">
                          <circle cx="2" cy="2" r="1.2" /><circle cx="6" cy="2" r="1.2" />
                          <circle cx="2" cy="7" r="1.2" /><circle cx="6" cy="7" r="1.2" />
                          <circle cx="2" cy="12" r="1.2" /><circle cx="6" cy="12" r="1.2" />
                        </svg>
                      </span>
                      <span className="ue-index">{index + 1}</span>
                      <span className="ue-selected-source">{field.source}</span>
                      <span className="ue-selected-name">{field.name}</span>
                      {field.primary ? <span className="ue-primary-tag">主键</span> : null}
                      {field.primary ? null : (
                        <button
                          type="button"
                          className="ue-remove"
                          title="移除"
                          onClick={() => toggleField(key)}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
