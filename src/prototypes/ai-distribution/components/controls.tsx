import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronLeft, ChevronRight, HelpCircle, Loader2, Minus, Search, X } from 'lucide-react';
import type { DistTask, Store } from '../store/data';
import { STATUS_META, STORE_GROUPS, storeRemaining } from '../store/data';
import type { TaskStatus } from '../store/data';

function useOutside(ref: React.RefObject<HTMLElement | null>, onClose: () => void) {
    useEffect(() => {
        const onDown = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) onClose();
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [ref, onClose]);
}

export function CheckBox({ checked, partial }: { checked?: boolean; partial?: boolean }) {
    return (
        <span className={`ad-checkbox${checked ? ' is-checked' : ''}${!checked && partial ? ' is-partial' : ''}`}>
            {checked ? <Check size={11} strokeWidth={3} /> : !checked && partial ? <Minus size={11} strokeWidth={3} /> : null}
        </span>
    );
}

export function SimpleSelect({
    value,
    placeholder,
    options,
    onChange,
    width,
    size,
}: {
    value: string;
    placeholder?: string;
    options: string[];
    onChange: (value: string) => void;
    width?: number | string;
    size?: 'sm';
}) {
    const [open, setOpen] = useState(false);
    const [openUp, setOpenUp] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    useOutside(ref, () => setOpen(false));

    const toggle = () => {
        if (!open && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const menuHeight = Math.min(options.length * 32 + 12, 280);
            let limit = window.innerHeight;
            let node = triggerRef.current.parentElement;
            while (node) {
                const style = window.getComputedStyle(node);
                if (/(auto|scroll|hidden|clip)/.test(style.overflowY)) {
                    limit = node.getBoundingClientRect().bottom;
                    break;
                }
                node = node.parentElement;
            }
            setOpenUp(rect.bottom + menuHeight > limit && rect.top - menuHeight > 8);
        }
        setOpen((current) => !current);
    };

    return (
        <div className={`ad-select${size === 'sm' ? ' is-sm' : ''}`} ref={ref} style={{ width }}>
            <button ref={triggerRef} type="button" className={`ad-select-trigger${open ? ' is-open' : ''}`} onClick={toggle}>
                <span className={value ? 'ad-select-value' : 'ad-select-value is-placeholder'}>{value || placeholder || '请选择'}</span>
                <ChevronDown size={14} className="ad-chevron" />
            </button>
            {open && (
                <div className={`ad-select-menu${openUp ? ' is-up' : ''}`}>
                    {options.map((option) => (
                        <div
                            key={option}
                            className={`ad-select-option${option === value ? ' is-active' : ''}`}
                            onClick={() => {
                                onChange(option);
                                setOpen(false);
                            }}
                        >
                            <span>{option}</span>
                            {option === value && <Check size={13} />}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export function StoreMultiSelect({
    stores,
    tasks,
    value,
    onChange,
}: {
    stores: Store[];
    tasks: DistTask[];
    value: string[];
    onChange: (value: string[]) => void;
}) {
    const [open, setOpen] = useState(false);
    const [keyword, setKeyword] = useState('');
    const [activeGroupId, setActiveGroupId] = useState('');
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const ref = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const update = () => {
            const rect = triggerRef.current?.getBoundingClientRect();
            if (!rect) return;
            const width = Math.min(480, window.innerWidth - 32);
            const height = 324;
            const left = Math.max(16, Math.min(rect.left, window.innerWidth - width - 16));
            const top = rect.bottom + 6 + height > window.innerHeight - 16 ? Math.max(16, rect.top - height - 6) : rect.bottom + 6;
            setPosition({ top, left });
        };
        update();
        const onDown = (event: MouseEvent) => {
            const target = event.target as Node;
            if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
            setOpen(false);
            setKeyword('');
        };
        document.addEventListener('mousedown', onDown);
        window.addEventListener('resize', update);
        window.addEventListener('scroll', update, true);
        return () => {
            document.removeEventListener('mousedown', onDown);
            window.removeEventListener('resize', update);
            window.removeEventListener('scroll', update, true);
        };
    }, [open]);

    const groups = STORE_GROUPS.map((group) => ({
        ...group,
        stores: group.storeIds
            .map((storeId) => stores.find((store) => store.id === storeId))
            .filter((store): store is Store => Boolean(store)),
    })).filter((group) => group.stores.length > 0);
    const activeGroup = groups.find((group) => group.id === activeGroupId) || groups[0];
    const remainingOf = (store: Store) => storeRemaining(store, tasks);

    const names = value.map((id) => stores.find((store) => store.id === id)?.name).filter(Boolean) as string[];
    const label = names.length === 0 ? '请选择敦煌店铺' : names.length === 1 ? names[0] : `${names[0]} 等${names.length}家`;

    const toggleOpen = () => {
        if (!open) {
            const owner = groups.find((group) => group.stores.some((store) => value.includes(store.id)));
            setActiveGroupId(owner?.id || groups[0]?.id || '');
        }
        setOpen((current) => !current);
    };

    const toggleStore = (store: Store) => {
        if (value.includes(store.id)) {
            onChange(value.filter((id) => id !== store.id));
            return;
        }
        if (remainingOf(store) > 0) onChange([...value, store.id]);
    };

    const toggleGroup = (group: { stores: Store[] }) => {
        const selectable = group.stores.filter((store) => value.includes(store.id) || remainingOf(store) > 0);
        const ids = selectable.map((store) => store.id);
        const allOn = ids.length > 0 && ids.every((id) => value.includes(id));
        onChange(allOn ? value.filter((id) => !ids.includes(id)) : Array.from(new Set([...value, ...ids])));
    };

    const storeRow = (store: Store, groupName?: string) => {
        const remaining = remainingOf(store);
        const disabled = remaining <= 0 && !value.includes(store.id);
        return (
            <div
                key={store.id}
                className={`ad-filter-option${disabled ? ' is-disabled' : ''}`}
                onClick={() => toggleStore(store)}
            >
                <CheckBox checked={value.includes(store.id)} />
                <span className="ad-group-name">
                    {groupName ? <span className="ad-suggest-group">{groupName} / </span> : null}
                    {store.name}
                </span>
                {disabled ? <span className="ad-tag ad-tag-grey">已达上限</span> : <span className="ad-store-remain">可铺 {remaining}</span>}
            </div>
        );
    };

    const word = keyword.trim();
    const groupMatches = word ? groups.filter((group) => group.name.includes(word)) : [];
    const storeMatches = word
        ? groups.flatMap((group) =>
              group.stores.filter((store) => store.name.includes(word) || store.id.includes(word)).map((store) => ({ group, store })),
          )
        : [];

    return (
        <div className="ad-select ad-store-select" ref={ref}>
            <button ref={triggerRef} type="button" className={`ad-select-trigger${open ? ' is-open' : ''}`} onClick={toggleOpen}>
                <span className={names.length ? 'ad-select-value' : 'ad-select-value is-placeholder'}>{label}</span>
                <ChevronDown size={14} className="ad-chevron" />
            </button>
            {open &&
                createPortal(
                    <div
                        className="ad-select-menu ad-store-menu ad-group-menu"
                        ref={panelRef}
                        style={{ position: 'fixed', top: position.top, left: position.left, width: Math.min(480, window.innerWidth - 32) }}
                    >
                    <div className="ad-menu-search">
                        <Search size={13} />
                        <input
                            className="ad-menu-search-input"
                            autoFocus
                            placeholder="搜索分组 / 店铺"
                            value={keyword}
                            onChange={(event) => setKeyword(event.target.value)}
                        />
                    </div>
                    {word ? (
                        <div className="ad-store-list">
                            {groupMatches.map((group) => {
                                const hit = group.stores.filter((store) => value.includes(store.id)).length;
                                const checked = hit === group.stores.length;
                                return (
                                    <div key={`g-${group.id}`} className="ad-filter-option" onClick={() => toggleGroup(group)}>
                                        <CheckBox checked={checked} partial={hit > 0 && !checked} />
                                        <span className="ad-group-name">
                                            {group.name}（{group.stores.length} 家）
                                        </span>
                                    </div>
                                );
                            })}
                            {storeMatches.map(({ group, store }) => storeRow(store, group.name))}
                            {groupMatches.length === 0 && storeMatches.length === 0 ? (
                                <div className="ad-menu-empty">没有匹配的店铺</div>
                            ) : null}
                        </div>
                    ) : (
                        <div className="ad-group-cols">
                            <div className="ad-group-col">
                                {groups.map((group) => {
                                    const hit = group.stores.filter((store) => value.includes(store.id)).length;
                                    const checked = hit === group.stores.length;
                                    return (
                                        <div
                                            key={group.id}
                                            className={`ad-group-row${group.id === activeGroup?.id ? ' is-active' : ''}`}
                                            onClick={() => setActiveGroupId(group.id)}
                                        >
                                            <span
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    toggleGroup(group);
                                                }}
                                            >
                                                <CheckBox checked={checked} partial={hit > 0 && !checked} />
                                            </span>
                                            <span className="ad-group-name">{group.name}</span>
                                            <span className="ad-group-count">{group.stores.length} 家</span>
                                            <ChevronRight size={12} className="ad-group-caret" />
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="ad-group-col is-stores">
                                {activeGroup?.stores.map((store) => storeRow(store))}
                            </div>
                        </div>
                    )}
                    <div className="ad-menu-foot">
                        <span className="ad-muted">已达上限的店铺不可选</span>
                        <button type="button" className="ad-text-btn" onClick={() => onChange([])}>
                            清空
                        </button>
                    </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}

export function CategoryCell({ categories }: { categories: string[] }) {
    const [hover, setHover] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const ref = useRef<HTMLSpanElement>(null);
    const names = categories.map((path) => path.split(' / ').pop() || path);
    const shown = names.slice(0, 2);
    const extra = names.length - shown.length;

    const show = () => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        const width = 300;
        setPosition({ top: rect.top - 8, left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)) });
        setHover(true);
    };

    return (
        <span className="ad-cat-cell" ref={ref} onMouseEnter={show} onMouseLeave={() => setHover(false)}>
            {shown.join('、')}
            {extra > 0 ? <span className="ad-cat-more"> 等{names.length}个</span> : null}
            {hover && extra > 0
                ? createPortal(
                      <span className="ad-cat-pop" style={{ top: position.top, left: position.left }}>
                          {categories.map((path) => (
                              <span key={path} className="ad-cat-pop-line">
                                  {path}
                              </span>
                          ))}
                      </span>,
                      document.body,
                  )
                : null}
        </span>
    );
}

const STATUS_TIPS: Partial<Record<TaskStatus, string>> = {
    running: '超过半小时未匹配到合适的铺货商品将自动终止',
    terminating: '等待审核结果返回',
};

export function StatusTag({ status, tip }: { status: TaskStatus; tip?: string }) {
    const meta = STATUS_META[status];
    const ref = useRef<HTMLSpanElement>(null);
    const [popup, setPopup] = useState<{ top: number; left: number } | null>(null);
    const tipText = tip || STATUS_TIPS[status];
    return (
        <span
            ref={ref}
            className={`ad-tag ad-tag-${meta.tone}`}
            onMouseEnter={() => {
                if (!tipText) return;
                const rect = ref.current?.getBoundingClientRect();
                if (rect) setPopup({ top: rect.top - 7, left: rect.left + rect.width / 2 });
            }}
            onMouseLeave={() => setPopup(null)}
        >
            {status === 'running' || status === 'terminating' ? <Loader2 size={11} className="ad-spin" /> : null}
            {meta.label}
            {tipText ? <HelpCircle size={11} className="ad-tag-tip-icon" /> : null}
            {popup && tipText
                ? createPortal(
                      <span className="ad-tip-pop" style={{ top: popup.top, left: popup.left }}>
                          {tipText}
                      </span>,
                      document.body,
                  )
                : null}
        </span>
    );
}

export function Modal({
    title,
    width = 560,
    onClose,
    footer,
    children,
}: {
    title: React.ReactNode;
    width?: number;
    onClose: () => void;
    footer?: React.ReactNode;
    children: React.ReactNode;
}) {
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    return createPortal(
        <div
            className="ad-modal-mask"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="ad-modal" style={{ width }} role="dialog" aria-modal="true">
                <div className="ad-modal-head">
                    <div className="ad-modal-title">{title}</div>
                    <button type="button" className="ad-modal-close" aria-label="关闭" onClick={onClose}>
                        <X size={16} />
                    </button>
                </div>
                <div className="ad-modal-body">{children}</div>
                {footer ? <div className="ad-modal-foot">{footer}</div> : null}
            </div>
        </div>,
        document.body,
    );
}

function buildPages(pageCount: number, current: number) {
    if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
    const pages: number[] = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(pageCount - 1, current + 1);
    if (start > 2) pages.push(-1);
    for (let index = start; index <= end; index += 1) pages.push(index);
    if (end < pageCount - 1) pages.push(-1);
    pages.push(pageCount);
    return pages;
}

export function Pagination({
    total,
    page,
    pageSize,
    onPageChange,
    onPageSizeChange,
}: {
    total: number;
    page: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
}) {
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const pages = buildPages(pageCount, page);

    return (
        <div className="ad-pagination">
            <span className="ad-page-total">共 {total} 条</span>
            <div className="ad-page-right">
                <SimpleSelect
                    size="sm"
                    width={104}
                    value={`${pageSize} 条/页`}
                    options={['10 条/页', '20 条/页', '50 条/页']}
                    onChange={(value) => {
                        onPageSizeChange(Number(value.replace(/[^0-9]/g, '')) || 10);
                    }}
                />
                <button type="button" className="ad-page-btn" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                    <ChevronLeft size={14} />
                </button>
                {pages.map((item, index) =>
                    item === -1 ? (
                        <span className="ad-page-ellipsis" key={`e-${index}`}>
                            …
                        </span>
                    ) : (
                        <button
                            type="button"
                            key={item}
                            className={`ad-page-btn${item === page ? ' is-active' : ''}`}
                            onClick={() => onPageChange(item)}
                        >
                            {item}
                        </button>
                    ),
                )}
                <button type="button" className="ad-page-btn" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>
                    <ChevronRight size={14} />
                </button>
            </div>
        </div>
    );
}

export function Field({
    label,
    required,
    error,
    hint,
    children,
    className,
}: {
    label: string;
    required?: boolean;
    error?: string;
    hint?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={`ad-field${error ? ' is-error' : ''}${className ? ` ${className}` : ''}`}>
            <div className="ad-field-label">
                {required ? <span className="ad-required">*</span> : null}
                {label}
            </div>
            {children}
            {error ? <div className="ad-field-error">{error}</div> : hint ? <div className="ad-field-hint">{hint}</div> : null}
        </div>
    );
}
