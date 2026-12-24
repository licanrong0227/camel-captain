import React, { useEffect, useRef, useState } from 'react';

export interface SelectOption {
  label: string;
  value: string | number;
  icon?: string;
}

interface SelectProps {
  value: any;
  options: SelectOption[];
  placeholder?: string;
  width?: number | string;
  clearable?: boolean;
  multiple?: boolean;
  collapseTags?: boolean;
  filterable?: boolean;
  disabled?: boolean;
  onChange: (value: any) => void;
}

function isEmpty(value: any): boolean {
  return value === undefined || value === null || value === '';
}

export function Select({
  value,
  options,
  placeholder = '请选择',
  width = 140,
  clearable = false,
  multiple = false,
  collapseTags = false,
  filterable = false,
  disabled = false,
  onChange,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const [keyword, setKeyword] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
        setKeyword('');
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    if (open && filterable && searchRef.current) searchRef.current.focus();
  }, [open, filterable]);

  const selectedValues: (string | number)[] = multiple
    ? Array.isArray(value) ? value : []
    : isEmpty(value) ? [] : [value];
  const selectedOptions = selectedValues
    .map((v) => options.find((o) => String(o.value) === String(v)))
    .filter(Boolean) as SelectOption[];
  const hasValue = selectedOptions.length > 0;

  const filteredOptions = filterable && keyword
    ? options.filter((o) => o.label.toLowerCase().includes(keyword.toLowerCase()))
    : options;

  const toggleOption = (option: SelectOption) => {
    if (multiple) {
      const exists = selectedValues.some((v) => String(v) === String(option.value));
      const next = exists
        ? selectedValues.filter((v) => String(v) !== String(option.value))
        : [...selectedValues, option.value];
      onChange(next);
    } else {
      onChange(option.value);
      setOpen(false);
      setKeyword('');
    }
  };

  const clearValue = (event: React.MouseEvent) => {
    event.stopPropagation();
    onChange(multiple ? [] : '');
  };

  const toggleOpen = () => {
    if (disabled) return;
    if (!open && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      setDropUp(rect.top + rect.height / 2 > viewportHeight / 2);
    }
    setOpen((v) => !v);
  };

  return (
    <div className="pt-select" ref={rootRef} style={{ width }}>
      <div
        className={`pt-select-box${open ? ' is-open' : ''}${disabled ? ' is-disabled' : ''}`}
        onClick={toggleOpen}
        role="combobox"
        aria-expanded={open}
      >
        <div className="pt-select-value">
          {multiple && hasValue ? (
            collapseTags ? (
              <span className="pt-select-tag">
                {selectedOptions[0].label}
                {selectedOptions.length > 1 ? ` +${selectedOptions.length - 1}` : ''}
              </span>
            ) : (
              selectedOptions.map((o) => (
                <span className="pt-select-tag" key={String(o.value)}>
                  {o.label}
                </span>
              ))
            )
          ) : !multiple && hasValue ? (
            <span className="pt-select-text">{selectedOptions[0].label}</span>
          ) : (
            <span className="pt-select-placeholder">{placeholder}</span>
          )}
        </div>
        <span className="pt-select-suffix">
          {clearable && hasValue && !disabled ? (
            <span
              className="pt-select-clear"
              onClick={clearValue}
              title="清空"
              role="button"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="6" fill="#c0c4cc" />
                <path d="M4 4l4 4M8 4l-4 4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </span>
          ) : null}
          <svg
            className={`pt-select-arrow${open ? ' is-open' : ''}`}
            width="12"
            height="12"
            viewBox="0 0 12 12"
            aria-hidden="true"
          >
            <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      {open ? (
        <div className={`pt-select-dropdown${dropUp ? ' is-up' : ''}`}>
          {filterable ? (
            <div className="pt-select-search">
              <input
                ref={searchRef}
                value={keyword}
                placeholder="请输入关键字"
                onChange={(event) => setKeyword(event.target.value)}
                onClick={(event) => event.stopPropagation()}
              />
            </div>
          ) : null}
          <div className="pt-select-options">
            {filteredOptions.map((option) => {
              const selected = selectedValues.some((v) => String(v) === String(option.value));
              return (
                <div
                  key={String(option.value)}
                  className={`pt-select-option${selected ? ' is-selected' : ''}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    toggleOption(option);
                  }}
                >
                  <span>{option.label}</span>
                  {selected ? (
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="M2 6.2l2.6 2.6L10 3.4" fill="none" stroke="#ff781f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </div>
              );
            })}
            {filteredOptions.length === 0 ? <div className="pt-select-empty">无匹配数据</div> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
