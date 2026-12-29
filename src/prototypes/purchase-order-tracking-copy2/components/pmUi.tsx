import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy } from 'lucide-react';
import { Select, type SelectOption } from './Select';
import {
  EXECUTION_STATUS_LABELS,
  PO_STATUS_LABELS,
  PURCHASE_METHOD_LABELS,
  computePoStatus,
  type ExecutionStatus,
  type PurchaseMethod,
  type PurchaseOrder,
} from '../data/inboundPurchaseManagement';

export function Checkbox({
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <span
      className={`pt-checkbox${checked ? ' is-checked' : ''}${indeterminate ? ' is-indeterminate' : ''}`}
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-disabled={disabled}
      style={disabled ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
      onClick={(event) => {
        event.stopPropagation();
        if (!disabled) onChange();
      }}
    >
      {checked ? (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.2 6.2l2.6 2.6L9.8 3.6" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : indeterminate ? (
        <span className="pt-checkbox-minus" />
      ) : null}
    </span>
  );
}

export function MethodTag({ method }: { method: PurchaseMethod }) {
  return <span className={`pm-tag pm-tag--${method}`}>{PURCHASE_METHOD_LABELS[method]}</span>;
}

export function PoStatusTag({ po }: { po: PurchaseOrder }) {
  const status = computePoStatus(po);
  const reason =
    status === 'void'
      ? po.voidReason || '采购单已作废'
      : status === 'archived'
        ? `归档时间：${po.archivedAt || '-'}`
        : '';
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<{ left: number; top: number } | null>(null);
  const showTip = () => {
    if (!reason) return;
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const half = 140;
    const left = Math.min(Math.max(rect.left + rect.width / 2, half), window.innerWidth - half);
    setTip({ left, top: rect.top - 8 });
  };
  const hideTip = () => setTip(null);
  return (
    <>
      <span
        ref={anchorRef}
        className={`pm-tag pm-tag--${status}${reason ? ' is-tip' : ''}`}
        tabIndex={reason ? 0 : undefined}
        onMouseEnter={showTip}
        onMouseLeave={hideTip}
        onFocus={showTip}
        onBlur={hideTip}
      >
        {PO_STATUS_LABELS[status]}
        {reason ? <span className="pm-tag__warn">!</span> : null}
      </span>
      {tip
        ? createPortal(
            <span className="pm-status-tip" role="tooltip" style={{ left: tip.left, top: tip.top }}>
              {reason}
            </span>,
            document.body,
          )
        : null}
    </>
  );
}

const EXEC_STATUS_TONE: Record<ExecutionStatus, string> = {
  pending_order: 'gray',
  pending_payment: 'warn',
  pending_ship: 'blue',
  pending_confirm: 'warn',
  pending_backfill: 'warn',
  in_transit: 'blue',
  pending_inbound: 'blue',
  inbound: 'success',
  abnormal: 'danger',
  void: 'gray',
};

export function ExecStatusTag({ status }: { status: ExecutionStatus }) {
  return (
    <span className={`pm-tag pm-tag--${EXEC_STATUS_TONE[status]}`}>
      {EXECUTION_STATUS_LABELS[status]}
    </span>
  );
}

export function PayTag({ status }: { status: 'paid' | 'unpaid' | 'na' }) {
  if (status === 'na') return null;
  return (
    <span className={`pm-tag ${status === 'paid' ? 'pm-tag--success' : 'pm-tag--warn'}`}>
      {status === 'paid' ? '已付款' : '未付款'}
    </span>
  );
}

export type ToastType = 'success' | 'warning' | 'error' | 'info';
export interface ToastState {
  id: number;
  type: ToastType;
  text: string;
}

const TOAST_ICONS: Record<ToastType, React.ReactNode> = {
  success: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#67c23a" />
      <path d="M4.2 8.2l2.6 2.6L11.8 5.6" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  error: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#f56c6c" />
      <path d="M5 5l6 6M11 5l-6 6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#e6a23c" />
      <path d="M8 4.2v5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="11.4" r="1" fill="#fff" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#909399" />
      <path d="M8 7.2v4.4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="4.8" r="1" fill="#fff" />
    </svg>
  ),
};

export function Toast({ toast }: { toast: ToastState | null }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!toast) {
      setVisible(false);
      return undefined;
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 2600);
    return () => window.clearTimeout(timer);
  }, [toast?.id]);
  if (!toast || !visible) return null;
  return (
    <div className="pt-toast-wrap" key={`toast-${toast.id}`}>
      <div className={`pt-toast pt-toast--${toast.type}`}>
        {TOAST_ICONS[toast.type]}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const notify = (type: ToastType, text: string) => {
    setToast({ id: Date.now() + Math.floor(Math.random() * 1000), type, text });
  };
  return { toast, notify };
}

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { label: '10 条/页', value: 10 },
  { label: '20 条/页', value: 20 },
  { label: '50 条/页', value: 50 },
];

export function Pagination({
  total,
  page,
  pageSize,
  onChange,
}: {
  total: number;
  page: number;
  pageSize: number;
  onChange: (page: number, pageSize: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pages: (number | string)[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i += 1) pages.push(i);
  } else if (safePage <= 4) {
    pages.push(1, 2, 3, 4, 5, '...', totalPages);
  } else if (safePage >= totalPages - 3) {
    pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
  } else {
    pages.push(1, '...', safePage - 1, safePage, safePage + 1, '...', totalPages);
  }
  return (
    <div className="pt-pagination">
      <span className="pt-pagination-total">共 {total} 条</span>
      <Select
        value={pageSize}
        options={PAGE_SIZE_OPTIONS}
        width={104}
        onChange={(v) => onChange(1, Number(v) || 10)}
      />
      <button
        type="button"
        className="pt-page-btn pt-page-nav"
        disabled={safePage <= 1}
        onClick={() => onChange(safePage - 1, pageSize)}
        aria-label="上一页"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M7.5 2.5L4 6l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {pages.map((item, index) =>
        typeof item === 'number' ? (
          <button
            type="button"
            key={item}
            className={`pt-page-btn${item === safePage ? ' is-active' : ''}`}
            onClick={() => onChange(item, pageSize)}
          >
            {item}
          </button>
        ) : (
          <span className="pt-page-more" key={`more-${index}`}>
            …
          </span>
        ),
      )}
      <button
        type="button"
        className="pt-page-btn pt-page-nav"
        disabled={safePage >= totalPages}
        onClick={() => onChange(safePage + 1, pageSize)}
        aria-label="下一页"
      >
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M4.5 2.5L8 6l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

export function GoodsCell({
  image,
  title,
  productCode,
  skuSpec,
  extra,
  onPreview,
  onCopyProductCode,
}: {
  image: string;
  title: string;
  productCode?: string;
  skuSpec?: string;
  extra?: React.ReactNode;
  onPreview?: (src: string) => void;
  onCopyProductCode?: (code: string) => void;
}) {
  return (
    <div className="pm-goods">
      {image ? (
        <img
          className="pm-goods__img"
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          onClick={(event) => {
            event.stopPropagation();
            if (onPreview) onPreview(image);
          }}
        />
      ) : (
        <span className="pm-goods__img" />
      )}
      <div className="pm-goods__main">
        <div className="pm-goods__title" title={title}>
          {title}
        </div>
        <div className="pm-goods__meta">
          {productCode ? (
            <span className="pm-goods__meta-item">
              <span className="pm-goods__meta-label">编码</span>
              {onCopyProductCode ? (
                <button
                  type="button"
                  className="pt-inline-copy"
                  title="点击复制线上产品编码"
                  onClick={(event) => {
                    event.stopPropagation();
                    onCopyProductCode(productCode);
                  }}
                >
                  <span className="pt-inline-copy__text">{productCode}</span>
                  <Copy size={11} className="pt-inline-copy__icon" aria-hidden="true" />
                </button>
              ) : (
                <b>{productCode}</b>
              )}
            </span>
          ) : null}
          {skuSpec ? (
            <span className="pm-goods__meta-item">
              <span className="pm-goods__meta-label">SKU</span>
              <b>{skuSpec}</b>
            </span>
          ) : null}
        </div>
        {extra}
      </div>
    </div>
  );
}

export function EmptyBlock({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="pm-empty">
      <div className="pm-empty__title">{title}</div>
      {desc ? <div className="pm-empty__desc">{desc}</div> : null}
    </div>
  );
}
