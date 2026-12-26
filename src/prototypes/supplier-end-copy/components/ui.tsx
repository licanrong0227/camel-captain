import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

/* ===================== Toast ===================== */

export type ToastKind = 'success' | 'warning' | 'error' | 'info';

interface ToastState {
  id: number;
  msg: string;
  kind: ToastKind;
}

const ToastContext = createContext<(msg: string, kind?: ToastKind) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

const ToastIcon = ({ kind }: { kind: ToastKind }) => {
  if (kind === 'success') {
    return (
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="#67c23a" />
        <path d="m4.6 8.2 2.2 2.2 4.4-4.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 'warning') {
    return (
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="#e6a23c" />
        <path d="M8 4.4v4.4M8 11.4v.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'error') {
    return (
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="#f56c6c" />
        <path d="m5.4 5.4 5.2 5.2M10.6 5.4l-5.2 5.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="#909399" />
      <path d="M8 7.2v4M8 4.8v.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, kind: ToastKind = 'success') => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setToast({ id: Date.now(), msg, kind });
    timerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast
        ? createPortal(
            <div key={toast.id} className={`se-toast se-toast--${toast.kind}`} role="status">
              <ToastIcon kind={toast.kind} />
              <span>{toast.msg}</span>
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}

/* ===================== Modal ===================== */

interface ModalProps {
  title: string;
  width?: number | string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maskClosable?: boolean;
  className?: string;
  bodyStyle?: React.CSSProperties;
}

export function Modal({
  title,
  width = 520,
  onClose,
  children,
  footer,
  maskClosable = true,
  className = '',
  bodyStyle,
}: ModalProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="se-modal-mask"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && maskClosable) onClose();
      }}
    >
      <div
        className={`se-modal ${className}`}
        style={{ width }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="se-modal__header">
          <span className="se-modal__title">{title}</span>
          <button type="button" className="se-modal__close" aria-label="关闭" onClick={onClose}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="m3.5 3.5 9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="se-modal__body" style={bodyStyle}>
          {children}
        </div>
        {footer ? <div className="se-modal__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}

/* ===================== Alert ===================== */

export function Alert({
  type = 'info',
  message,
  className = '',
}: {
  type?: 'success' | 'warning' | 'info' | 'error';
  message: React.ReactNode;
  className?: string;
}) {
  const colorMap: Record<string, { bg: string; icon: string }> = {
    success: { bg: '#f0f9eb', icon: '#67c23a' },
    warning: { bg: '#fdf6ec', icon: '#e6a23c' },
    info: { bg: '#f4f4f5', icon: '#909399' },
    error: { bg: '#fef0f0', icon: '#f56c6c' },
  };
  const tone = colorMap[type];
  return (
    <div className={`se-alert se-alert--${type} ${className}`} style={{ backgroundColor: tone.bg }} role="alert">
      {type === 'warning' ? (
        <svg className="se-alert__icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill={tone.icon} />
          <path d="M8 4.4v4.4M8 11.4v.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ) : type === 'error' ? (
        <svg className="se-alert__icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill={tone.icon} />
          <path d="m5.4 5.4 5.2 5.2M10.6 5.4l-5.2 5.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ) : type === 'info' ? (
        <svg className="se-alert__icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill={tone.icon} />
          <path d="M8 7.2v4M8 4.8v.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ) : (
        <svg className="se-alert__icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill={tone.icon} />
          <path d="m4.6 8.2 2.2 2.2 4.4-4.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span className="se-alert__content">{message}</span>
    </div>
  );
}

/* ===================== Tag ===================== */

export function Tag({
  type = 'primary',
  effect = 'light',
  children,
  className = '',
}: {
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info';
  effect?: 'light' | 'plain' | 'dark';
  children: React.ReactNode;
  className?: string;
}) {
  return <span className={`se-tag se-tag--${type} se-tag--${effect} ${className}`}>{children}</span>;
}

/* ===================== Checkbox ===================== */

export function SeCheckbox({
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
  label,
  className = '',
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  label?: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`se-checkbox ${checked || indeterminate ? 'is-checked' : ''} ${disabled ? 'is-disabled' : ''} ${className}`}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={indeterminate ? 'mixed' : checked}
        disabled={disabled}
        className="se-checkbox__inner"
        onClick={(event) => {
          event.stopPropagation();
          if (!disabled) onChange(!checked);
        }}
      >
        {indeterminate ? (
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
            <path d="M2.5 6h7" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        ) : checked ? (
          <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
            <path d="m2.4 6.2 2.3 2.3 4.9-5" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </button>
      {label ? (
        <span
          className="se-checkbox__label"
          onClick={(event) => {
            event.stopPropagation();
            if (!disabled) onChange(!checked);
          }}
        >
          {label}
        </span>
      ) : null}
    </span>
  );
}

/* ===================== Select ===================== */

export interface SelectOption {
  label: string;
  value: string | number;
}

interface SelectProps {
  value: string | number | Array<string | number> | null | undefined;
  options: SelectOption[];
  onChange: (value: any) => void;
  placeholder?: string;
  multiple?: boolean;
  filterable?: boolean;
  allowCreate?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
  emptyText?: string;
}

export function Select({
  value,
  options,
  onChange,
  placeholder = '请选择',
  multiple = false,
  filterable = false,
  allowCreate = false,
  clearable = false,
  disabled = false,
  style,
  className = '',
  emptyText = '无数据',
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
        setFilterText('');
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const selectedValues = useMemo<Array<string | number>>(() => {
    if (multiple) return Array.isArray(value) ? value : [];
    return value === null || value === undefined || value === '' ? [] : [value as string | number];
  }, [value, multiple]);

  const selectedOptions = selectedValues.map((item) => {
    const found = options.find((opt) => String(opt.value) === String(item));
    return found || { label: String(item), value: item };
  });

  const filteredOptions = useMemo(() => {
    const keyword = filterText.trim().toLowerCase();
    const base = keyword
      ? options.filter((opt) => String(opt.label).toLowerCase().includes(keyword))
      : options;
    if (allowCreate && keyword && !options.some((opt) => String(opt.value).toLowerCase() === keyword)) {
      return [{ label: filterText.trim(), value: filterText.trim(), __create: true }, ...base];
    }
    return base;
  }, [options, filterText, allowCreate]);

  const pick = (opt: SelectOption) => {
    if (multiple) {
      const next = selectedValues.some((item) => String(item) === String(opt.value))
        ? selectedValues.filter((item) => String(item) !== String(opt.value))
        : [...selectedValues, opt.value];
      onChange(next);
      setFilterText('');
      if (allowCreate) setOpen(false);
    } else {
      onChange(opt.value);
      setOpen(false);
      setFilterText('');
    }
  };

  const removeValue = (item: string | number) => {
    onChange(selectedValues.filter((v) => String(v) !== String(item)));
  };

  const hasValue = selectedOptions.length > 0;

  return (
    <div
      ref={wrapRef}
      className={`se-select ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${className}`}
      style={style}
    >
      <div
        className="se-select__trigger"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setOpen((prev) => !prev);
          }
          if (event.key === 'Escape') setOpen(false);
        }}
      >
        <div className="se-select__value">
          {hasValue ? (
            multiple ? (
              <>
                {selectedOptions.slice(0, 1).map((opt) => (
                  <span key={String(opt.value)} className="se-select__tag">
                    {opt.label}
                    <button
                      type="button"
                      aria-label={`移除 ${opt.label}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        removeValue(opt.value);
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {selectedOptions.length > 1 ? (
                  <span className="se-select__tag se-select__tag--more">+{selectedOptions.length - 1}</span>
                ) : null}
              </>
            ) : (
              <span className="se-select__single">{selectedOptions[0].label}</span>
            )
          ) : (
            <span className="se-select__placeholder">{placeholder}</span>
          )}
        </div>
        {clearable && hasValue && !disabled ? (
          <button
            type="button"
            className="se-select__clear"
            aria-label="清空"
            onClick={(event) => {
              event.stopPropagation();
              onChange(multiple ? [] : '');
            }}
          >
            ×
          </button>
        ) : null}
        <svg className="se-select__arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path d="m2.2 4.2 3.8 3.8 3.8-3.8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {open ? (
        <div className="se-select__dropdown" role="listbox">
          {filterable ? (
            <div className="se-select__filter">
              <input
                autoFocus
                value={filterText}
                placeholder="请输入关键词"
                onChange={(event) => setFilterText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && filteredOptions.length > 0) {
                    event.preventDefault();
                    pick(filteredOptions[0]);
                  }
                }}
              />
            </div>
          ) : null}
          <div className="se-select__options">
            {filteredOptions.length === 0 ? (
              <div className="se-select__empty">{emptyText}</div>
            ) : (
              filteredOptions.map((opt) => {
                const active = selectedValues.some((item) => String(item) === String(opt.value));
                return (
                  <div
                    key={`${String(opt.value)}-${String(opt.label)}`}
                    role="option"
                    aria-selected={active}
                    className={`se-select__option ${active ? 'is-selected' : ''} ${
                      (opt as any).__create ? 'is-create' : ''
                    }`}
                    onClick={() => pick(opt)}
                  >
                    {(opt as any).__create ? `创建「${opt.label}」` : opt.label}
                    {active ? (
                      <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                        <path d="m2.4 6.2 2.3 2.3 4.9-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ===================== Input wrapper ===================== */

export function ClearableInput({
  value,
  onChange,
  placeholder,
  disabled = false,
  onDoubleClick,
  onEnter,
  width,
  maxLength,
  suffix,
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  onDoubleClick?: () => void;
  onEnter?: () => void;
  width?: number | string;
  maxLength?: number;
  suffix?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`se-input ${disabled ? 'is-disabled' : ''} ${className}`}
      style={{ width }}
      onDoubleClick={onDoubleClick}
    >
      <input
        className="se-input__inner"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && onEnter) onEnter();
        }}
      />
      {value && !disabled ? (
        <button
          type="button"
          className="se-input__clear"
          aria-label="清空"
          onClick={() => onChange('')}
        >
          ×
        </button>
      ) : null}
      {suffix ? <span className="se-input__suffix">{suffix}</span> : null}
    </div>
  );
}
