import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';

export function useClickOutside<T extends HTMLElement>(ref: React.RefObject<T>, open: boolean, onOutside: () => void) {
  const cbRef = useRef(onOutside);
  cbRef.current = onOutside;
  useEffect(() => {
    if (!open) return undefined;
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) cbRef.current();
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, ref]);
}

export type SelectOption = { label: string; value: string };

export function SelectBox({
  value,
  options,
  placeholder,
  width,
  onChange,
  dropUp,
  className,
}: {
  value: string;
  options: SelectOption[];
  placeholder: string;
  width?: number;
  onChange: (value: string) => void;
  dropUp?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, open, () => setOpen(false));
  const selected = options.find((o) => o.value === value);

  return (
    <div className={`odr-select${className ? ` ${className}` : ''}`} ref={ref} style={{ width }}>
      <button type="button" className={`odr-select-trigger${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)}>
        <span className={selected ? 'odr-select-value' : 'odr-select-placeholder'}>{selected ? selected.label : placeholder}</span>
        <ChevronDown className="odr-select-caret" size={14} strokeWidth={1.8} />
      </button>
      {open ? (
        <div className={`odr-dropdown-panel${dropUp ? ' is-drop-up' : ''}`}>
          {options.map((o) => (
            <div
              key={o.value}
              className={`odr-option${o.value === value ? ' is-selected' : ''}`}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              {o.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export type TagOption = { label: string; value: string; color?: string };

export function MultiSelectBox({
  value,
  options,
  placeholder,
  width,
  onChange,
}: {
  value: string[];
  options: TagOption[];
  placeholder: string;
  width?: number;
  onChange: (value: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, open, () => setOpen(false));
  const selectedOptions = options.filter((o) => value.includes(o.value));

  const toggle = (val: string) => {
    onChange(value.includes(val) ? value.filter((v) => v !== val) : [...value, val]);
  };

  return (
    <div className="odr-select" ref={ref} style={{ width }}>
      <button type="button" className={`odr-select-trigger odr-multi-trigger${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)}>
        {selectedOptions.length ? (
          <span className="odr-multi-value">
            <span
              className={`odr-mini-tag${selectedOptions[0].color ? ' is-colored' : ''}`}
              style={selectedOptions[0].color ? { color: selectedOptions[0].color, borderColor: selectedOptions[0].color } : undefined}
            >
              {selectedOptions[0].label}
            </span>
            {selectedOptions.length > 1 ? <span className="odr-mini-tag">+{selectedOptions.length - 1}</span> : null}
          </span>
        ) : (
          <span className="odr-select-placeholder">{placeholder}</span>
        )}
        <ChevronDown className="odr-select-caret" size={14} strokeWidth={1.8} />
      </button>
      {open ? (
        <div className="odr-dropdown-panel odr-multi-panel">
          {options.map((o) => {
            const checked = value.includes(o.value);
            return (
              <div key={o.value} className={`odr-option odr-option-check${checked ? ' is-selected' : ''}`} onClick={() => toggle(o.value)}>
                <span className={`odr-checkbox${checked ? ' is-checked' : ''}`}>
                  {checked ? (
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6.2L4.8 9L10 3.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </span>
                <span style={o.color ? { color: o.color } : undefined}>{o.label}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function StoreSelect({
  value,
  stores,
  placeholder,
  width,
  onChange,
}: {
  value: string[];
  stores: string[];
  placeholder: string;
  width?: number;
  onChange: (value: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, open, () => setOpen(false));

  const toggle = (name: string) => {
    onChange(value.includes(name) ? value.filter((v) => v !== name) : [...value, name]);
  };

  return (
    <div className="odr-select" ref={ref} style={{ width }}>
      <button type="button" className={`odr-select-trigger odr-multi-trigger${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)}>
        {value.length ? (
          <span className="odr-multi-value">
            <span className="odr-mini-tag">{value[0]}</span>
            {value.length > 1 ? <span className="odr-mini-tag">+{value.length - 1}</span> : null}
          </span>
        ) : (
          <span className="odr-select-placeholder">{placeholder}</span>
        )}
        <ChevronDown className="odr-select-caret" size={14} strokeWidth={1.8} />
      </button>
      {open ? (
        <div className="odr-dropdown-panel odr-store-panel">
          <div className="odr-option-group-title">快捷操作</div>
          <div className="odr-option odr-quick-option" onClick={() => onChange([...stores])}>
            全选
          </div>
          <div className="odr-option odr-quick-option" onClick={() => onChange([])}>
            取消全选
          </div>
          <div className="odr-option-group-title">店铺列表</div>
          {stores.map((name) => {
            const checked = value.includes(name);
            return (
              <div key={name} className={`odr-option odr-option-check${checked ? ' is-selected' : ''}`} onClick={() => toggle(name)}>
                <span className={`odr-checkbox${checked ? ' is-checked' : ''}`}>
                  {checked ? (
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6.2L4.8 9L10 3.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </span>
                <span>{name}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export type DateRangeValue = { start: string; end: string };

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function toDateStr(y: number, m: number, d: number) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}

function monthLabel(year: number, month: number) {
  return `${year} 年 ${month + 1} 月`;
}

function buildMonthCells(year: number, month: number) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cells: { date: string; day: number; type: 'prev' | 'cur' | 'next'; y: number; m: number }[] = [];
  for (let i = firstWeekday - 1; i >= 0; i -= 1) {
    const pm = month - 1;
    const py = pm < 0 ? year - 1 : year;
    const pmNorm = pm < 0 ? 11 : pm;
    const d = prevMonthDays - i;
    cells.push({ date: toDateStr(py, pmNorm, d), day: d, type: 'prev', y: py, m: pmNorm });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({ date: toDateStr(year, month, d), day: d, type: 'cur', y: year, m: month });
  }
  const rest = 42 - cells.length;
  const nextM = month + 1 > 11 ? 0 : month + 1;
  const nextY = month + 1 > 11 ? year + 1 : year;
  for (let d = 1; d <= rest; d += 1) {
    cells.push({ date: toDateStr(nextY, nextM, d), day: d, type: 'next', y: nextY, m: nextM });
  }
  return cells;
}

const WEEK_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

export function DateRangeBox({
  value,
  width,
  onChange,
}: {
  value: DateRangeValue;
  width?: number;
  onChange: (value: DateRangeValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const [temp, setTemp] = useState<DateRangeValue>(value);
  const [hover, setHover] = useState('');
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    setTemp(value);
    setHover('');
    const base = value.start || '2026-12-01';
    const [y, m] = base.split('-').map(Number);
    setViewYear(y || 2026);
    setViewMonth((m || 12) - 1);
  }, [open, value]);

  const nextPanel = useMemo(() => {
    const m = viewMonth + 1;
    return m > 11 ? { y: viewYear + 1, m: 0 } : { y: viewYear, m };
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const total = viewYear * 12 + viewMonth + delta;
    setViewYear(Math.floor(total / 12));
    setViewMonth(((total % 12) + 12) % 12);
  };

  const pickDate = (date: string) => {
    if (!temp.start || (temp.start && temp.end)) {
      setTemp({ start: date, end: '' });
      return;
    }
    if (date < temp.start) {
      const next = { start: date, end: temp.start };
      setTemp(next);
      onChange(next);
    } else {
      const next = { start: temp.start, end: date };
      setTemp(next);
      onChange(next);
    }
    setOpen(false);
  };

  const inRange = (date: string) => {
    const start = temp.start;
    const end = temp.end || (temp.start && hover && hover >= temp.start ? hover : '');
    if (!start || !end) return false;
    return date > start && date < end;
  };

  const renderPanel = (year: number, month: number, isLeft: boolean) => {
    const cells = buildMonthCells(year, month);
    return (
      <div className="odr-date-panel" key={`${year}-${month}`}>
        <div className="odr-date-panel-head">
          {isLeft ? (
            <button type="button" className="odr-date-nav" onClick={() => shiftMonth(-1)} aria-label="上个月">
              ‹
            </button>
          ) : (
            <span className="odr-date-nav-placeholder" />
          )}
          <span className="odr-date-panel-title">{monthLabel(year, month)}</span>
          {!isLeft ? (
            <button type="button" className="odr-date-nav" onClick={() => shiftMonth(1)} aria-label="下个月">
              ›
            </button>
          ) : (
            <span className="odr-date-nav-placeholder" />
          )}
        </div>
        <div className="odr-date-weeks">
          {WEEK_LABELS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="odr-date-grid">
          {cells.map((cell) => {
            const isStart = cell.date === temp.start;
            const isEnd = cell.date === temp.end;
            const range = inRange(cell.date);
            return (
              <button
                type="button"
                key={cell.date}
                className={`odr-date-cell${cell.type !== 'cur' ? ' is-other' : ''}${isStart || isEnd ? ' is-edge' : ''}${
                  range ? ' is-in-range' : ''
                }${cell.date === '2026-12-22' && !isStart && !isEnd ? ' is-today' : ''}`}
                onClick={() => pickDate(cell.date)}
                onMouseEnter={() => setHover(cell.date)}
              >
                <span>{cell.day}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="odr-select odr-date-box" ref={ref} style={{ width }}>
      <button type="button" className={`odr-select-trigger odr-date-trigger${open ? ' is-open' : ''}`} onClick={() => setOpen((v) => !v)}>
        <Calendar className="odr-date-icon" size={14} strokeWidth={1.7} />
        <span className={`odr-date-text${value.start ? ' is-set' : ''}`}>{value.start || '开始日期'}</span>
        <span className="odr-date-sep">至</span>
        <span className={`odr-date-text${value.end ? ' is-set' : ''}`}>{value.end || '结束日期'}</span>
      </button>
      {open ? (
        <div className="odr-date-dropdown">
          <div className="odr-date-panels">
            {renderPanel(viewYear, viewMonth, true)}
            {renderPanel(nextPanel.y, nextPanel.m, false)}
          </div>
          <div className="odr-date-footer">
            <button
              type="button"
              className="odr-date-clear"
              onClick={() => {
                const next = { start: '', end: '' };
                setTemp(next);
                onChange(next);
                setOpen(false);
              }}
            >
              清空
            </button>
            <button
              type="button"
              className="odr-date-confirm"
              onClick={() => {
                if (temp.start || temp.end) {
                  onChange({ start: temp.start, end: temp.end || temp.start });
                }
                setOpen(false);
              }}
            >
              确定
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
