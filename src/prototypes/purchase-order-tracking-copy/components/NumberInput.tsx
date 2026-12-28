import React from 'react';

export interface NumberInputProps {
  value: string;
  onChange: (next: string) => void;
  mode?: 'integer' | 'amount';
  min?: number;
  max?: number;
  allowNegative?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  unit?: string;
  placeholder?: string;
  ariaLabel?: string;
  error?: boolean;
  compact?: boolean;
  autoFocus?: boolean;
  className?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function filterAmount(raw: string): string {
  let text = raw.replace(/[^\d.]/g, '');
  const dot = text.indexOf('.');
  if (dot !== -1) {
    text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  }
  if (text.startsWith('.')) text = `0${text}`;
  return text;
}

function filterValue(raw: string, mode: 'integer' | 'amount', allowNegative: boolean): string {
  if (mode === 'integer') return raw.replace(/[^\d]/g, '');
  if (!allowNegative) return filterAmount(raw);
  const negative = raw.trim().startsWith('-');
  const cleaned = filterAmount(raw.replace(/-/g, ''));
  if (!negative) return cleaned;
  return cleaned ? `-${cleaned}` : '-';
}

export function NumberInput({
  value,
  onChange,
  mode = 'integer',
  min,
  max,
  allowNegative = false,
  disabled = false,
  readOnly = false,
  unit,
  placeholder,
  ariaLabel,
  error = false,
  compact = false,
  autoFocus = false,
  className = '',
  onKeyDown,
  onBlur,
}: NumberInputProps) {
  const current = Number(value);
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const lowerBound = min !== undefined ? min : allowNegative ? undefined : 0;
  const minusDisabled = disabled || readOnly || (lowerBound !== undefined && safeCurrent <= lowerBound);
  const plusDisabled = disabled || readOnly || (max !== undefined && safeCurrent >= max);

  const step = (delta: number) => {
    if (disabled || readOnly) return;
    let next = safeCurrent + delta;
    if (lowerBound !== undefined) next = Math.max(lowerBound, next);
    if (max !== undefined) next = Math.min(max, next);
    onChange(String(mode === 'integer' ? Math.round(next) : round2(next)));
  };

  const classes = [
    'pt-amount-stepper',
    compact ? 'pt-amount-stepper--sm' : '',
    readOnly ? 'is-readonly' : '',
    disabled ? 'is-disabled' : '',
    error ? 'is-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <button
        type="button"
        className="pt-amount-step-btn"
        aria-label={ariaLabel ? `减少${ariaLabel}` : '减少'}
        disabled={minusDisabled}
        onClick={() => step(-1)}
      >
        −
      </button>
      <input
        className="pt-amount-step-input"
        value={value}
        inputMode={mode === 'integer' ? 'numeric' : 'decimal'}
        placeholder={placeholder}
        aria-label={ariaLabel}
        readOnly={readOnly}
        disabled={disabled}
        autoFocus={autoFocus}
        onChange={(event) => onChange(filterValue(event.target.value, mode, allowNegative))}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          if (mode === 'amount' && event.target.value.endsWith('.')) {
            onChange(event.target.value.slice(0, -1));
          }
          onBlur?.(event);
        }}
      />
      {unit ? <span className="pt-amount-step-unit">{unit}</span> : null}
      <button
        type="button"
        className="pt-amount-step-btn"
        aria-label={ariaLabel ? `增加${ariaLabel}` : '增加'}
        disabled={plusDisabled}
        onClick={() => step(1)}
      >
        +
      </button>
    </div>
  );
}

export default NumberInput;
