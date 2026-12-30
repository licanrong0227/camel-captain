import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, X } from 'lucide-react';
import { CATEGORY_TOP_LEVELS } from '../data/categories';

function ElCheckbox({ checked, indeterminate }: { checked?: boolean; indeterminate?: boolean }) {
  const cls =
    'adv-cb__input' +
    (checked ? ' is-checked' : '') +
    (indeterminate && !checked ? ' is-indeterminate' : '');
  return (
    <span className="adv-cb">
      <span className={cls}>
        <span className="adv-cb__inner" />
      </span>
    </span>
  );
}

function HighlightWord({ text, word }: { text: string; word: string }) {
  if (!word) return <>{text}</>;
  const parts = text.split(word);
  return (
    <>
      {parts.map((part, i) => (
        <React.Fragment key={i}>
          {part}
          {i < parts.length - 1 && <em>{word}</em>}
        </React.Fragment>
      ))}
    </>
  );
}

export function CategoryCascader({
  value,
  onChange,
  width = 250,
  placeholder = '请选择类目',
}: {
  value: string[];
  onChange: (next: string[]) => void;
  width?: number;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hover, setHover] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
      close();
    };
    const onScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (target && (rootRef.current?.contains(target) || dropdownRef.current?.contains(target))) return;
      close();
    };
    const onResize = () => close();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      event.preventDefault();
      close();
    };
    document.addEventListener('mousedown', onDown, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const word = query.trim();
  const options = useMemo(
    () => (word ? CATEGORY_TOP_LEVELS.filter((label) => label.includes(word)) : CATEGORY_TOP_LEVELS),
    [word],
  );

  const checkedKeys = useMemo(() => new Set(value), [value]);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const box = boxRef.current;
    const dd = dropdownRef.current;
    if (!box || !dd) return;
    const r = box.getBoundingClientRect();
    const dw = dd.offsetWidth;
    const dh = dd.offsetHeight;
    let left = r.left;
    if (left + dw > window.innerWidth - 8) left = Math.max(8, window.innerWidth - dw - 8);
    let top = r.bottom + 4;
    if (top + dh > window.innerHeight - 8 && r.top - dh - 4 >= 8) top = r.top - dh - 4;
    setPos({ left, top });
  }, [open, word, value.length, options.length]);

  const toggleOption = (label: string) => {
    onChange(checkedKeys.has(label) ? value.filter((item) => item !== label) : [...value, label]);
  };

  const dropdown =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="adv-cascader__dropdown"
            ref={dropdownRef}
            style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: -9999 }}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="adv-cascader__panel">
              {options.length > 0 ? (
                <div className="adv-cascader__menu" style={{ width: 200 }}>
                  <ul className="adv-cascader__list">
                    {options.map((label) => {
                      const checked = checkedKeys.has(label);
                      return (
                        <li
                          key={label}
                          role="menuitem"
                          className={'adv-cascader__node' + (checked ? ' is-checked' : '')}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => toggleOption(label)}
                        >
                          <span className="adv-cascader__node-check">
                            <ElCheckbox checked={checked} />
                          </span>
                          <span className="adv-cascader__node-label" title={label}>
                            <HighlightWord text={label} word={word} />
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : (
                <p className="adv-cascader__empty">无匹配数据</p>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div
      className={'adv-cascader' + (open ? ' is-focus' : '')}
      style={{ width }}
      ref={rootRef}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div
        className="adv-cascader__box"
        ref={boxRef}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <div className="adv-cascader__tags">
          {value.length > 0 ? (
            <span className="adv-cascader__tag" title={value[0]}>
              <span className="adv-cascader__tag-text">{value[0]}</span>
              <i
                className="adv-cascader__tag-close"
                onClick={(event) => {
                  event.stopPropagation();
                  onChange(value.slice(1));
                }}
              >
                <X size={10} strokeWidth={2.5} />
              </i>
            </span>
          ) : null}
          {value.length > 1 ? (
            <span
              className="adv-cascader__tag adv-cascader__tag--more"
              title={value.slice(1).join('、')}
            >
              <span className="adv-cascader__tag-text">+ {value.length - 1}</span>
              <i
                className="adv-cascader__tag-close"
                onClick={(event) => {
                  event.stopPropagation();
                  onChange([]);
                }}
              >
                <X size={10} strokeWidth={2.5} />
              </i>
            </span>
          ) : null}
          <input
            className="adv-cascader__input"
            value={query}
            placeholder={value.length ? '' : placeholder}
            onClick={(event) => event.stopPropagation()}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Backspace' && !query && value.length) onChange(value.slice(0, -1));
              if (event.key === 'Escape') close();
            }}
          />
        </div>
        <span className="adv-cascader__suffix">
          {hover && value.length > 0 ? (
            <i
              className="adv-cascader__clear"
              onClick={(event) => {
                event.stopPropagation();
                onChange([]);
              }}
            >
              <X size={10} strokeWidth={3} />
            </i>
          ) : (
            <ChevronDown size={14} className="adv-cascader__arrow" />
          )}
        </span>
      </div>
      {dropdown}
    </div>
  );
}
