import React from 'react';

interface DateRangeProps {
  value: string[];
  onChange: (value: string[]) => void;
  width?: number;
}

function CalendarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1.2" y="2.4" width="11.6" height="10.4" rx="1.6" stroke="#c0c4cc" strokeWidth="1.1" />
      <path d="M1.2 5.4h11.6M4.4 1.2v2.4M9.6 1.2v2.4" stroke="#c0c4cc" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function DateRange({ value, onChange, width = 300 }: DateRangeProps) {
  const start = value && value[0] ? value[0] : '';
  const end = value && value[1] ? value[1] : '';

  const update = (index: number, next: string) => {
    const parts = [start, end];
    parts[index] = next;
    if (!parts[0] && !parts[1]) onChange([]);
    else onChange(parts);
  };

  return (
    <div className="pt-daterange" style={{ width }}>
      <CalendarIcon />
      <input
        className="pt-daterange-input"
        value={start}
        placeholder="开始日期"
        aria-label="开始日期"
        onChange={(event) => update(0, event.target.value.trim())}
      />
      <span className="pt-daterange-sep">至</span>
      <CalendarIcon />
      <input
        className="pt-daterange-input"
        value={end}
        placeholder="结束日期"
        aria-label="结束日期"
        onChange={(event) => update(1, event.target.value.trim())}
      />
    </div>
  );
}
