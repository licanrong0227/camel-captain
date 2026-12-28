import React from 'react';
import { Copy } from 'lucide-react';
import { CircleCheckFilled, CircleCloseFilled, WarningFilled } from './icons';

export type ToastType = 'success' | 'warning' | 'error' | 'info';

export interface ToastState {
  id: number;
  type: ToastType;
  text: string;
}

export function ToastHost({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  const icon =
    toast.type === 'success' ? (
      <CircleCheckFilled size={16} color="#00B42A" />
    ) : toast.type === 'error' ? (
      <CircleCloseFilled size={16} color="#F53F3F" />
    ) : (
      <WarningFilled size={16} color="#FF7D29" />
    );
  return (
    <div className="mo-toast-wrap" key={toast.id}>
      <div className={`mo-toast mo-toast--${toast.type}`}>
        {icon}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  content,
  confirmText = '确定',
  cancelText = '取消',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  content: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="mo-overlay mo-overlay--confirm" onMouseDown={onCancel}>
      <div
        className="mo-confirm"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mo-confirm-head">
          <WarningFilled size={20} color="#FF7D29" />
          <span>{title}</span>
        </div>
        <div className="mo-confirm-body">{content}</div>
        <div className="mo-confirm-foot">
          <button type="button" className="mo-btn" onClick={onCancel}>
            {cancelText}
          </button>
          <button type="button" className="mo-btn mo-btn--primary" onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Flag({ code }: { code: string }) {
  if (code === 'US') {
    return (
      <svg className="mo-flag" width="17" height="12" viewBox="0 0 17 12" aria-hidden="true">
        <rect width="17" height="12" fill="#fff" />
        {[0, 2, 4, 6, 8, 10].map((y) => (
          <rect key={y} y={y} width="17" height="1" fill="#D9434E" />
        ))}
        <rect width="7" height="6" fill="#3B5BA9" />
        <circle cx="1.8" cy="1.6" r="0.45" fill="#fff" />
        <circle cx="3.6" cy="1.6" r="0.45" fill="#fff" />
        <circle cx="5.4" cy="1.6" r="0.45" fill="#fff" />
        <circle cx="2.7" cy="3" r="0.45" fill="#fff" />
        <circle cx="4.5" cy="3" r="0.45" fill="#fff" />
        <circle cx="1.8" cy="4.4" r="0.45" fill="#fff" />
        <circle cx="3.6" cy="4.4" r="0.45" fill="#fff" />
        <circle cx="5.4" cy="4.4" r="0.45" fill="#fff" />
      </svg>
    );
  }
  if (code === 'DE') {
    return (
      <svg className="mo-flag" width="17" height="12" viewBox="0 0 17 12" aria-hidden="true">
        <rect width="17" height="4" fill="#1C1C1C" />
        <rect y="4" width="17" height="4" fill="#D9434E" />
        <rect y="8" width="17" height="4" fill="#F2C94C" />
      </svg>
    );
  }
  if (code === 'UK' || code === 'GB') {
    return (
      <svg className="mo-flag" width="17" height="12" viewBox="0 0 17 12" aria-hidden="true">
        <rect width="17" height="12" fill="#2F4B8F" />
        <path d="M0 0L17 12M17 0L0 12" stroke="#fff" strokeWidth="2.4" />
        <path d="M0 0L17 12M17 0L0 12" stroke="#D9434E" strokeWidth="1" />
        <rect x="6.8" width="3.4" height="12" fill="#fff" />
        <rect y="4.3" width="17" height="3.4" fill="#fff" />
        <rect x="7.6" width="1.8" height="12" fill="#D9434E" />
        <rect y="5.1" width="17" height="1.8" fill="#D9434E" />
      </svg>
    );
  }
  if (code === 'FR') {
    return (
      <svg className="mo-flag" width="17" height="12" viewBox="0 0 17 12" aria-hidden="true">
        <rect width="5.67" height="12" fill="#3B5BA9" />
        <rect x="5.67" width="5.67" height="12" fill="#fff" />
        <rect x="11.33" width="5.67" height="12" fill="#D9434E" />
      </svg>
    );
  }
  return (
    <svg className="mo-flag" width="17" height="12" viewBox="0 0 17 12" aria-hidden="true">
      <rect width="17" height="12" fill="#D9DCE1" />
    </svg>
  );
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function Copyable({
  value,
  className,
  onCopied,
  children,
}: {
  value: string;
  className?: string;
  onCopied?: (value: string) => void;
  children?: React.ReactNode;
}) {
  if (!value || value === '-') return <span className={className}>{children ?? value}</span>;
  const handleCopy = (event: React.MouseEvent | React.KeyboardEvent) => {
    event.stopPropagation();
    void copyText(value).then((ok) => {
      if (ok) onCopied?.(value);
    });
  };
  return (
    <span
      className={`mo-copy${className ? ` ${className}` : ''}`}
      role="button"
      tabIndex={0}
      title="点击复制"
      onClick={handleCopy}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleCopy(event);
        }
      }}
    >
      <span className="mo-copy-text">{children ?? value}</span>
      <Copy size={11} className="mo-copy-icon" aria-hidden="true" />
    </span>
  );
}
