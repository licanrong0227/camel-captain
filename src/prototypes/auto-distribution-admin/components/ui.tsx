import React from 'react';
import { createPortal } from 'react-dom';
import { useDist } from '../store/store';
import type { ActivityResult, ApproverStatus, ReviewStatus } from '../store/types';

export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'muted';

export const fmt = (n: number) => n.toLocaleString('en-US');

export const reviewMeta: Record<ReviewStatus, { label: string; tone: Tone }> = {
    pending: { label: '待审核', tone: 'warning' },
    approved: { label: '已通过', tone: 'success' },
    rejected: { label: '已驳回', tone: 'danger' },
};

export const activityMeta: Record<ActivityResult, { label: string; tone: Tone }> = {
    pending: { label: '待审核', tone: 'warning' },
    approved: { label: '已通过', tone: 'success' },
    rejected: { label: '已驳回', tone: 'danger' },
    withdrawn: { label: '已撤销', tone: 'info' },
};

export const approverMeta: Record<ApproverStatus, { label: string; tone: Tone }> = {
    pending: { label: '待审核', tone: 'warning' },
    approved: { label: '已通过', tone: 'success' },
    rejected: { label: '已驳回', tone: 'danger' },
    waiting: { label: '未开始', tone: 'info' },
};

export const memberTone = (memberType: string): Tone =>
    memberType === '金牌会员' ? 'warning' : memberType === '铜牌会员' ? 'info' : 'muted';

export function Thumb({ hue = 0, size = 40, placeholder = false }: { hue?: number; size?: number; placeholder?: boolean }) {
    return (
        <span
            className={`ada-thumb ${placeholder ? 'is-placeholder' : ''}`}
            style={{
                width: size,
                height: size,
                background: placeholder
                    ? '#f5f7fa'
                    : `linear-gradient(135deg, hsl(${hue} 46% 92%), hsl(${(hue + 28) % 360} 44% 80%))`,
            }}
        />
    );
}

export function Tag({ tone = 'info', children }: { tone?: Tone; children: React.ReactNode }) {
    return <span className={`ada-tag ada-tag-${tone}`}>{children}</span>;
}

export function Switch({
    checked,
    onChange,
    disabled,
    title,
}: {
    checked: boolean;
    onChange: (value: boolean) => void;
    disabled?: boolean;
    title?: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            title={title}
            className={`ada-switch ${checked ? 'is-on' : ''}`}
            onClick={() => onChange(!checked)}
        >
            <span className="ada-switch-knob" />
        </button>
    );
}

export function Progress({ used, total }: { used: number; total: number }) {
    const percent = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
    return (
        <div className="ada-progress" aria-label={`已用 ${percent}%`}>
            <div className={`ada-progress-inner ${percent >= 100 ? 'is-full' : ''}`} style={{ width: `${percent}%` }} />
        </div>
    );
}

export function Field({
    label,
    required,
    error,
    hint,
    children,
    className = '',
}: {
    label: React.ReactNode;
    required?: boolean;
    error?: string;
    hint?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={`ada-field ${error ? 'is-invalid' : ''} ${className}`}>
            <label className="ada-field-label">
                {required && <span className="ada-required">*</span>}
                {label}
            </label>
            <div className="ada-field-control">
                {children}
                {error && <div className="ada-field-error">{error}</div>}
                {!error && hint && <div className="ada-field-hint">{hint}</div>}
            </div>
        </div>
    );
}

export function HelpTip({ text }: { text: string }) {
    const ref = React.useRef<HTMLSpanElement | null>(null);
    const [pos, setPos] = React.useState<{ top: number; left: number } | null>(null);

    const show = () => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        const width = 260;
        const left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 8);
        setPos({ top: rect.top - 8, left });
    };

    const hide = () => setPos(null);

    return (
        <>
            <span
                ref={ref}
                className="ada-help"
                tabIndex={0}
                onMouseEnter={show}
                onMouseLeave={hide}
                onFocus={show}
                onBlur={hide}
                onClick={(event) => event.stopPropagation()}
            >
                ?
            </span>
            {pos &&
                createPortal(
                    <span
                        className="ada-help-tip"
                        role="tooltip"
                        style={{ top: pos.top, left: pos.left }}
                    >
                        {text}
                    </span>,
                    document.body,
                )}
        </>
    );
}

export function Dialog({
    open,
    title,
    width = 560,
    zIndex = 1000,
    onClose,
    footer,
    children,
}: {
    open: boolean;
    title: React.ReactNode;
    width?: number;
    zIndex?: number;
    onClose: () => void;
    footer?: React.ReactNode;
    children: React.ReactNode;
}) {
    if (!open) return null;
    return createPortal(
        <div className="ada-overlay" style={{ zIndex }}>
            <div className="ada-overlay-mask" />
            <div className="ada-dialog" role="dialog" aria-modal="true" style={{ width: `min(${width}px, calc(100vw - 32px))` }}>
                <div className="ada-dialog-header">
                    <span className="ada-dialog-title">{title}</span>
                    <button type="button" className="ada-dialog-close" onClick={onClose} aria-label="关闭">
                        ×
                    </button>
                </div>
                <div className="ada-dialog-body">{children}</div>
                {footer && <div className="ada-dialog-footer">{footer}</div>}
            </div>
        </div>,
        document.body,
    );
}

export function Drawer({
    open,
    title,
    width = 560,
    onClose,
    footer,
    children,
}: {
    open: boolean;
    title: React.ReactNode;
    width?: number;
    onClose: () => void;
    footer?: React.ReactNode;
    children: React.ReactNode;
}) {
    if (!open) return null;
    return createPortal(
        <div className="ada-overlay">
            <div className="ada-overlay-mask" />
            <div className="ada-drawer" role="dialog" aria-modal="true" style={{ width: `min(${width}px, 100vw)` }}>
                <div className="ada-dialog-header">
                    <span className="ada-dialog-title">{title}</span>
                    <button type="button" className="ada-dialog-close" onClick={onClose} aria-label="关闭">
                        ×
                    </button>
                </div>
                <div className="ada-drawer-body">{children}</div>
                {footer && <div className="ada-dialog-footer">{footer}</div>}
            </div>
        </div>,
        document.body,
    );
}

export function ConfirmDialog({
    open,
    title,
    children,
    confirmText = '确定',
    danger = false,
    onConfirm,
    onCancel,
}: {
    open: boolean;
    title: string;
    children: React.ReactNode;
    confirmText?: string;
    danger?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <Dialog
            open={open}
            title={title}
            width={440}
            onClose={onCancel}
            footer={
                <>
                    <button type="button" className="ada-btn" onClick={onCancel}>
                        取消
                    </button>
                    <button type="button" className={`ada-btn ${danger ? 'ada-btn-danger' : 'ada-btn-primary'}`} onClick={onConfirm}>
                        {confirmText}
                    </button>
                </>
            }
        >
            <div className="ada-confirm-text">{children}</div>
        </Dialog>
    );
}

export function EmptyState({ title, desc }: { title: string; desc?: string }) {
    return (
        <div className="ada-empty">
            <div className="ada-empty-icon">∅</div>
            <div className="ada-empty-title">{title}</div>
            {desc && <div className="ada-empty-desc">{desc}</div>}
        </div>
    );
}

export function Pagination({
    total,
    page,
    pageSize,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 20, 50],
}: {
    total: number;
    page: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
}) {
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, page), pageCount);
    const numbers: Array<number | 'ellipsis'> = [];
    if (pageCount <= 7) {
        for (let index = 1; index <= pageCount; index += 1) numbers.push(index);
    } else {
        numbers.push(1);
        if (current > 3) numbers.push('ellipsis');
        for (let index = Math.max(2, current - 1); index <= Math.min(pageCount - 1, current + 1); index += 1) {
            numbers.push(index);
        }
        if (current < pageCount - 2) numbers.push('ellipsis');
        numbers.push(pageCount);
    }
    return (
        <div className="ada-pagination">
            <span className="ada-pagination-total">共 {total} 条</span>
            {onPageSizeChange && (
                <select
                    className="ada-page-size"
                    value={pageSize}
                    onChange={(event) => onPageSizeChange(Number(event.target.value))}
                    aria-label="每页条数"
                >
                    {pageSizeOptions.map((size) => (
                        <option key={size} value={size}>
                            {size} 条/页
                        </option>
                    ))}
                </select>
            )}
            <button
                type="button"
                className="ada-page-btn"
                disabled={current <= 1}
                onClick={() => onPageChange(current - 1)}
                aria-label="上一页"
            >
                ‹
            </button>
            {numbers.map((item, index) =>
                item === 'ellipsis' ? (
                    <span key={`ellipsis-${index}`} className="ada-page-ellipsis">
                        …
                    </span>
                ) : (
                    <button
                        key={item}
                        type="button"
                        className={`ada-page-btn ${item === current ? 'is-active' : ''}`}
                        onClick={() => onPageChange(item)}
                    >
                        {item}
                    </button>
                ),
            )}
            <button
                type="button"
                className="ada-page-btn"
                disabled={current >= pageCount}
                onClick={() => onPageChange(current + 1)}
                aria-label="下一页"
            >
                ›
            </button>
        </div>
    );
}

export function ToastHost() {
    const { state, dispatch } = useDist();
    const toast = state.toast;

    React.useEffect(() => {
        if (!toast) return undefined;
        const timer = window.setTimeout(() => dispatch({ type: 'CLEAR_TOAST', id: toast.id }), 2200);
        return () => window.clearTimeout(timer);
    }, [toast?.id]);

    if (!toast) return null;
    return (
        <div className="ada-toast" role="status">
            <span className="ada-toast-icon">✓</span>
            {toast.text}
        </div>
    );
}
