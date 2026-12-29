import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';

export function SelectBox({
  value,
  options,
  onChange,
  width,
  className = '',
  size = 'default',
  portal = false,
  placement = 'bottom',
  placeholder = '',
  allowClear = false,
  disabled = false,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  width?: number;
  className?: string;
  size?: 'default' | 'small';
  portal?: boolean;
  placement?: 'bottom' | 'top';
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState<{ left: number; top: number; minWidth: number } | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (ref.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown, true);
    return () => document.removeEventListener('mousedown', onDown, true);
  }, [open]);

  useEffect(() => {
    if (!open || !portal) return undefined;
    const update = () => {
      const btn = btnRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      setMenuPos({ left: r.left, top: r.bottom + 4, minWidth: r.width });
    };
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [open, portal]);

  const toggle = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const btn = btnRef.current;
    if (btn) {
      const r = btn.getBoundingClientRect();
      const menuHeight = Math.min(options.length * 34 + 12, 260);
      const spaceBelow = window.innerHeight - r.bottom - 8;
      const top = spaceBelow >= menuHeight || r.top < spaceBelow ? r.bottom + 4 : Math.max(8, r.top - menuHeight - 4);
      setMenuPos({ left: r.left, top, minWidth: r.width });
    }
    setOpen(true);
  };

  const menu = open && !disabled && (!portal || menuPos) ? (
    <div
      className={`mo-select-menu${portal ? ' mo-select-menu--portal' : ''}${
        placement === 'top' ? ' mo-select-menu--top' : ''
      }`}
      ref={menuRef}
      style={portal && menuPos ? { left: menuPos.left, top: menuPos.top, minWidth: menuPos.minWidth } : undefined}
    >
      {options.map((opt) => (
        <button
          type="button"
          key={opt}
          className={`mo-select-option${opt === value ? ' is-selected' : ''}`}
          onClick={() => {
            onChange(opt);
            setOpen(false);
          }}
        >
          <span>{opt}</span>
          {opt === value ? <Check size={13} /> : null}
        </button>
      ))}
    </div>
  ) : null;

  return (
    <div className={`mo-select-wrap ${className}`} style={width ? { width } : undefined} ref={ref}>
      <button
        type="button"
        ref={btnRef}
        disabled={disabled}
        className={`mo-select${size === 'small' ? ' mo-select--small' : ''}${open ? ' is-open' : ''}${
          disabled ? ' is-disabled' : ''
        }`}
        onClick={toggle}
      >
        <span className={`mo-select-value${!value && placeholder ? ' is-placeholder' : ''}`}>
          {value || placeholder}
        </span>
        {allowClear && value && !disabled ? (
          <span
            className="mo-select-clear"
            role="button"
            aria-label="清空"
            onClick={(event) => {
              event.stopPropagation();
              onChange('');
              setOpen(false);
            }}
          >
            <X size={12} />
          </span>
        ) : null}
        <ChevronDown size={14} className="mo-select-caret" />
      </button>
      {portal ? (menu ? createPortal(menu, document.body) : null) : menu}
    </div>
  );
}
